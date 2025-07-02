import logging
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from bson import ObjectId

from app.db import jds_collection

logger = logging.getLogger(__name__)
jd_api_router = APIRouter()

@jd_api_router.get("/api/jd/{jd_id}")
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