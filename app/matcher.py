# app/services/matching_service.py
import hashlib
import time
import logging
from bson.objectid import ObjectId
from app.utils import process_matching_single
from app.db import jds_collection, matches_collection, fs
from app.connectors.factory import get_resume_connector

resume_connector = get_resume_connector()
matched_hashes = set()
logger = logging.getLogger(__name__) 

def generate_resume_hash(resume):
    email = resume.get("email", "")
    job_title = resume.get("job_description_title", "")
    date = str(resume.get("uploaded_at", ""))[:10]
    phone = resume.get("mobile", "")
    base = f"{email}-{job_title}-{date}-{phone}"
    return hashlib.sha256(base.encode()).hexdigest()

def generate_jd_hash(jd):
    title = jd.get("job_title", jd.get("filename", ""))
    return hashlib.sha256(title.strip().lower().encode()).hexdigest()

def get_file_content(file_id):
    try:
        if isinstance(file_id, str):
            file_id = ObjectId(file_id)
        grid_out = fs.get(file_id)
        return grid_out.read()
    except Exception as e:
        logger.error(f"Failed to read file from GridFS (id={file_id}): {e}")
        return None

def perform_resume_jd_matching():
    resumes = resume_connector.get_all_resumes()
    jds = list(jds_collection.find())
    logger.info("Started resume-JD matching process.")
    logger.info(f"Total resumes: {len(resumes)}, Total JDs: {len(jds)}")

    for jd in jds:
        relevant_resumes = [r for r in resumes if str(r["jd_id"]) == str(jd["_id"])]
        for resume in relevant_resumes:
            resume_hash = generate_resume_hash(resume)
            jd_hash = generate_jd_hash(jd)
            combined_hash = f"{resume_hash}:{jd_hash}"

            if combined_hash in matched_hashes:
                logger.info("Skipping duplicate match.")
                continue

            resume_input = None
            jd_input = None

            if "file_id" in resume:
                resume_content = resume_connector.get_resume_file(resume["file_id"])
                if resume_content:
                    resume_input = (resume.get("filename", "resume.pdf"), resume_content)
                else:
                    logger.warning(f"Missing content for resume: {resume.get('filename')}")

            if "file_id" in jd:
                jd_content = get_file_content(jd["file_id"])
                if jd_content:
                    jd_input = (jd.get("filename", "jd.pdf"), jd_content)
                else:
                    logger.warning(f"Missing content for JD: {jd.get('filename')}")

            if not (resume_input and jd_input):
                logger.warning("Skipping matching due to missing resume or JD content.")
                continue

            result = process_matching_single(resume_input, jd_input)
            if not result:
                logger.info(f"No match result for {resume.get('filename')} and {jd.get('filename')}.")
                continue

            matches_collection.insert_one({
                "resume_id": resume_connector.get_id(resume),
                "jd_id": jd["_id"],
                "match_result": result,
                "timestamp": time.time(),
                "email_status": "Pending",
                "interview_status": "NOT_SORT_LISTED_YET",
                "interview_details": {"datetime": "NA"}
            })

            matched_hashes.add(combined_hash)
            logger.info(
                f"Stored match: {resume.get('filename')} ↔ {jd.get('filename')} "
                f"(Score: {result['score']})"
            )
