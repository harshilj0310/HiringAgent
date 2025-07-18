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
                        matches_collection.insert_one(match_doc)
                        
                        # Add job info to result
                        result["job_id"] = str(jd["_id"])
                        result["job_title"] = jd.get("job_title", jd.get("filename", "Unknown Position"))
                        match_results.append(result)
                        
            except Exception as e:
                logger.error(f"Error processing match for JD {jd['_id']}: {e}")
                continue
        
        # Sort by score descending
        match_results.sort(key=lambda x: x.get("score", 0), reverse=True)
        
        logger.info(f"Job aspirant {job_aspirant_name} applied to {len(match_results)} jobs")
        return JSONResponse(content={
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
        })
        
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
        
        logger.info(f"Job aspirant {job_aspirant_name} applied to specific job: {score}% match for {jd.get('filename')}")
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