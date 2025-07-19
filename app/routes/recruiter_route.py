import logging
from fastapi import APIRouter, Form, Request
from fastapi.responses import JSONResponse, StreamingResponse
from bson import ObjectId
from datetime import datetime
import io
from typing import List, Optional
from app.connectors.factory import get_resume_connector
from app.db import matches_collection, jds_collection, recruiter_settings_collection
from app.config import CONFIG

resume_connector = get_resume_connector()
logger = logging.getLogger(__name__)
recruiter_router = APIRouter()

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

@recruiter_router.get("/api/email-templates")
def get_current_email_templates():
    """Get current email templates for frontend use"""
    try:
        templates = get_email_templates()
        return JSONResponse(content={"templates": templates})
    except Exception as e:
        logger.error(f"Error fetching email templates: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch templates"})

@recruiter_router.get("/api/matching-threshold")
def get_current_matching_threshold():
    """Get current matching threshold for frontend use"""
    try:
        threshold = get_matching_threshold()
        return JSONResponse(content={"threshold": threshold})
    except Exception as e:
        logger.error(f"Error fetching matching threshold: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch threshold"})

@recruiter_router.get("/api/recruiter-settings")
def get_recruiter_settings():
    """Get recruiter settings for auto-email functionality"""
    try:
        # For now, we'll use a single settings document
        # In a real app, you might want to associate settings with a specific recruiter ID
        settings = recruiter_settings_collection.find_one({})
        
        if not settings:
            # Return default settings if none exist
            return JSONResponse(content={
                "auto_email_enabled": False,
                "recruiter_email": "",
                "recruiter_password": "",
                "interview_slots": [""],
                "matching_threshold": 50,
                "email_templates": {
                    "congratulations": {
                        "subject": "Congratulations! You've been shortlisted for the position: {job}",
                        "body": "Dear Candidate,\n\nWe are pleased to inform you that you have been shortlisted for the role \"{job}\" based on your application.\n\nOur team will reach out to you soon regarding the next steps in the process.\n\nBest regards,\nHiring Team"
                    },
                    "slot_selection": {
                        "subject": "Select Your Interview Slot for: {job}",
                        "body": "Dear Candidate,\n\nYou have been shortlisted for the \"{job}\" position.\n\nPlease select one of the preferred time slots for your interview using the following link:\n👉 {confirm_link}\n\nThanks,\nHiring Team"
                    },
                    "confirmation": {
                        "subject": "Interview Confirmed for: {job}",
                        "body": "Dear Candidate,\n\n✅ Your interview for \"{job}\" is confirmed.\n\n🗓️ Date & Time: {slot}\n\nPlease be ready at the scheduled time.\n\nBest,\nHiring Team"
                    }
                }
            })
        
        return JSONResponse(content={
            "auto_email_enabled": settings.get("auto_email_enabled", False),
            "recruiter_email": settings.get("recruiter_email", ""),
            "recruiter_password": settings.get("recruiter_password", ""),
            "interview_slots": settings.get("interview_slots", [""]),
            "matching_threshold": settings.get("matching_threshold", 50),
            "email_templates": settings.get("email_templates", {
                "congratulations": {
                    "subject": "Congratulations! You've been shortlisted for the position: {job}",
                    "body": "Dear Candidate,\n\nWe are pleased to inform you that you have been shortlisted for the role \"{job}\" based on your application.\n\nOur team will reach out to you soon regarding the next steps in the process.\n\nBest regards,\nHiring Team"
                },
                "slot_selection": {
                    "subject": "Select Your Interview Slot for: {job}",
                    "body": "Dear Candidate,\n\nYou have been shortlisted for the \"{job}\" position.\n\nPlease select one of the preferred time slots for your interview using the following link:\n👉 {confirm_link}\n\nThanks,\nHiring Team"
                },
                "confirmation": {
                    "subject": "Interview Confirmed for: {job}",
                    "body": "Dear Candidate,\n\n✅ Your interview for \"{job}\" is confirmed.\n\n🗓️ Date & Time: {slot}\n\nPlease be ready at the scheduled time.\n\nBest,\nHiring Team"
                }
            })
        })
    except Exception as e:
        logger.error(f"Error fetching recruiter settings: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch settings"})

@recruiter_router.post("/api/recruiter-settings")
async def save_recruiter_settings(request: Request):
    """Save or update recruiter settings"""
    try:
        form = await request.form()
        auto_email_enabled = form.get("auto_email_enabled") == "true"
        recruiter_email = form.get("recruiter_email", "")
        recruiter_password = form.get("recruiter_password", "")
        matching_threshold = int(form.get("matching_threshold", 50))
        
        # Get all interview slots from form
        interview_slots = []
        slot_index = 0
        while True:
            slot_key = f"interview_slot_{slot_index}"
            if slot_key in form:
                slot_value = form.get(slot_key)
                if slot_value:  # Only add non-empty slots
                    interview_slots.append(slot_value)
                slot_index += 1
            else:
                break
        
        # Ensure at least one empty slot if none provided
        if not interview_slots:
            interview_slots = [""]
        
        # Get email templates from form
        email_templates = {
            "congratulations": {
                "subject": form.get("congratulations_subject", "Congratulations! You've been shortlisted for the position: {job}"),
                "body": form.get("congratulations_body", "Dear Candidate,\n\nWe are pleased to inform you that you have been shortlisted for the role \"{job}\" based on your application.\n\nOur team will reach out to you soon regarding the next steps in the process.\n\nBest regards,\nHiring Team")
            },
            "slot_selection": {
                "subject": form.get("slot_selection_subject", "Select Your Interview Slot for: {job}"),
                "body": form.get("slot_selection_body", "Dear Candidate,\n\nYou have been shortlisted for the \"{job}\" position.\n\nPlease select one of the preferred time slots for your interview using the following link:\n👉 {confirm_link}\n\nThanks,\nHiring Team")
            },
            "confirmation": {
                "subject": form.get("confirmation_subject", "Interview Confirmed for: {job}"),
                "body": form.get("confirmation_body", "Dear Candidate,\n\n✅ Your interview for \"{job}\" is confirmed.\n\n🗓️ Date & Time: {slot}\n\nPlease be ready at the scheduled time.\n\nBest,\nHiring Team")
            }
        }
        
        settings_data = {
            "auto_email_enabled": auto_email_enabled,
            "recruiter_email": recruiter_email,
            "recruiter_password": recruiter_password,
            "interview_slots": interview_slots,
            "matching_threshold": matching_threshold,
            "email_templates": email_templates,
            "updated_at": datetime.utcnow()
        }
        
        # Update or insert settings (upsert)
        result = recruiter_settings_collection.update_one(
            {},  # Empty filter means update the first document or create new one
            {"$set": settings_data},
            upsert=True
        )
        
        logger.info(f"Recruiter settings saved: {settings_data}")
        return JSONResponse(content={
            "message": "Settings saved successfully",
            "settings": {
                "auto_email_enabled": auto_email_enabled,
                "recruiter_email": recruiter_email,
                "recruiter_password": recruiter_password,
                "interview_slots": interview_slots,
                "matching_threshold": matching_threshold,
                "email_templates": email_templates
            }
        })
    except Exception as e:
        logger.error(f"Error saving recruiter settings: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to save settings"})

@recruiter_router.get("/api/resumes")
def get_resumes():
    """Get all uploaded resumes for recruiter dashboard"""
    try:
        resumes = resume_connector.get_all_resumes()
        
        # Convert ObjectId to string and format dates
        formatted_resumes = []
        for resume in resumes:
            uploaded_at = resume.get("uploaded_at")
            import datetime
            if isinstance(uploaded_at, datetime.datetime):
                uploaded_at_str = uploaded_at.isoformat()
            elif isinstance(uploaded_at, str):
                uploaded_at_str = uploaded_at
            else:
                uploaded_at_str = ""
            formatted_resume = {
                "_id": resume_connector.get_id(resume),
                "filename": resume.get("filename", ""),
                "email": resume.get("email", ""),
                "mobile": resume.get("mobile", ""),
                "experience": resume.get("experience", ""),
                "graduation": resume.get("graduation", ""),
                "college_name": resume.get("college_name", ""),
                "preferred_location": resume.get("preferred_location", ""),
                "uploaded_at": uploaded_at_str,
                "jd_id": str(resume.get("jd_id", "")),  # Include jd_id field
                "file_id": str(resume.get("file_id", "")),  # Include file_id field
                "job_description_title": resume.get("job_description_title", ""),  # Include job_description_title field
                "size_bytes": resume.get("size_bytes", 0),  # Include size_bytes field
                "extension": resume.get("extension", "")  # Include extension field
            }
            formatted_resumes.append(formatted_resume)
        
        return JSONResponse(content={"resumes": formatted_resumes})
    except Exception as e:
        logger.error(f"Error fetching resumes: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch resumes"})

@recruiter_router.get("/api/matches")
def get_matches():
    """Get all matches for recruiter dashboard"""
    try:
        matches = list(matches_collection.find())
        
        # Format matches with resume and JD details
        formatted_matches = []
        for match in matches:
            # Get resume details
            resume = resume_connector.get_resume_by_id(match["resume_id"])
            jd = jds_collection.find_one({"_id": match["jd_id"]})
            
            if resume and jd:
                formatted_match = {
                    "_id": str(match["_id"]),
                    "resume_id": str(match["resume_id"]),
                    "jd_id": str(match["jd_id"]),
                    "score": match["match_result"].get("score", 0),
                    "explanation": match["match_result"].get("explanation", ""),
                    "email_status": match.get("email_status", "Pending"),
                    "interview_status": match.get("interview_status", "NOT_SORT_LISTED_YET"),
                    "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
                    "candidate_email": resume.get("email", ""),
                    "resume_filename": resume.get("filename", ""),
                    "job_title": jd.get("job_title", jd.get("filename", "")),
                    "timestamp": match.get("timestamp", 0)
                }
                formatted_matches.append(formatted_match)
        
        return JSONResponse(content={"matches": formatted_matches})
    except Exception as e:
        logger.error(f"Error fetching matches: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch matches"})

@recruiter_router.get("/api/matches/pending-emails")
def get_pending_email_matches():
    """Get matches that are pending email"""
    try:
        # Get dynamic threshold from recruiter settings
        threshold = get_matching_threshold()
        matches = list(matches_collection.find({"email_status": "Pending"}))
        
        formatted_matches = []
        for match in matches:
            # Check if match meets threshold
            score = match["match_result"].get("score", 0)
            score_percent = score if score > 1 else score * 100
            
            if score_percent >= threshold:
                resume = resume_connector.get_resume_by_id(match["resume_id"])
                jd = jds_collection.find_one({"_id": match["jd_id"]})
                
                if resume and jd:
                    formatted_match = {
                        "_id": str(match["_id"]),
                        "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
                        "email": resume.get("email", ""),
                        "score": score,
                        "explanation": match["match_result"].get("explanation", ""),
                        "resume_filename": resume.get("filename", ""),
                        "email_status": match.get("email_status", "Pending"),
                        "interview_status": match.get("interview_status", "NOT_SORT_LISTED_YET"),
                        "job_title": jd.get("job_title", jd.get("filename", "Unknown Position")),
                        "threshold_met": True
                    }
                    formatted_matches.append(formatted_match)
        
        return JSONResponse(content={"matches": formatted_matches, "threshold": threshold})
    except Exception as e:
        logger.error(f"Error fetching pending email matches: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch matches"})

@recruiter_router.get("/api/matches/sent-emails")  
def get_sent_email_matches():
    """Get matches where emails have been sent"""
    try:
        # Get dynamic threshold from recruiter settings
        threshold = get_matching_threshold()
        matches = list(matches_collection.find({"email_status": "Sent"}))
        
        formatted_matches = []
        for match in matches:
            # Check if match meets threshold
            score = match["match_result"].get("score", 0)
            score_percent = score if score > 1 else score * 100
            
            if score_percent >= threshold:
                resume = resume_connector.get_resume_by_id(match["resume_id"])
                jd = jds_collection.find_one({"_id": match["jd_id"]})
                
                if resume and jd:
                    formatted_match = {
                        "_id": str(match["_id"]),
                        "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
                        "email": resume.get("email", ""),
                        "score": score,
                        "resume_filename": resume.get("filename", ""),
                        "email_status": match.get("email_status", "Sent"),
                        "interview_status": match.get("interview_status", "CONGRATULATIONS_SENT"),
                        "job_title": jd.get("job_title", jd.get("filename", "Unknown Position")),
                        "threshold_met": True,
                        "has_interview_slots": bool(match.get("interview_details", {}).get("proposed_slots"))
                    }
                    formatted_matches.append(formatted_match)
        
        return JSONResponse(content={"matches": formatted_matches, "threshold": threshold})
    except Exception as e:
        logger.error(f"Error fetching sent email matches: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch matches"})

@recruiter_router.get("/api/matches/scheduled-interviews")
def get_scheduled_interview_matches():
    """Get matches where interviews have been scheduled"""
    try:
        # Get dynamic threshold from recruiter settings
        threshold = get_matching_threshold()
        matches = list(matches_collection.find({
            "interview_status": {"$in": ["SLOT_SELECTION_SENT", "SCHEDULED"]}
        }))
        
        formatted_matches = []
        for match in matches:
            # Check if match meets threshold
            score = match["match_result"].get("score", 0)
            score_percent = score if score > 1 else score * 100
            
            if score_percent >= threshold:
                resume = resume_connector.get_resume_by_id(match["resume_id"])
                jd = jds_collection.find_one({"_id": match["jd_id"]})
                
                if resume and jd:
                    interview_details = match.get("interview_details", {})
                    formatted_match = {
                        "_id": str(match["_id"]),
                        "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
                        "email": resume.get("email", ""),
                        "score": score,
                        "resume_filename": resume.get("filename", ""),
                        "email_status": match.get("email_status", "Sent"),
                        "interview_status": match.get("interview_status", "SCHEDULED"),
                        "job_title": jd.get("job_title", jd.get("filename", "Unknown Position")),
                        "threshold_met": True,
                        "proposed_slots": interview_details.get("proposed_slots", []),
                        "confirmed_slot": interview_details.get("confirmed_slot", ""),
                        "sender_email": interview_details.get("sender_email", "")
                    }
                    formatted_matches.append(formatted_match)
        
        return JSONResponse(content={"matches": formatted_matches, "threshold": threshold})
    except Exception as e:
        logger.error(f"Error fetching scheduled interview matches: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch matches"})

@recruiter_router.get("/api/matches/all-with-status")
def get_all_matches_with_status():
    """Get all matches with their current status, filtered by threshold"""
    try:
        # Get dynamic threshold from recruiter settings
        threshold = get_matching_threshold()
        matches = list(matches_collection.find({}))
        
        formatted_matches = []
        stats = {
            "total_matches": 0,
            "above_threshold": 0,
            "pending_emails": 0,
            "emails_sent": 0,
            "interviews_scheduled": 0,
            "interviews_confirmed": 0
        }
        
        for match in matches:
            # Check if match meets threshold
            score = match["match_result"].get("score", 0)
            score_percent = score if score > 1 else score * 100
            
            stats["total_matches"] += 1
            
            if score_percent >= threshold:
                stats["above_threshold"] += 1
                
                # Count statuses
                email_status = match.get("email_status", "Pending")
                interview_status = match.get("interview_status", "NOT_SORT_LISTED_YET")
                
                if email_status == "Pending":
                    stats["pending_emails"] += 1
                elif email_status == "Sent":
                    stats["emails_sent"] += 1
                    
                if interview_status == "SLOT_SELECTION_SENT":
                    stats["interviews_scheduled"] += 1
                elif interview_status == "SCHEDULED":
                    stats["interviews_confirmed"] += 1
                
                resume = resume_connector.get_resume_by_id(match["resume_id"])
                jd = jds_collection.find_one({"_id": match["jd_id"]})
                
                if resume and jd:
                    interview_details = match.get("interview_details", {})
                    formatted_match = {
                        "_id": str(match["_id"]),
                        "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
                        "email": resume.get("email", ""),
                        "score": score,
                        "explanation": match["match_result"].get("explanation", ""),
                        "resume_filename": resume.get("filename", ""),
                        "email_status": email_status,
                        "interview_status": interview_status,
                        "job_title": jd.get("job_title", jd.get("filename", "Unknown Position")),
                        "threshold_met": True,
                        "proposed_slots": interview_details.get("proposed_slots", []),
                        "confirmed_slot": interview_details.get("confirmed_slot", ""),
                        "sender_email": interview_details.get("sender_email", ""),
                        "timestamp": match.get("timestamp", 0)
                    }
                    formatted_matches.append(formatted_match)
        
        # Sort by score descending
        formatted_matches.sort(key=lambda x: x["score"], reverse=True)
        
        return JSONResponse(content={
            "matches": formatted_matches, 
            "threshold": threshold,
            "stats": stats
        })
    except Exception as e:
        logger.error(f"Error fetching all matches with status: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch matches"})

@recruiter_router.get("/api/match/{match_id}/details")
def get_match_details(match_id: str):
    """Get detailed match information for slot selection"""
    try:
        match = matches_collection.find_one({"_id": ObjectId(match_id)})
        if not match:
            return JSONResponse(status_code=404, content={"error": "Match not found"})
            
        resume = resume_connector.get_resume_by_id(match["resume_id"])
        jd = jds_collection.find_one({"_id": match["jd_id"]})
        
        if not resume or not jd:
            return JSONResponse(status_code=404, content={"error": "Resume or JD not found"})
            
        match_details = {
            "_id": str(match["_id"]),
            "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
            "candidate_email": resume.get("email", ""),
            "company_name": "HiringAnt Company",  # You can make this configurable
            "job_title": jd.get("job_title", jd.get("filename", "")),
            "interviewer_email": "hr@company.com",  # You can make this configurable
            "interview_details": match.get("interview_details", {}),
            "interview_status": match.get("interview_status", "NOT_SORT_LISTED_YET")
        }
        
        return JSONResponse(content=match_details)
    except Exception as e:
        logger.error(f"Error fetching match details: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch match details"})

@recruiter_router.get("/api/preview-resume/{resume_id}")
async def preview_resume(resume_id: str):
    """
    Preview a resume file (for PDF files, return the file for browser preview)
    """
    try:
        # Validate ObjectId format
        if not ObjectId.is_valid(resume_id):
            return JSONResponse(status_code=400, content={"error": "Invalid resume ID format"})
        
        resume_data = resume_connector.get_resume_by_id(resume_id)
        
        if not resume_data:
            return JSONResponse(status_code=404, content={"error": "Resume not found"})
        
        # Get file content
        file_content = resume_connector.get_resume_file_content(resume_id)
        
        if not file_content:
            return JSONResponse(status_code=404, content={"error": "Resume file content not found"})
        
        # Determine content type based on file extension
        extension = resume_data.get("extension", "").lower()
        content_type = "application/pdf" if extension == "pdf" else "application/octet-stream"
        
        # Create response with appropriate headers for browser preview
        response = StreamingResponse(
            io.BytesIO(file_content),
            media_type=content_type,
            headers={
                "Content-Disposition": f"inline; filename={resume_data.get('filename', 'resume.pdf')}",
                "Cache-Control": "no-cache"
            }
        )
        
        return response
        
    except Exception as e:
        logger.exception(f"Error previewing resume {resume_id}: {e}")
        return JSONResponse(status_code=500, content={"error": f"Failed to preview resume: {str(e)}"})

@recruiter_router.get("/api/download-resume/{resume_id}")
async def download_resume(resume_id: str):
    """
    Download a resume file
    """
    try:
        # Validate ObjectId format
        if not ObjectId.is_valid(resume_id):
            return JSONResponse(status_code=400, content={"error": "Invalid resume ID format"})
        
        resume_data = resume_connector.get_resume_by_id(resume_id)
        
        if not resume_data:
            return JSONResponse(status_code=404, content={"error": "Resume not found"})
        
        # Get file content
        file_content = resume_connector.get_resume_file_content(resume_id)
        
        if not file_content:
            return JSONResponse(status_code=404, content={"error": "Resume file content not found"})
        
        # Create response for download
        response = StreamingResponse(
            io.BytesIO(file_content),
            media_type="application/octet-stream",
            headers={
                "Content-Disposition": f"attachment; filename={resume_data.get('filename', 'resume.pdf')}",
                "Cache-Control": "no-cache"
            }
        )
        
        return response
        
    except Exception as e:
        logger.exception(f"Error downloading resume {resume_id}: {e}")
        return JSONResponse(status_code=500, content={"error": f"Failed to download resume: {str(e)}"})
