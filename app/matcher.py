# app/services/matching_service.py
import hashlib
import time
import logging
from bson.objectid import ObjectId
from app.config import CONFIG
from app.db import jds_collection, matches_collection, fs
from app.connectors.factory import get_resume_connector
from app.tools.parse_resume import parse_resume
from app.tools.JD_parser import parse_job_description
from app.tools.jd_json_jobmatching import match_parsed_resume_to_job

resume_connector = get_resume_connector()
matched_hashes = set()
logger = logging.getLogger(__name__) 
THRESHOLD = CONFIG.get("threshold", 0.6)

def process_matching_single(resume_tuple, jd_tuple):
    """
    Matches a single resume with a single job description.

    Args:
        resume_tuple: (filename, content_bytes)
        jd_tuple: (filename, content_bytes)

    Returns:
        Match result dict or None
    """
    resume_filename, resume_bytes = resume_tuple
    jd_filename, jd_bytes = jd_tuple

    try:
        resume_parsed = parse_resume(resume_bytes)
        jd_parsed = parse_job_description(jd_bytes)

        result = match_parsed_resume_to_job(resume_parsed, jd_parsed)
        score = result.get("gpt_score", 0)
        explanation = result.get("gpt_explanation", "No explanation provided.")
        email = resume_parsed.get("Contact Information", {}).get("Email", "")

        return {
            "resume": resume_filename,
            "job": jd_filename,
            "score": score,
            "explanation": explanation,
            "email": email
        }
    except Exception as e:
        logger.error(f"❌ Failed to match {resume_filename} to {jd_filename}: {e}")
        return None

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

def perform_resume_jd_matching(batch_size=100):
    resumes = resume_connector.get_all_resumes()
    jds = list(jds_collection.find())
    logger.info("Started resume-JD matching process.")
    logger.info(f"Total resumes: {len(resumes)}, Total JDs: {len(jds)}")

    existing_hashes = set()
    for doc in matches_collection.find({}, {"combined_hash": 1}):
        existing_hashes.add(doc["combined_hash"])

    pending_matches = []

    for jd in jds:
        relevant_resumes = [r for r in resumes if str(r["jd_id"]) == str(jd["_id"])]
        for resume in relevant_resumes:
            match_and_queue_result(resume, jd, existing_hashes, pending_matches, batch_size)

    if pending_matches:
        matches_collection.insert_many(pending_matches)
        logger.info(f"Inserted remaining {len(pending_matches)} matches to DB.")


def match_resumes_for_specific_jd(jd_id, batch_size=100):
    jd = jds_collection.find_one({"_id": ObjectId(jd_id)})
    if not jd:
        logger.error(f"JD with ID {jd_id} not found.")
        return

    resumes = resume_connector.get_all_resumes()
    relevant_resumes = [r for r in resumes if str(r["jd_id"]) == str(jd["_id"])]

    logger.info(f"Matching {len(relevant_resumes)} resumes for JD: {jd.get('filename', jd_id)}")

    existing_hashes = set()
    for doc in matches_collection.find({}, {"combined_hash": 1}):
        existing_hashes.add(doc["combined_hash"])

    pending_matches = []

    for resume in relevant_resumes:
        match_and_queue_result(resume, jd, existing_hashes, pending_matches, batch_size)

    if pending_matches:
        matches_collection.insert_many(pending_matches)
        logger.info(f"Inserted remaining {len(pending_matches)} matches to DB.")


def match_and_queue_result(resume, jd, existing_hashes, pending_matches, batch_size):
    resume_hash = generate_resume_hash(resume)
    jd_hash = generate_jd_hash(jd)
    combined_hash = f"{resume_hash}:{jd_hash}"

    if combined_hash in existing_hashes:
        logger.info("Skipping duplicate match (from memory).")
        return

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
        return

    result = process_matching_single(resume_input, jd_input)
    if not result:
        logger.info(f"No match result for {resume.get('filename')} and {jd.get('filename')}.")
        return

    match_record = {
        "resume_id": resume_connector.get_id(resume),
        "jd_id": jd["_id"],
        "match_result": result,
        "timestamp": time.time(),
        "email_status": "Pending",
        "interview_status": "NOT_SORT_LISTED_YET",
        "interview_details": {"datetime": "NA"},
        "combined_hash": combined_hash
    }

    pending_matches.append(match_record)
    existing_hashes.add(combined_hash)

    logger.info(
        f"Queued match: {resume.get('filename')} ↔ {jd.get('filename')} "
        f"(Score: {result['score']})"
    )

    # Flush to DB if cap is reached
    if len(pending_matches) >= batch_size:
        matches_collection.insert_many(pending_matches)
        logger.info(f"Inserted {len(pending_matches)} matches to DB.")
        pending_matches.clear()
