import logging
from fastapi import APIRouter, Form, Request
from fastapi.responses import PlainTextResponse
from bson import ObjectId
from datetime import datetime

from app.db import matches_collection, jds_collection
from app.config import CONFIG
from app.tools.email2 import send_email
from app.connectors.factory import get_resume_connector

logger = logging.getLogger(__name__)
interview_router = APIRouter()
resume_connector = get_resume_connector()

@interview_router.post("/schedule-interviews")
async def handle_schedule_interviews(request: Request):
    form = await request.form()
    from_email = form.get("from_email")
    if not from_email:
        logger.error("Missing from_email in schedule request.")
        return PlainTextResponse("Missing from_email", status_code=400)
    
    # Get recruiter password from settings
    from app.db import recruiter_settings_collection
    recruiter_settings = recruiter_settings_collection.find_one({})
    recruiter_password = recruiter_settings.get("recruiter_password") if recruiter_settings else None
    if not recruiter_password:
        logger.error("No recruiter password configured for email sending.")
        return PlainTextResponse("No email password configured. Please update your settings.", status_code=400)

    match_ids = [
        ObjectId(key.split("_")[1])
        for key in form.keys()
        if key.startswith("match_")
    ]

    matches = list(matches_collection.find({"_id": {"$in": match_ids}}))
    match_by_id = {str(m["_id"]): m for m in matches}

    # Batch fetch resumes using connector
    resume_ids = [m["resume_id"] for m in matches]
    resumes = resume_connector.get_resumes_by_ids(resume_ids)
    resumes_by_id = {resume_connector.get_id(r): r for r in resumes}

    # Batch fetch JDs
    jd_ids = [m["jd_id"] for m in matches]
    jds = list(jds_collection.find({"_id": {"$in": jd_ids}}))
    jds_by_id = {j["_id"]: j for j in jds}

    for match_id_obj in match_ids:
        match_id_str = str(match_id_obj)
        match = match_by_id.get(match_id_str)
        if not match:
            logger.warning(f"Match not found for ID: {match_id_str}")
            continue

        slots = form.getlist(f"slots_{match_id_str}")
        slot_objects = []
        for slot_str in slots:
            try:
                dt = datetime.strptime(slot_str, "%Y-%m-%dT%H:%M")
                slot_objects.append(dt.isoformat())
            except Exception as e:
                logger.warning(f"Invalid datetime format '{slot_str}' for match {match_id_str}: {e}")
                continue

        resume = resumes_by_id.get(match["resume_id"])
        jd = jds_by_id.get(match["jd_id"])

        if not resume or not jd:
            logger.error(f"Missing resume or JD for match {match_id_str}")
            continue

        job_title = jd.get("job_title", jd.get("filename", "Unknown"))
        candidate_email = resume.get("email")
        frontend_url = "http://localhost:5173"
        confirm_link = f"{frontend_url}/confirm-slot/{match_id_str}"

        subject = CONFIG["email_templates"]["slot_selection"]["subject"].format(job=job_title)
        body = CONFIG["email_templates"]["slot_selection"]["body"].format(job=job_title, confirm_link=confirm_link)

        success = send_email(from_email, candidate_email, subject, body, recruiter_password)
        if success:
            matches_collection.update_one(
                {"_id": match["_id"]},
                {"$set": {
                    "interview_status": "SLOT_PROPOSED",
                    "interview_details": {"proposed_slots": slot_objects},
                    "sender_email": from_email
                }}
            )
            logger.info(f"Updated proposed slots for match {match_id_str}")
            logger.info(f"Sent slot selection email to {candidate_email} for job {job_title}")
        else:
            logger.warning(f"Email failed to send to {candidate_email}. DB not updated.")

    return PlainTextResponse("Slots shared with candidates (if email succeeded).", status_code=200)

@interview_router.post("/confirm-slot/{match_id}")
async def handle_confirm_slot(match_id: str, request: Request):
    form = await request.form()
    selected_slot = form.get("selected_slot")

    match = matches_collection.find_one({"_id": ObjectId(match_id)})
    if not match or "interview_details" not in match:
        logger.warning(f"Match not found or missing interview details for ID {match_id}")
        return PlainTextResponse("Invalid match or no proposed slots found.", status_code=404)

    if not selected_slot:
        logger.error("No slot selected by candidate.")
        return PlainTextResponse("No slot selected.", status_code=400)

    # Get recruiter password from settings
    from app.db import recruiter_settings_collection
    recruiter_settings = recruiter_settings_collection.find_one({})
    recruiter_password = recruiter_settings.get("recruiter_password") if recruiter_settings else None
    if not recruiter_password:
        logger.error("No recruiter password configured for email sending.")
        return PlainTextResponse("No email password configured. Please update your settings.", status_code=400)

    # ✅ Fetch resume via connector
    resume = resume_connector.get_resume_by_id(match["resume_id"])
    jd = jds_collection.find_one({"_id": match["jd_id"]})
    job_title = jd.get("job_title", jd.get("filename", "Unknown"))
    candidate_email = resume.get("email")

    update_result = matches_collection.update_one(
        {"_id": ObjectId(match_id), "interview_status": "SLOT_PROPOSED"},
        {"$set": {
            "interview_status": "SCHEDULED",
            "interview_details.confirmed_slot": selected_slot
        }}
    )

    if update_result.modified_count == 1:
        logger.info(f"Candidate confirmed slot for match {match_id}: {selected_slot}")
        subject = CONFIG["email_templates"]["interview_confirmation"]["subject"].format(job=job_title)
        body = CONFIG["email_templates"]["interview_confirmation"]["body"].format(job=job_title, slot=selected_slot)

        sender_email = match.get("sender_email", CONFIG["default_sender_email"])
        success = send_email(sender_email, candidate_email, subject, body, recruiter_password)
        if success:
            logger.info(f"Sent interview confirmation to {candidate_email} for slot {selected_slot}")
            return PlainTextResponse("Your slot has been confirmed. A confirmation email has been sent.", status_code=200)
        else:
            logger.warning("Email failed to send after DB update.")
            return PlainTextResponse("Slot confirmed, but failed to send confirmation email.", status_code=500)
    else:
        logger.error(f"Failed to update interview slot for match {match_id}.")
        return PlainTextResponse("Failed to confirm your slot. Please try again.", status_code=500)
