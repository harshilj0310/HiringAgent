from bson import ObjectId
from datetime import datetime
from pymongo import MongoClient
from typing import List
import gridfs
import os
from dotenv import load_dotenv

load_dotenv(override=True)
from app.connectors.base import BaseResumeConnector

class MongoResumeConnector(BaseResumeConnector):
    def __init__(self):
        self.mongo_uri = os.getenv("MONGO_URI", "mongodb://admin:admin123@localhost:27017/")
        self.client = MongoClient(self.mongo_uri)
        self.db = self.client["Resumes_DB"]
        self.fs = gridfs.GridFS(self.db)
        self.resumes = self.db["resumes"]

    def get_all_resumes(self):
        return list(self.resumes.find())

    def get_resume_file(self, file_id: str) -> bytes:
        try:
            if isinstance(file_id, str):
                file_id = ObjectId(file_id)
            return self.fs.get(file_id).read()
        except Exception as e:
            print(f"⚠️ Failed to fetch file: {e}")
            return None

    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        file_id = self.fs.put(file_content, filename=metadata.get("filename", "resume.pdf"))
        metadata["file_id"] = file_id
        metadata["uploaded_at"] = metadata.get("uploaded_at") or datetime.utcnow()
        result = self.resumes.insert_one(metadata)
        return str(result.inserted_id)

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        try:
            object_ids = [ObjectId(rid) for rid in resume_ids]
            resumes_cursor = self.resumes.find({"_id": {"$in": object_ids}})
            return list(resumes_cursor)
        except Exception as e:
            print(f"⚠️ Failed to fetch resumes by ids: {e}")
            return []
        
    def get_resume_by_id(self, resume_id: str) -> dict:
        try:
            object_id = ObjectId(resume_id)
            resume = self.resumes.find_one({"_id": object_id})
            return resume
        except Exception as e:
            print(f"⚠️ Failed to fetch resume by id: {e}")
            return None

    def get_resume_file_content(self, resume_id: str) -> bytes:
        try:
            object_id = ObjectId(resume_id)
            resume = self.resumes.find_one({"_id": object_id})
            
            if not resume or "file_id" not in resume:
                return None
            
            file_id = resume["file_id"]
            if isinstance(file_id, str):
                file_id = ObjectId(file_id)
            
            return self.fs.get(file_id).read()
        except Exception as e:
            print(f"⚠️ Failed to fetch resume file content: {e}")
            return None

    @staticmethod    
    def get_id(record: dict):
        return str(record["_id"])