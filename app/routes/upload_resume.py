from copy import deepcopy
import logging
from fastapi import APIRouter, UploadFile, File, Form
from fastapi.responses import JSONResponse
from datetime import datetime
from werkzeug.utils import secure_filename
from bson import ObjectId

from app.connectors.factory import get_resume_connector
from app.config import CONFIG

logger = logging.getLogger(__name__)
resume_router = APIRouter()

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

@resume_router.post("/upload-resume")
async def upload_resume(
    resume: UploadFile = File(...),
    jd_id: str = Form(...),
    job_description_title: str = Form(...),
    email: str = Form(...),
    mobile: str = Form(...),
    experience: str = Form(...),
    graduation: str = Form(...),
    college_name: str = Form(...),
    preferred_location: str = Form(...)
):
    if not resume.filename:
        logger.error("No resume file uploaded.")
        return JSONResponse(status_code=400, content={"error": "No file uploaded"})

    allowed_exts = CONFIG.get("allowed_extensions_resume", [])
    if '.' not in resume.filename or resume.filename.rsplit('.', 1)[1].lower() not in allowed_exts:
        logger.warning(f"Invalid resume file type: {resume.filename}")
        return JSONResponse(status_code=400, content={"error": "Invalid file type"})

    filename = secure_filename(resume.filename)
    extension = filename.rsplit('.', 1)[1].lower()

    file_data = await resume.read() # Remove this. It can load a large file into backend. Need a better way to check this out.
    if len(file_data) > MAX_FILE_SIZE:
        logger.warning(f"Resume file too large: {filename}")
        return JSONResponse(status_code=400, content={"error": "File too large"})

    try:       
        uploaded_time = datetime.utcnow()
        metadata = {
            "jd_id": jd_id,
            "filename": filename,
            "uploaded_at": uploaded_time,
            "size_bytes": len(file_data),
            "extension": extension,
            "job_description_title": job_description_title,
            "email": email,
            "mobile": mobile,
            "experience": experience,
            "graduation": graduation,
            "college_name": college_name,
            "preferred_location": preferred_location
        }
        resume_connector = get_resume_connector()
        inserted_id = resume_connector.insert_resume(metadata=metadata,file_content=file_data)

        # Now create a JSON-serializable copy
        response_metadata = deepcopy(metadata)
        
        # Convert ObjectId to string safely
        if inserted_id is not None:
            response_metadata["_id"] = str(inserted_id)
        else:
            response_metadata["_id"] = None
            
        response_metadata["uploaded_at"] = uploaded_time.isoformat()
        
        # Ensure all ObjectId fields are converted to strings for JSON serialization
        for key, value in response_metadata.items():
            if isinstance(value, ObjectId):
                response_metadata[key] = str(value)

        return JSONResponse(status_code=201, content={
            "message": "Resume uploaded and stored in DB successfully",
            "resume_id": response_metadata["_id"],
            "metadata": response_metadata
        })

    except Exception as e:
        logger.exception("Error during resume upload.")
        return JSONResponse(status_code=500, content={"error": "Internal server error"})
