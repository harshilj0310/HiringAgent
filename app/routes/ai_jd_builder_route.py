from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from tools.ai_jd_builder import generate_jd_from_prompt

ai_jd_builder_router = APIRouter(prefix="/api")

@ai_jd_builder_router.post("/aijdbuild")
async def ai_jd_build(request: Request):
    try:
        data = await request.json()
        prompt = data.get("prompt", "").strip()
        if not prompt:
            return JSONResponse(status_code=400, content={"error": "Prompt is required."})
        jd_text = generate_jd_from_prompt(prompt)
        return JSONResponse(content={"jd": jd_text})
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Failed to generate JD: {str(e)}"}) 