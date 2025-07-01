import logging
import time
from typing import List, Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
from datetime import datetime
from werkzeug.utils import secure_filename
from bson import ObjectId

from app.db import resumes_collection, jds_collection, matches_collection, fs
from app.config import CONFIG
from app.utils import process_matching_single
from app.tools.parse_resume import parse_resume

logger = logging.getLogger(__name__)
student_router = APIRouter()

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

@student_router.post("/student/compare-all-jobs")
async def student_compare_all_jobs(
    resume: UploadFile = File(...),
    email: str = Form(...),
    mobile: str = Form(...),
    experience: str = Form(...),
    graduation: str = Form(...),
    college_name: str = Form(...),
    preferred_location: str = Form(...)
):
    """
    Student uploads resume and gets instant scores against ALL available job descriptions
    """
    logger.info(f"Student {email} comparing resume against all jobs")
    
    # Validate file
    if not resume.filename:
        return JSONResponse(status_code=400, content={"error": "No file uploaded"})

    allowed_exts = CONFIG.get("allowed_extensions_resume", [])
    if '.' not in resume.filename or resume.filename.rsplit('.', 1)[1].lower() not in allowed_exts:
        return JSONResponse(status_code=400, content={"error": "Invalid file type. Please upload PDF, DOC, or DOCX"})

    filename = secure_filename(resume.filename)
    file_data = await resume.read()
    
    if len(file_data) > MAX_FILE_SIZE:
        return JSONResponse(status_code=400, content={"error": "File too large. Maximum size: 5MB"})

    try:
        # Store resume temporarily
        file_id = fs.put(file_data, filename=filename, content_type=resume.content_type)
        
        resume_metadata = {
            "filename": filename,
            "uploaded_at": datetime.utcnow().isoformat(),
            "size_bytes": len(file_data),
            "extension": filename.rsplit('.', 1)[1].lower(),
            "email": email,
            "mobile": mobile,
            "experience": experience,
            "graduation": graduation,
            "college_name": college_name,
            "preferred_location": preferred_location,
            "file_id": file_id,
            "type": "student_instant_match"
        }
        
        resume_id = resumes_collection.insert_one(resume_metadata).inserted_id
        logger.info(f"✅ Resume stored temporarily with ID: {resume_id}")

        # Get all available job descriptions
        all_jds = list(jds_collection.find())
        if not all_jds:
            return JSONResponse(status_code=404, content={"error": "No job descriptions available"})

        match_results = []
        
        # Compare against each JD
        for jd in all_jds:
            try:
                # Get JD content
                jd_content = None
                if "file_id" in jd:
                    jd_file = fs.get(jd["file_id"])
                    jd_content = (jd.get("filename", "job.txt"), jd_file.read())
                
                if jd_content:
                    # Perform matching
                    result = process_matching_single(
                        (filename, file_data), 
                        jd_content
                    )
                    
                    if result:
                        # Store match result
                        match_record = {
                            "resume_id": resume_id,
                            "jd_id": jd["_id"],
                            "match_result": result,
                            "timestamp": time.time(),
                            "type": "student_instant_match",
                            "email_status": "Not_Applicable",
                            "interview_status": "STUDENT_SELF_ASSESSMENT"
                        }
                        
                        match_id = matches_collection.insert_one(match_record).inserted_id
                        
                        # Add JD details to result
                        enhanced_result = {
                            **result,
                            "match_id": str(match_id),
                            "job_title": jd.get("job_title", jd.get("filename", "Unknown Job")),
                            "jd_id": str(jd["_id"]),
                            "threshold": CONFIG.get("threshold", 70),
                            "qualified": result.get("score", 0) >= CONFIG.get("threshold", 70)
                        }
                        
                        match_results.append(enhanced_result)
                        logger.info(f"✅ Match completed: {result.get('score')}% for {jd.get('filename')}")
                        
            except Exception as e:
                logger.error(f"❌ Error matching with JD {jd.get('filename')}: {e}")
                continue

        # Sort results by score (highest first)
        match_results.sort(key=lambda x: x.get("score", 0), reverse=True)
        
        response = {
            "message": "Resume analyzed against all available positions",
            "student_email": email,
            "resume_id": str(resume_id),
            "total_jobs_analyzed": len(match_results),
            "threshold": CONFIG.get("threshold", 70),
            "matches": match_results,
            "summary": {
                "qualified_positions": len([r for r in match_results if r.get("qualified", False)]),
                "best_match_score": match_results[0].get("score", 0) if match_results else 0,
                "average_score": sum(r.get("score", 0) for r in match_results) / len(match_results) if match_results else 0
            }
        }
        
        logger.info(f"🎯 Student {email} analysis complete: {len(match_results)} jobs analyzed")
        return JSONResponse(content=response)

    except Exception as e:
        logger.exception(f"❌ Error in student compare all jobs: {e}")
        return JSONResponse(status_code=500, content={"error": f"Processing failed: {str(e)}"})


@student_router.post("/student/compare-specific-job/{jd_id}")
async def student_compare_specific_job(
    jd_id: str,
    resume: UploadFile = File(...),
    email: str = Form(...),
    mobile: str = Form(...),
    experience: str = Form(...),
    graduation: str = Form(...),
    college_name: str = Form(...),
    preferred_location: str = Form(...)
):
    """
    Student uploads resume and gets instant score against a SPECIFIC job description
    """
    logger.info(f"Student {email} comparing resume against job {jd_id}")
    
    # Validate file
    if not resume.filename:
        return JSONResponse(status_code=400, content={"error": "No file uploaded"})

    allowed_exts = CONFIG.get("allowed_extensions_resume", [])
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
            return JSONResponse(status_code=400, content={"error": "File too large. Maximum size: 5MB"})

        # Store resume temporarily
        file_id = fs.put(file_data, filename=filename, content_type=resume.content_type)
        
        resume_metadata = {
            "filename": filename,
            "uploaded_at": datetime.utcnow().isoformat(),
            "size_bytes": len(file_data),
            "extension": filename.rsplit('.', 1)[1].lower(),
            "email": email,
            "mobile": mobile,
            "experience": experience,
            "graduation": graduation,
            "college_name": college_name,
            "preferred_location": preferred_location,
            "file_id": file_id,
            "type": "student_specific_match",
            "target_jd_id": jd_id
        }
        
        resume_id = resumes_collection.insert_one(resume_metadata).inserted_id

        # Get JD content
        jd_content = None
        if "file_id" in jd:
            jd_file = fs.get(jd["file_id"])
            jd_content = (jd.get("filename", "job.txt"), jd_file.read())
        
        if not jd_content:
            return JSONResponse(status_code=500, content={"error": "Could not retrieve job description content"})

        # Perform matching
        result = process_matching_single(
            (filename, file_data), 
            jd_content
        )
        
        if not result:
            return JSONResponse(status_code=500, content={"error": "Matching analysis failed"})

        # Store match result
        match_record = {
            "resume_id": resume_id,
            "jd_id": jd["_id"],
            "match_result": result,
            "timestamp": time.time(),
            "type": "student_specific_match",
            "email_status": "Not_Applicable",
            "interview_status": "STUDENT_SELF_ASSESSMENT"
        }
        
        match_id = matches_collection.insert_one(match_record).inserted_id
        
        # Prepare detailed response
        threshold = CONFIG.get("threshold", 70)
        score = result.get("score", 0)
        qualified = score >= threshold
        
        response = {
            "message": "Resume analyzed for specific position",
            "student_email": email,
            "resume_id": str(resume_id),
            "match_id": str(match_id),
            "job_details": {
                "jd_id": str(jd["_id"]),
                "job_title": jd.get("job_title", jd.get("filename", "Unknown Job")),
                "filename": jd.get("filename")
            },
            "analysis": {
                "score": score,
                "explanation": result.get("explanation", ""),
                "threshold": threshold,
                "qualified": qualified,
                "status": "QUALIFIED" if qualified else "NOT_QUALIFIED"
            },
            "next_steps": {
                "qualified": "You meet the requirements! HR team may contact you for next steps." if qualified else None,
                "not_qualified": "Consider improving skills in the mentioned areas and apply again." if not qualified else None,
                "feedback": result.get("explanation", "")
            }
        }
        
        logger.info(f"🎯 Student {email} specific job analysis complete: {score}% for {jd.get('filename')}")
        return JSONResponse(content=response)

    except Exception as e:
        logger.exception(f"❌ Error in student compare specific job: {e}")
        return JSONResponse(status_code=500, content={"error": f"Processing failed: {str(e)}"})


@student_router.get("/student/available-jobs")
async def get_available_jobs():
    """
    Get list of all available job descriptions for students to choose from
    """
    try:
        jobs = list(jds_collection.find(
            {}, 
            {
                "_id": 1, 
                "filename": 1, 
                "job_title": 1, 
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
