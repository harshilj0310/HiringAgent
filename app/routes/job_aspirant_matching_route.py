import logging
import time
from typing import List, Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse, PlainTextResponse
from datetime import datetime
from werkzeug.utils import secure_filename
from bson import ObjectId
from app.connectors.factory import get_resume_connector
from app.db import jds_collection, matches_collection, fs
from app.config import CONFIG
from app.matcher import process_matching_single, generate_jd_hash, generate_resume_hash

resume_connector = get_resume_connector()
logger = logging.getLogger(__name__)
job_aspirant_router = APIRouter()

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

def trigger_auto_emails_for_match(match_id):
    """Trigger auto-emails for a specific match if auto-email is enabled."""
    try:
        from app.routes.email_route import get_recruiter_settings, get_matching_threshold, get_email_templates
        from app.tools.email2 import send_email
        
        # Get recruiter settings
        settings = get_recruiter_settings()
        
        # Check if auto-email is enabled
        if not settings.get("auto_email_enabled", False):
            logger.info("Auto-email is disabled. Skipping automatic email sending for job aspirant.")
            return False
        
        # Get sender email and password
        sender_email = settings.get("recruiter_email")
        sender_password = settings.get("recruiter_password")
        if not sender_email:
            logger.warning("No recruiter email configured. Cannot send auto-emails for job aspirant.")
            return False
        if not sender_password:
            logger.warning("No recruiter password configured. Cannot send auto-emails for job aspirant.")
            return False
        
        # Get the match
        match = matches_collection.find_one({"_id": ObjectId(match_id)})
        if not match:
            logger.error(f"Match not found: {match_id}")
            return False
        
        # Get threshold and templates
        threshold = get_matching_threshold()
        email_templates = get_email_templates()
        
        # Get resume and JD details
        resume = resume_connector.get_resume_by_id(match["resume_id"])
        jd = jds_collection.find_one({"_id": match["jd_id"]})
        
        if not resume or not jd:
            logger.warning(f"Missing resume or JD for match: {match_id}")
            return False
        
        email = resume.get("email")
        job = jd.get("job_title", jd.get("filename", "Unknown Role"))
        score = match["match_result"].get("score", 0)
        # Normalize score to percentage
        score_percent = score if score > 1 else score * 100
        
        if not email:
            logger.error(f"Email not found in match: {match_id}. Skipping auto-email...")
            return False
        
        # Only send emails to candidates above threshold
        if score_percent >= threshold:
            # Check if interview slots are configured
            has_interview_slots = (settings.get("interview_slots") and 
                                  any(slot.strip() for slot in settings.get("interview_slots", [])))
            
            # Step 1: Send congratulations email
            congratulations_template = email_templates.get("congratulations", {})
            subject = congratulations_template.get("subject", "Congratulations! You've been shortlisted for the position: {job}").format(job=job)
            body = congratulations_template.get("body", "Dear Candidate,\n\nYou have been shortlisted for {job}.").format(job=job)
            
            logger.info(f"Auto-sending congratulations email to job aspirant: {email} for {job} (Score: {score_percent}%, Threshold: {threshold}%)")
            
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
                    frontend_url = "http://localhost:5173"
                    confirm_link = f"{frontend_url}/confirm-slot/{match_id}"
                    
                    slot_subject = slot_selection_template.get("subject", "Select Your Interview Slot for: {job}").format(job=job)
                    slot_body = slot_selection_template.get("body", "Dear Candidate,\n\nPlease select your interview slot using: {confirm_link}").format(job=job, confirm_link=confirm_link)
                    
                    slot_success = send_email(sender_email, email, slot_subject, slot_body, sender_password)
                    
                    if slot_success:
                        logger.info(f"Auto-sent slot selection email to job aspirant: {email} for {job}")
                        update_data["interview_status"] = "SLOT_SELECTION_SENT"
                        # Store interview details for slot confirmation
                        update_data["interview_details"] = {
                            "proposed_slots": settings.get("interview_slots", []),
                            "sender_email": sender_email
                        }
                    else:
                        logger.warning(f"Failed to send slot selection email to job aspirant {email}")
                
                matches_collection.update_one(
                    {"_id": ObjectId(match_id)},
                    {"$set": update_data}
                )
                
                logger.info(f"Auto-emails sent successfully to job aspirant {email} for {job}")
                return True
            else:
                logger.warning(f"Auto-email sending failed for job aspirant {email}, DB not updated.")
                return False
        else:
            logger.info(f"Job aspirant {email} did not meet threshold (Score: {score_percent}%, Threshold: {threshold}%) - no auto-email sent")
            return False
            
    except Exception as e:
        logger.error(f"Error in trigger_auto_emails_for_match: {e}")
        return False

@job_aspirant_router.get("/job-aspirant/available-jobs")
async def get_available_jobs():
    """
    Get list of all available job descriptions for job aspirants to choose from
    """
    try:
        jobs = list(jds_collection.find(
            {},
            {
                "_id": 1,
                "filename": 1,
                "job_title": 1,
                "company": 1,
                "location": 1,
                "job_type": 1,
                "experience_level": 1,
                "salary_range": 1,
                "content": 1,
                "uploaded_at": 1,
                "size_bytes": 1
            }
        ))
        
        job_list = []
        for job in jobs:
            job_info = {
                "jd_id": str(job["_id"]),
                "title": job.get("job_title", job.get("filename", "Unknown Job")),
                "filename": job.get("filename"),
                "company": job.get("company", ""),
                "location": job.get("location", ""),
                "job_type": job.get("job_type", ""),
                "experience_level": job.get("experience_level", ""),
                "salary_range": job.get("salary_range", ""),
                "content": job.get("content", ""),
                "uploaded_at": str(job.get("uploaded_at")),
                "size_kb": round(job.get("size_bytes", 0) / 1024, 2) if job.get("size_bytes") else None
            }
            job_list.append(job_info)
        
        return JSONResponse(content={
            "message": "Available job positions",
            "total_jobs": len(job_list),
            "jobs": job_list
        })
        
    except Exception as e:
        logger.exception(f"❌ Error fetching available jobs: {e}")
        return JSONResponse(status_code=500, content={"error": f"Failed to fetch jobs: {str(e)}"})
    

@job_aspirant_router.post("/job-aspirant/apply-all-jobs")
async def job_aspirant_apply_all_jobs(
    resume: UploadFile = File(...),
    job_aspirant_name: str = Form(...),
    email: str = Form(...),
    mobile: str = Form(...),
    experience: str = Form(...),
    graduation: str = Form(...),
    college_name: str = Form(...),
    preferred_location: str = Form(...)
):
    """
    Job aspirant applies to all available jobs with resume upload.
    This creates formal job applications that enter the hiring pipeline.
    """
    logger.info(f"Job aspirant {job_aspirant_name} applying to all available jobs")
    
    # Validate file
    if not resume.filename:
        return JSONResponse(status_code=400, content={"error": "No resume file uploaded"})
    
    allowed_exts = CONFIG.get("allowed_extensions_resume", ["pdf", "doc", "docx"])
    if '.' not in resume.filename or resume.filename.rsplit('.', 1)[1].lower() not in allowed_exts:
        return JSONResponse(status_code=400, content={"error": "Invalid file type. Please upload PDF, DOC, or DOCX"})
    
    filename = secure_filename(resume.filename)
    file_data = await resume.read()
    
    if len(file_data) > MAX_FILE_SIZE:
        return JSONResponse(status_code=400, content={"error": "File too large. Maximum size is 5MB"})
    
    try:

        resume_doc = {
            "filename": filename,
            "job_aspirant_name": job_aspirant_name,
            "email": email,
            "mobile": mobile,
            "experience": experience,
            "graduation": graduation,
            "college_name": college_name,
            "preferred_location": preferred_location,
            "uploaded_at": datetime.now().isoformat(),
            "size_bytes": len(file_data),
            "extension": filename.rsplit('.', 1)[1].lower(),
            "application_type": "apply_all_jobs"
        }
        
        resume_id = resume_connector.insert_resume(resume_doc, file_data)
        
        # Get all job descriptions
        jds = list(jds_collection.find())
        
        # Process matching against all jobs
        match_results = []
        match_ids_for_auto_email = []
        
        for jd in jds:
            try:
                # Get JD content
                jd_content = None
                if "file_id" in jd:
                    grid_out = fs.get(jd["file_id"])
                    jd_content = grid_out.read()
                
                if jd_content:
                    # Process AI matching
                    result = process_matching_single(
                        (filename, file_data),
                        (jd.get("filename", "job.txt"), jd_content)
                    )
                    
                    if result:
                        # Store match result with formal application status
                        match_doc = {
                            "resume_id": resume_id,
                            "jd_id": jd["_id"],
                            "match_result": result,
                            "timestamp": datetime.now().timestamp(),
                            "email_status": "Pending",  # Can trigger HR emails
                            "interview_status": "NOT_SORT_LISTED_YET",
                            "application_type": "formal_application"
                        }
                        match_id = matches_collection.insert_one(match_doc).inserted_id
                        match_ids_for_auto_email.append(str(match_id))
                        
                        # Add job info to result
                        result["job_id"] = str(jd["_id"])
                        result["job_title"] = jd.get("job_title", jd.get("filename", "Unknown Position"))
                        match_results.append(result)
                        
            except Exception as e:
                logger.error(f"Error processing match for JD {jd['_id']}: {e}")
                continue
        
        # Sort by score descending
        match_results.sort(key=lambda x: x.get("score", 0), reverse=True)
        
        # Trigger auto-emails for all matches if enabled
        auto_email_count = 0
        for match_id in match_ids_for_auto_email:
            if trigger_auto_emails_for_match(match_id):
                auto_email_count += 1
        
        logger.info(f"Job aspirant {job_aspirant_name} applied to {len(match_results)} jobs. Auto-emails sent: {auto_email_count}")
        
        response_data = {
            "status": "success",
            "message": f"Successfully applied to {len(match_results)} positions",
            "resume_id": resume_id,
            "applications_created": len(match_results),
            "matches": match_results,
            "job_aspirant_info": {
                "name": job_aspirant_name,
                "email": email,
                "mobile": mobile
            }
        }
        
        if auto_email_count > 0:
            response_data["auto_emails_sent"] = auto_email_count
            response_data["auto_email_message"] = f"Automatic emails sent for {auto_email_count} qualifying positions"
        
        return JSONResponse(content=response_data)
        
    except Exception as e:
        logger.error(f"Error in job aspirant apply all jobs: {e}")
        return JSONResponse(status_code=500, content={"error": "Application failed. Please try again."})



@job_aspirant_router.post("/job-aspirant/apply-specific-job/{jd_id}")
async def job_aspirant_apply_specific_job(
    jd_id: str,
    resume: UploadFile = File(...),
    job_aspirant_name: str = Form(...),
    email: str = Form(...),
    mobile: str = Form(...),
    experience: str = Form(...),
    graduation: str = Form(...),
    college_name: str = Form(...),
    preferred_location: str = Form(...)
):
    """
    Job aspirant applies to a specific job with resume upload.
    This creates a formal job application that enters the hiring pipeline.
    """
    logger.info(f"Job aspirant {job_aspirant_name} applying to specific job {jd_id}")
    
    # Validate file
    if not resume.filename:
        return JSONResponse(status_code=400, content={"error": "No resume file uploaded"})
    
    allowed_exts = CONFIG.get("allowed_extensions_resume", ["pdf", "doc", "docx"])
    if '.' not in resume.filename or resume.filename.rsplit('.', 1)[1].lower() not in allowed_exts:
        return JSONResponse(status_code=400, content={"error": "Invalid file type. Please upload PDF, DOC, or DOCX"})
    
    try:
        # Get specific JD
        jd = jds_collection.find_one({"_id": ObjectId(jd_id)})
        if not jd:
            return JSONResponse(status_code=404, content={"error": "Job description not found"})
        
        filename = secure_filename(resume.filename)
        file_data = await resume.read()
        
        if len(file_data) > MAX_FILE_SIZE:
            return JSONResponse(status_code=400, content={"error": "File too large. Maximum size is 5MB"})
        
        # Store resume metadata with application info
        resume_doc = {
            "filename": filename,
            "job_aspirant_name": job_aspirant_name,
            "email": email,
            "mobile": mobile,
            "experience": experience,
            "graduation": graduation,
            "college_name": college_name,
            "preferred_location": preferred_location,
            "uploaded_at": datetime.now().isoformat(),
            "size_bytes": len(file_data),
            "extension": filename.rsplit('.', 1)[1].lower(),
            "application_type": "apply_specific_job",
            "jd_id": jd_id
        }
        
        resume_id = resume_connector.insert_resume(resume_doc,file_data)
        
        # Get JD content
        jd_content = None
        if "file_id" in jd:
            grid_out = fs.get(jd["file_id"])
            jd_content = grid_out.read()
        
        if not jd_content:
            return JSONResponse(status_code=500, content={"error": "Could not retrieve job description content"})
        
        # Process AI matching
        result = process_matching_single(
            (filename, file_data),
            (jd.get("filename", "job.txt"), jd_content)
        )
        
        if not result:
            return JSONResponse(status_code=500, content={"error": "Matching analysis failed"})
        
        resume_hash = generate_resume_hash(resume_doc)
        jd_hash = generate_jd_hash(jd)
        combined_hash = f"{resume_hash}:{jd_hash}"
        # Store match result with formal application status
        match_doc = {
            "resume_id": resume_id,
            "jd_id": jd["_id"],
            "match_result": result,
            "timestamp": datetime.now().timestamp(),
            "email_status": "Pending",  # Can trigger HR emails
            "interview_status": "NOT_SORT_LISTED_YET",
            "application_type": "formal_application_specific",
            "combined_hash": combined_hash,
        }
        
        match_id = matches_collection.insert_one(match_doc).inserted_id
        
        # Prepare response
        threshold = CONFIG.get("threshold", 70)
        score = result.get("score", 0)
        qualified = score >= threshold
        
        # Trigger auto-emails if candidate is qualified and auto-email is enabled
        auto_email_sent = False
        if qualified:
            auto_email_sent = trigger_auto_emails_for_match(str(match_id))
        
        response = {
            "status": "success",
            "message": f"Successfully applied to {jd.get('job_title', jd.get('filename', 'position'))}",
            "resume_id": resume_id,
            "match_id": str(match_id),
            "application_created": True,
            "job_details": {
                "jd_id": str(jd["_id"]),
                "job_title": jd.get("job_title", jd.get("filename", "Unknown Job")),
                "filename": jd.get("filename")
            },
            "match_analysis": {
                "score": score,
                "explanation": result.get("explanation", ""),
                "threshold": threshold,
                "qualified": qualified,
                "status": "QUALIFIED" if qualified else "NOT_QUALIFIED"
            },
            "job_aspirant_info": {
                "name": job_aspirant_name,
                "email": email,
                "mobile": mobile
            },
            "next_steps": {
                "message": "Your application has been submitted successfully. HR team will review and contact you if shortlisted.",
                "qualified": "You meet the requirements! Higher chance of being shortlisted." if qualified else None,
                "not_qualified": "Consider improving skills in the mentioned areas." if not qualified else None
            }
        }
        
        # Add auto-email information to response
        if auto_email_sent:
            response["auto_email_sent"] = True
            response["auto_email_message"] = "Congratulations! You've been automatically shortlisted and an email has been sent to you."
            response["next_steps"]["auto_email_info"] = "Check your email for further instructions from the HR team."
        elif qualified:
            response["auto_email_sent"] = False
            response["auto_email_message"] = "You qualify for this position! The HR team will contact you if auto-emails are enabled."
        
        logger.info(f"Job aspirant {job_aspirant_name} applied to specific job: {score}% match for {jd.get('filename')}. Auto-email sent: {auto_email_sent}")
        return JSONResponse(content=response)
        
    except Exception as e:
        logger.exception(f"❌ Error in job aspirant apply specific job: {e}")
        return JSONResponse(status_code=500, content={"error": f"Application failed: {str(e)}"})


@job_aspirant_router.get("/preview-jd-file/{jd_id}")
async def preview_jd_file(jd_id: str):
    """
    Preview the original text file content for a job description
    """
    try:
        # Validate ObjectId format
        if not ObjectId.is_valid(jd_id):
            return JSONResponse(status_code=400, content={"error": "Invalid JD ID format"})
        
        # Find JD in database
        jd = jds_collection.find_one({"_id": ObjectId(jd_id)})
        
        if not jd:
            return JSONResponse(status_code=404, content={"error": "Job Description not found"})
        
        # Get file content from GridFS
        if "file_id" not in jd:
            return JSONResponse(status_code=404, content={"error": "File content not found"})
        
        try:
            grid_out = fs.get(jd["file_id"])
            file_content = grid_out.read()
            
            # Decode content as text (assuming UTF-8 encoding)
            try:
                text_content = file_content.decode('utf-8')
            except UnicodeDecodeError:
                # Try with different encoding if UTF-8 fails
                text_content = file_content.decode('latin-1')
            
            logger.info(f"Successfully retrieved file content for JD: {jd_id}")
            return PlainTextResponse(content=text_content)
            
        except Exception as e:
            logger.error(f"Error reading file from GridFS: {e}")
            return JSONResponse(status_code=500, content={"error": "Error reading file content"})
        
    except Exception as e:
        logger.exception(f"❌ Error in preview JD file: {e}")
        return JSONResponse(status_code=500, content={"error": f"Failed to preview file: {str(e)}"})