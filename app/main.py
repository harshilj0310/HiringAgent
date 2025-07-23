from fastapi import FastAPI
from dotenv import load_dotenv

from routes.upload_resume import resume_router
from routes.upload_jd import jd_router
from routes.jd_api import jd_api_router
from routes.email_route import email_router
from routes.schedule_interviews import interview_router
from routes.matching_route import matching_router
from routes.recruiter_route import recruiter_router
from routes.job_aspirant_matching_route import job_aspirant_router
from routes.frontend_route import frontend_router
from routes.ai_jd_builder_route import ai_jd_builder_router
from logs.logging_config import setup_logging
from fastapi.middleware.cors import CORSMiddleware

def create_app():
    app = FastAPI()
    setup_logging()
    load_dotenv(override=True)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost", "http://localhost:80","https://hiringagent.vercel.app"],  # add your frontend origin here
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Include routers
    app.include_router(resume_router)
    app.include_router(jd_router)
    app.include_router(jd_api_router)
    app.include_router(email_router)
    app.include_router(interview_router)
    app.include_router(matching_router)
    app.include_router(recruiter_router)
    app.include_router(job_aspirant_router)
    app.include_router(frontend_router)
    app.include_router(ai_jd_builder_router)
    return app

app = create_app()
