import logging
from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from bson import ObjectId
from datetime import datetime
from werkzeug.utils import secure_filename

from app.db import jds_collection, resumes_collection, matches_collection, fs
from app.utils import process_matching_single
from app.config import CONFIG

logger = logging.getLogger(__name__)
job_application_router = APIRouter()
templates = Jinja2Templates(directory="app/templates")

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

@job_application_router.get("/job-application/", response_class=HTMLResponse)
async def job_application_page(request: Request):
    """Single student application page - apply without seeing job descriptions"""
    try:
        # Get count of available jobs for display
        job_count = jds_collection.count_documents({})
        
        logger.info(f"Rendering job application page with {job_count} available positions")
        return templates.TemplateResponse("job_application.html", {
            "request": request, 
            "job_count": job_count
        })
    except Exception as e:
        logger.error(f"Error loading job application page: {e}")
        raise HTTPException(status_code=500, detail="Failed to load application page")

@job_application_router.post("/job-application/apply")
async def apply_to_jobs(
    resume: UploadFile = File(...),
    student_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    experience: str = Form(...),
    education: str = Form(...),
    skills: str = Form(...)
):
    """Apply with resume - backend automatically checks against all available jobs"""
    try:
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
        
        # Store resume in GridFS
        file_id = fs.put(file_data, filename=filename, content_type=resume.content_type)
        
        # Store resume metadata
        resume_doc = {
            "filename": filename,
            "student_name": student_name,
            "email": email,
            "phone": phone,
            "experience": experience,
            "education": education,
            "skills": skills,
            "uploaded_at": datetime.now().isoformat(),
            "file_id": file_id,
            "size_bytes": len(file_data),
            "extension": filename.rsplit('.', 1)[1].lower()
        }
        
        resume_result = resumes_collection.insert_one(resume_doc)
        resume_id = resume_result.inserted_id
        
        # Get all job descriptions
        jds = list(jds_collection.find())
        
        # Process matching against all jobs
        match_results = []
        for jd in jds:
            try:
                # Get JD content
                jd_content = None
                if "file_id" in jd:
                    if isinstance(file_id, str):
                        file_id = ObjectId(file_id)
                    grid_out = fs.get(jd["file_id"])
                    jd_content = grid_out.read()
                
                if jd_content:
                    # Process AI matching
                    result = process_matching_single(
                        (filename, file_data),
                        (jd.get("filename", "job.txt"), jd_content)
                    )
                    
                    if result:
                        # Store match result
                        match_doc = {
                            "resume_id": resume_id,
                            "jd_id": jd["_id"],
                            "match_result": result,
                            "timestamp": datetime.now().timestamp(),
                            "email_status": "Pending",
                            "interview_status": "NOT_SHORTLISTED_YET",
                            "application_type": "student_application"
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
        
        logger.info(f"Student {student_name} applied to {len(match_results)} jobs")
        return JSONResponse(content={
            "status": "success",
            "message": f"Applied to {len(match_results)} positions successfully",
            "resume_id": str(resume_id),
            "matches": match_results,
            "student_info": {
                "name": student_name,
                "email": email,
                "phone": phone
            }
        })
        
    except Exception as e:
        logger.error(f"Error in apply_to_all_jobs: {e}")
        return JSONResponse(status_code=500, content={"error": "Application failed. Please try again."})

