import logging
from fastapi import APIRouter
from fastapi.responses import JSONResponse, StreamingResponse
from bson import ObjectId
from datetime import datetime
import io
from app.connectors.factory import get_resume_connector
from app.db import matches_collection, jds_collection

resume_connector = get_resume_connector()
logger = logging.getLogger(__name__)
recruiter_router = APIRouter()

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
        matches = list(matches_collection.find({"email_status": "Pending"}))
        
        formatted_matches = []
        for match in matches:
            resume = resume_connector.get_resume_by_id(match["resume_id"])
            jd = jds_collection.find_one({"_id": match["jd_id"]})
            
            if resume and jd:
                formatted_match = {
                    "_id": str(match["_id"]),
                    "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
                    "email": resume.get("email", ""),
                    "score": match["match_result"].get("score", 0),
                    "explanation": match["match_result"].get("explanation", ""),
                    "resume_filename": resume.get("filename", ""),
                    "email_status": match.get("email_status", "Pending")
                }
                formatted_matches.append(formatted_match)
        
        return JSONResponse(content={"matches": formatted_matches})
    except Exception as e:
        logger.error(f"Error fetching pending email matches: {e}")
        return JSONResponse(status_code=500, content={"error": "Failed to fetch matches"})

@recruiter_router.get("/api/matches/sent-emails")  
def get_sent_email_matches():
    """Get matches where emails have been sent"""
    try:
        matches = list(matches_collection.find({"email_status": "Sent"}))
        
        formatted_matches = []
        for match in matches:
            resume = resume_connector.get_resume_by_id(match["resume_id"])
            jd = jds_collection.find_one({"_id": match["jd_id"]})
            
            if resume and jd:
                formatted_match = {
                    "_id": str(match["_id"]),
                    "candidate_name": resume.get("filename", "").replace("_resume.pdf", "").replace("_", " ").title(),
                    "email": resume.get("email", ""),
                    "score": match["match_result"].get("score", 0),
                    "resume_filename": resume.get("filename", ""),
                    "email_status": match.get("email_status", "Sent")
                }
                formatted_matches.append(formatted_match)
        
        return JSONResponse(content={"matches": formatted_matches})
    except Exception as e:
        logger.error(f"Error fetching sent email matches: {e}")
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
