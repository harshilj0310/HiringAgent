import logging
from fastapi import APIRouter, Form, Request, status
from fastapi.responses import PlainTextResponse
from typing import List
from bson import ObjectId

from app.tools.email2 import send_email
from app.config import CONFIG
from app.db import matches_collection, jds_collection
from app.connectors.factory import get_resume_connector

logger = logging.getLogger(__name__)
email_router = APIRouter()
THRESHOLD = CONFIG["threshold"]
resume_connector = get_resume_connector()


@email_router.post("/send-mails")
async def send_emails(
    request: Request,
    from_email: str = Form(...),
    proceed: str = Form(...),
    matches: List[str] = Form(...)
):
    if not matches or not from_email:
        logger.warning("Missing matches or from_email in form data.")
        return PlainTextResponse("Missing matches or from_email", status_code=status.HTTP_400_BAD_REQUEST)

    if proceed != "on":
        logger.info("User cancelled email sending.")
        return PlainTextResponse("Mail sending cancelled by user.", status_code=status.HTTP_200_OK)

    object_ids = [ObjectId(mid) for mid in matches]

    raw_matches = list(matches_collection.find({
        "_id": {"$in": object_ids},
        "email_status": "Pending"
    }))

    if not raw_matches:
        return PlainTextResponse("No pending matches found.", status_code=status.HTTP_200_OK)

    # ------------------  Batch Fetch Resumes -------------------
    resume_ids = [str(match["resume_id"]) for match in raw_matches]
    resumes = resume_connector.get_resumes_by_ids(resume_ids)
    resumes_by_id = {resume_connector.get_id(res): res for res in resumes}

    # ------------------  Batch Fetch JDs -----------------------
    jd_ids = list({match["jd_id"] for match in raw_matches})  # Unique jd_ids
    jds_cursor = jds_collection.find({"_id": {"$in": jd_ids}})
    jds_by_id = {jd["_id"]: jd for jd in jds_cursor}

    # ------------------  Process and Send Emails ----------------
    sent_count = 0
    for match in raw_matches:
        resume = resumes_by_id.get(str(match["resume_id"]))
        jd = jds_by_id.get(match["jd_id"])

        if not resume or not jd:
            logger.warning(f"Missing resume or JD for match: {match['_id']}")
            continue

        email = resume.get("email")
        job = jd.get("job_title", jd.get("filename", "Unknown Role"))
        score = match["match_result"].get("score", 0)

        if not email:
            logger.error(f"Email not found in match: {match['_id']}. Skipping...")
            continue

        if score >= THRESHOLD:
            subject = CONFIG["email_templates"]["shortlist"]["subject"].format(job=job)
            body = CONFIG["email_templates"]["shortlist"]["body"].format(job=job)
            logger.info(f"Shortlisting candidate: {email} for {job}")

            success = send_email(from_email, email, subject, body)

            if success:
                matches_collection.update_one(
                    {"_id": match["_id"]},
                    {"$set": {
                        "email_status": "Sent",
                        "interview_status": "PENDING"
                    }}
                )
            else:
                logger.warning(f"Email sending failed for {email}, DB not updated.")

        else:
            subject = CONFIG["email_templates"]["rejection"]["subject"].format(job=job)
            body = CONFIG["email_templates"]["rejection"]["body"].format(job=job)
            logger.info(f"Rejecting candidate: {email} for {job}")
            send_email(from_email, email, subject, body)

            matches_collection.update_one(
                {"_id": match["_id"]},
                {"$set": {"email_status": "Sent"}}
            )

        sent_count += 1

    logger.info(f"Emails sent successfully for {sent_count} matches.")
    return PlainTextResponse("Selected emails sent successfully.", status_code=status.HTTP_200_OK)
