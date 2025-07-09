from collections import defaultdict
import logging
from fastapi import Query
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse, PlainTextResponse
from bson import ObjectId
from app.connectors.factory import get_resume_connector
from app.db import jds_collection, fs

logger = logging.getLogger(__name__)
jd_api_router = APIRouter(prefix="/api/jd")


@jd_api_router.get("/all")
async def get_all_jds():
    try:
        jds_cursor = jds_collection.find({})
        jds = []
        for jd in jds_cursor:
            jd["_id"] = str(jd["_id"])
            if "uploaded_at" in jd:
                jd["uploaded_at"] = jd["uploaded_at"].isoformat()
            if "file_id" in jd:
                jd["file_id"] = str(jd["file_id"])
            logger.info(f"this is the jd_id: {jd["_id"]}")
            jds.append(jd)

        if not jds:
            raise HTTPException(status_code=404, detail="No Job Descriptions found")

        return JSONResponse(content={"jds": jds})

    except Exception as e:
        logger.exception("Error while retrieving all JDs")
        raise HTTPException(status_code=500, detail="Internal server error")


@jd_api_router.get("/get/{jd_id}")
async def get_jd_by_id(jd_id: str):
    try:
        # Validate ObjectId format
        if not ObjectId.is_valid(jd_id):
            raise HTTPException(status_code=400, detail="Invalid JD ID format")
        
        # Find JD in database
        jd = jds_collection.find_one({"_id": ObjectId(jd_id)})
        
        if not jd:
            raise HTTPException(status_code=404, detail="Job Description not found")
        
        # Convert ObjectId to string for JSON serialization
        jd["_id"] = str(jd["_id"])
        
        # Convert datetime to string if it exists
        if "uploaded_at" in jd:
            jd["uploaded_at"] = jd["uploaded_at"].isoformat()
        
        # Convert file_id to string if it exists
        if "file_id" in jd:
            jd["file_id"] = str(jd["file_id"])
        
        logger.info(f"Retrieved JD: {jd_id}")
        return JSONResponse(content={"jd": jd})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error while retrieving JD")
        raise HTTPException(status_code=500, detail="Internal server error")

@jd_api_router.get("/resumes")
async def get_all_resumes_by_JDId(jd_id: str = Query(default=None, description="Optional JD ID to filter resumes")):
    try:
        resume_connector = get_resume_connector()
        resumes = resume_connector.get_all_resumes()
        resume_dict = defaultdict(list)

        for resume in resumes:
            current_jd_id = str(resume["jd_id"])
            if jd_id and current_jd_id != jd_id:
                continue  # Skip if filtering and it doesn't match

            resume_data = {
                "filename": resume["filename"],
                "uploaded_at": resume["uploaded_at"].isoformat(),
                "email": resume["email"],
                "experience": resume["experience"],
                "graduation": resume["graduation"],
                "_id": resume_connector.get_id(resume),
                "file_id": str(resume["file_id"])
            }
            resume_dict[current_jd_id].append(resume_data)

        return JSONResponse(content=dict(resume_dict))

    except Exception as e:
        logger.exception("Error while retrieving resumes by JD")
        raise HTTPException(status_code=500, detail="Internal server error")
    
@jd_api_router.get("/file/{file_id}")
async def get_jd_file(file_id: str):
    try:
        file = fs.find_one({"_id": ObjectId(file_id)})

        if not file:
            raise HTTPException(status_code=404, detail="JD content not found")

        content = file.read().decode("utf-8", errors="ignore")  # works if content is text
        return PlainTextResponse(content)
    except Exception as e:
        logger.exception("Failed to fetch JD file content")
        raise HTTPException(status_code=500, detail="Could not load JD file")