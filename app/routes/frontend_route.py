from fastapi import APIRouter, Request, Form
from fastapi.responses import PlainTextResponse
from bson import ObjectId
from app.db import matches_collection, jds_collection, recruiter_settings_collection
from app.connectors.factory import get_resume_connector
from app.config import CONFIG
from app.tools.email2 import send_email

frontend_router = APIRouter()
resume_connector = get_resume_connector()

def get_email_templates():
    """Get email templates from recruiter settings with fallback to config"""
    try:
        settings = recruiter_settings_collection.find_one({})
        if settings and "email_templates" in settings:
            return settings["email_templates"]
        # Fallback to config defaults
        return CONFIG.get("email_templates", {})
    except Exception as e:
        return CONFIG.get("email_templates", {})

@frontend_router.get("/api/confirm-slot/{match_id}")
async def confirm_slot_api(match_id: str):
    match = matches_collection.find_one({"_id": ObjectId(match_id)})
    if not match or "interview_details" not in match:
        return {"error": "Invalid match or no proposed slots found."}

    slots = match["interview_details"].get("proposed_slots", [])
    resume_list = resume_connector.get_resumes_by_ids([str(match["resume_id"])] or [])
    resume = resume_list[0] if resume_list else None
    jd = jds_collection.find_one({"_id": match["jd_id"]})
    job_title = jd.get("job_title", jd.get("filename", "Unknown")) if jd else "Unknown"
    candidate_email = resume.get("email") if resume else "Unknown"

    return {
        "job_title": job_title,
        "candidate_email": candidate_email,
        "slots": slots
    }

@frontend_router.post("/api/confirm-slot/{match_id}")
async def confirm_slot_post(match_id: str, request: Request):
    form = await request.form()
    selected_slot = form.get("selected_slot")

    match = matches_collection.find_one({"_id": ObjectId(match_id)})
    if not match or "interview_details" not in match:
        return PlainTextResponse("Invalid match or no proposed slots found.", status_code=404)

    if not selected_slot:
        return PlainTextResponse("No slot selected.", status_code=400)

    resume = resume_connector.get_resume_by_id(match["resume_id"])
    jd = jds_collection.find_one({"_id": match["jd_id"]})
    job_title = jd.get("job_title", jd.get("filename", "Unknown"))
    candidate_email = resume.get("email")

    update_result = matches_collection.update_one(
        {"_id": ObjectId(match_id), "interview_status": "SLOT_SELECTION_SENT"},
        {"$set": {
            "interview_status": "SCHEDULED",
            "interview_details.confirmed_slot": selected_slot
        }}
    )

    if update_result.modified_count == 1:
        # Step 3: Send confirmation email using dynamic template
        email_templates = get_email_templates()
        confirmation_template = email_templates.get("confirmation", {})
        
        subject = confirmation_template.get("subject", "Interview Confirmed for: {job}").format(job=job_title)
        body = confirmation_template.get("body", "Your interview for {job} is confirmed at {slot}.").format(job=job_title, slot=selected_slot)
        
        sender_email = match.get("interview_details", {}).get("sender_email", CONFIG.get("default_sender_email"))
        
        # Get recruiter password from settings
        recruiter_settings = recruiter_settings_collection.find_one({})
        recruiter_password = recruiter_settings.get("recruiter_password") if recruiter_settings else None
        if not recruiter_password:
            return PlainTextResponse("No email password configured. Please update your settings.", status_code=400)
        
        success = send_email(sender_email, candidate_email, subject, body, recruiter_password)
        if success:
            return PlainTextResponse("Your slot has been confirmed. A confirmation email has been sent.", status_code=200)
        else:
            return PlainTextResponse("Slot confirmed, but failed to send confirmation email.", status_code=500)
    else:
        return PlainTextResponse("Failed to confirm your slot. Please try again.", status_code=500)