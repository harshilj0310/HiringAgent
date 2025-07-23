import logging
import os
from fastapi import APIRouter, Form, Request, status
from fastapi.responses import PlainTextResponse
from typing import List
from bson import ObjectId

from tools.email2 import send_email
from config import CONFIG
from db import matches_collection, jds_collection, recruiter_settings_collection
from connectors.factory import get_resume_connector

logger = logging.getLogger(__name__)
email_router = APIRouter()
resume_connector = get_resume_connector()

def get_matching_threshold():
    """Get the current matching threshold from recruiter settings"""
    try:
        settings = recruiter_settings_collection.find_one({})
        if settings and "matching_threshold" in settings:
            return settings["matching_threshold"]
        # Fallback to config default
        return CONFIG.get("threshold", 50)
    except Exception as e:
        logger.error(f"Error getting matching threshold: {e}")
        return CONFIG.get("threshold", 50)

def get_email_templates():
    """Get email templates from recruiter settings with fallback to config"""
    try:
        settings = recruiter_settings_collection.find_one({})
        if settings and "email_templates" in settings:
            return settings["email_templates"]
        # Fallback to config defaults
        return CONFIG.get("email_templates", {})
    except Exception as e:
        logger.error(f"Error getting email templates: {e}")
        return CONFIG.get("email_templates", {})

def get_recruiter_settings():
    """Get recruiter settings"""
    try:
        settings = recruiter_settings_collection.find_one({})
        return settings if settings else {}
    except Exception as e:
        logger.error(f"Error getting recruiter settings: {e}")
        return {}

def trigger_auto_emails():
    """
    Automatically send emails to qualified candidates if auto-email is enabled.
    This function should be called after new matches are created.
    """
    try:
        # Get recruiter settings
        settings = get_recruiter_settings()
        
        # Check if auto-email is enabled
        if not settings.get("auto_email_enabled", False):
            logger.info("Auto-email is disabled. Skipping automatic email sending.")
            return
        
        # Get sender email and password
        sender_email = settings.get("recruiter_email")
        sender_password = settings.get("recruiter_password")
        if not sender_email:
            logger.warning("No recruiter email configured. Cannot send auto-emails.")
            return
        if not sender_password:
            logger.warning("No recruiter password configured. Cannot send auto-emails.")
            return
        
        # Get threshold and templates
        threshold = get_matching_threshold()
        email_templates = get_email_templates()
        
        # Check if interview slots are configured
        has_interview_slots = (settings.get("interview_slots") and 
                              any(slot.strip() for slot in settings.get("interview_slots", [])))
        
        # Find all pending matches
        pending_matches = list(matches_collection.find({"email_status": "Pending"}))
        
        if not pending_matches:
            logger.info("No pending matches found for auto-email.")
            return
        
        # Get resumes and JDs for all matches
        resume_ids = [str(match["resume_id"]) for match in pending_matches]
        resumes = resume_connector.get_resumes_by_ids(resume_ids)
        resumes_by_id = {resume_connector.get_id(res): res for res in resumes}
        
        jd_ids = list({match["jd_id"] for match in pending_matches})
        jds_cursor = jds_collection.find({"_id": {"$in": jd_ids}})
        jds_by_id = {jd["_id"]: jd for jd in jds_cursor}
        
        sent_count = 0
        
        for match in pending_matches:
            try:
                resume = resumes_by_id.get(str(match["resume_id"]))
                jd = jds_by_id.get(match["jd_id"])
                
                if not resume or not jd:
                    logger.warning(f"Missing resume or JD for match: {match['_id']}")
                    continue
                
                email = resume.get("email")
                job = jd.get("job_title", jd.get("filename", "Unknown Role"))
                score = match["match_result"].get("score", 0)
                # Normalize score to percentage
                score_percent = score if score > 1 else score * 100
                
                if not email:
                    logger.error(f"Email not found in match: {match['_id']}. Skipping...")
                    continue
                
                # Only send emails to candidates above threshold
                if score_percent >= threshold:
                    # Step 1: Send congratulations email
                    congratulations_template = email_templates.get("congratulations", {})
                    subject = congratulations_template.get("subject", "Congratulations! You've been shortlisted for the position: {job}").format(job=job)
                    body = congratulations_template.get("body", "Dear Candidate,\n\nYou have been shortlisted for {job}.").format(job=job)
                    
                    logger.info(f"Auto-sending congratulations email to: {email} for {job} (Score: {score_percent}%, Threshold: {threshold}%)")
                    
                    success = send_email(sender_email, email, subject, body, sender_password)
                    
                    if success:
                        # Update match status
                        update_data = {
                            "email_status": "Sent",
                            "interview_status": "CONGRATULATIONS_SENT"
                        }
                        
                        # Step 2: If interview slots are configured, automatically send slot selection email
                        if has_interview_slots:
                            slot_selection_template = email_templates.get("slot_selection", {})
                            frontend_url = os.getenv("FRONTEND_URL", "https://hiringagent.vercel.app")
                            confirm_link = f"{frontend_url}/confirm-slot/{match['_id']}"
                            
                            slot_subject = slot_selection_template.get("subject", "Select Your Interview Slot for: {job}").format(job=job)
                            slot_body = slot_selection_template.get("body", "Dear Candidate,\n\nPlease select your interview slot using: {confirm_link}").format(job=job, confirm_link=confirm_link)
                            
                            slot_success = send_email(sender_email, email, slot_subject, slot_body, sender_password)
                            
                            if slot_success:
                                logger.info(f"Auto-sent slot selection email to: {email} for {job}")
                                update_data["interview_status"] = "SLOT_SELECTION_SENT"
                                # Store interview details for slot confirmation
                                update_data["interview_details"] = {
                                    "proposed_slots": settings.get("interview_slots", []),
                                    "sender_email": sender_email
                                }
                            else:
                                logger.warning(f"Failed to send slot selection email to {email}")
                        
                        matches_collection.update_one(
                            {"_id": match["_id"]},
                            {"$set": update_data}
                        )
                        
                        sent_count += 1
                    else:
                        logger.warning(f"Auto-email sending failed for {email}, DB not updated.")
                else:
                    logger.info(f"Candidate {email} did not meet threshold (Score: {score_percent}%, Threshold: {threshold}%) - no auto-email sent")
                    
            except Exception as e:
                logger.error(f"Error processing auto-email for match {match['_id']}: {e}")
                continue
        
        logger.info(f"Auto-emails sent successfully to {sent_count} candidates using threshold: {threshold}%")
        
    except Exception as e:
        logger.error(f"Error in trigger_auto_emails: {e}")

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

    # Get dynamic threshold, email templates, and recruiter settings
    THRESHOLD = get_matching_threshold()
    email_templates = get_email_templates()
    
    # Get recruiter settings to check if slots are configured and get password
    recruiter_settings = recruiter_settings_collection.find_one({})
    has_interview_slots = (recruiter_settings and 
                          recruiter_settings.get("interview_slots") and 
                          any(slot.strip() for slot in recruiter_settings.get("interview_slots", [])))
    
    # Get recruiter password for email sending
    recruiter_password = recruiter_settings.get("recruiter_password") if recruiter_settings else None
    if not recruiter_password:
        logger.warning("No recruiter password configured. Email sending may fail.")
        return PlainTextResponse("No email password configured. Please update your settings.", status_code=400)
    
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
        # Normalize score to percentage
        score_percent = score if score > 1 else score * 100

        if not email:
            logger.error(f"Email not found in match: {match['_id']}. Skipping...")
            continue

        # Only send emails to candidates above threshold
        if score_percent >= THRESHOLD:
            # Step 1: Send congratulations email
            congratulations_template = email_templates.get("congratulations", {})
            subject = congratulations_template.get("subject", "Congratulations! You've been shortlisted for the position: {job}").format(job=job)
            body = congratulations_template.get("body", "Dear Candidate,\n\nYou have been shortlisted for {job}.").format(job=job)
            logger.info(f"Sending congratulations email to: {email} for {job} (Score: {score_percent}%, Threshold: {THRESHOLD}%)")

            success = send_email(from_email, email, subject, body, recruiter_password)

            if success:
                # Update match status
                update_data = {
                    "email_status": "Sent",
                    "interview_status": "CONGRATULATIONS_SENT"
                }
                
                # Step 2: If interview slots are configured, automatically send slot selection email
                if has_interview_slots:
                    slot_selection_template = email_templates.get("slot_selection", {})
                    frontend_url = "http://localhost:5173"
                    confirm_link = f"{frontend_url}/confirm-slot/{match['_id']}"
                    
                    slot_subject = slot_selection_template.get("subject", "Select Your Interview Slot for: {job}").format(job=job)
                    slot_body = slot_selection_template.get("body", "Dear Candidate,\n\nPlease select your interview slot using: {confirm_link}").format(job=job, confirm_link=confirm_link)
                    
                    slot_success = send_email(from_email, email, slot_subject, slot_body, recruiter_password)
                    
                    if slot_success:
                        logger.info(f"Sent slot selection email to: {email} for {job}")
                        update_data["interview_status"] = "SLOT_SELECTION_SENT"
                        # Store interview details for slot confirmation
                        update_data["interview_details"] = {
                            "proposed_slots": recruiter_settings.get("interview_slots", []),
                            "sender_email": from_email
                        }
                    else:
                        logger.warning(f"Failed to send slot selection email to {email}")
                
                matches_collection.update_one(
                    {"_id": match["_id"]},
                    {"$set": update_data}
                )
                
                sent_count += 1
            else:
                logger.warning(f"Email sending failed for {email}, DB not updated.")
        else:
            logger.info(f"Candidate {email} did not meet threshold (Score: {score_percent}%, Threshold: {THRESHOLD}%) - no email sent")

    logger.info(f"Emails sent successfully for {sent_count} candidates using threshold: {THRESHOLD}% with automatic slot selection.")
    return PlainTextResponse("Selected emails sent successfully.", status_code=status.HTTP_200_OK)
