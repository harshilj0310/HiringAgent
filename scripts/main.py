import streamlit as st
import os
import sys
import tempfile
import json

# Add root path to import tools
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from tools.parse_resume import parse_resume
from tools.JD_parser import parse_job_description
from tools.jd_json_jobmatching import match_parsed_resume_to_job
from tools.send_email import send_email

THRESHOLD = 70

st.title("HiringAnt Resume Matcher")

st.sidebar.header("Upload Files")

resume_files = st.sidebar.file_uploader("Upload Resume PDFs", type=["pdf"], accept_multiple_files=True)
jd_files = st.sidebar.file_uploader("Upload Job Descriptions (.txt or .json)", type=["txt", "json"], accept_multiple_files=True)

if resume_files and jd_files:
    st.success("Files uploaded. Matching resumes to JDs...")

    matches = []

    with tempfile.TemporaryDirectory() as tempdir:
        # Save and parse resumes
        resumes = []
        for file in resume_files:
            resume_path = os.path.join(tempdir, file.name)
            with open(resume_path, "wb") as f:
                f.write(file.read())
            parsed_resume = parse_resume(resume_path)
            resumes.append({"filename": file.name, "data": parsed_resume})

        # Save and parse JDs
        jds = []
        for file in jd_files:
            jd_path = os.path.join(tempdir, file.name)
            with open(jd_path, "wb") as f:
                f.write(file.read())
            with open(jd_path, "r", encoding="utf-8") as f:
                jd_raw = f.read()
            parsed_jd = parse_job_description(jd_raw)
            jds.append({"filename": file.name, "data": parsed_jd})

        # Matching
        for resume in resumes:
            for jd in jds:
                result = match_parsed_resume_to_job(resume["data"], jd["data"])
                score = result.get("gpt_score", "N/A")
                explanation = result.get("gpt_explanation", "No explanation provided.")
                email = resume["data"].get("Contact Information", {}).get("email", "")

                matches.append({
                    "resume": resume["filename"],
                    "job": jd["filename"],
                    "score": score,
                    "explanation": explanation,
                    "email": email
                })

    # Display results
    for match in matches:
        st.subheader(f"Resume: {match['resume']} → JD: {match['job']}")
        st.write(f"**Score**: {match['score']}")
        st.write(f"**Explanation**: {match['explanation']}")

        if match["email"] and isinstance(match["score"], (int, float)):
            if match["score"] >= THRESHOLD:
                if st.button(f"Send Shortlist Email to {match['email']}", key=f"shortlist-{match['email']}-{match['job']}"):
                    send_email(match["email"], f"Shortlisted for {match['job']}", match["explanation"])
                    st.success("Shortlist email sent!")
            else:
                if st.button(f"Send Rejection Email to {match['email']}", key=f"reject-{match['email']}-{match['job']}"):
                    send_email(match["email"], f"Update on {match['job']}", "Thank you for applying. You were not shortlisted.")
                    st.success("Rejection email sent!")
