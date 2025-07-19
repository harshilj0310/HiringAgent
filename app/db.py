# app/db.py
from pymongo import MongoClient
import os
import gridfs

MONGO_URI = os.getenv("MONGO_URI", "mongodb://admin:admin123@localhost:27017/?authSource=admin")
client = MongoClient(MONGO_URI)
db = client["resume_jd_db"]

# Collections
resumes_collection = db["resumes"]
jds_collection = db["jds"]
matches_collection = db["matches"]
recruiter_settings_collection = db["recruiter_settings"]

# GridFS instance
fs = gridfs.GridFS(db)