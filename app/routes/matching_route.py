from fastapi import APIRouter, HTTPException
from app.matcher import perform_resume_jd_matching, match_resumes_for_specific_jd

matching_router = APIRouter()

@matching_router.post("/trigger-matching")
def trigger_resume_jd_matching():
    try:
        perform_resume_jd_matching()
        return {"status": "success", "message": "Matching completed successfully."}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@matching_router.post("/trigger-matching/{jd_id}")
def trigger_matching_for_specific_jd(jd_id: str):
    try:
        match_resumes_for_specific_jd(jd_id)
        return {"status": "success", "message": f"Matching completed for JD ID: {jd_id}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
