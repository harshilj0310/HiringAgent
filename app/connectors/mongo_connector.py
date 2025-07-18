import os
import gridfs
import logging
from typing import List
from dotenv import load_dotenv
from bson import ObjectId
from datetime import datetime
from pymongo import MongoClient
from app.connectors.base import BaseResumeConnector

load_dotenv(override=True)
logger = logging.getLogger(__name__)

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

    def update_resume_metadata(self, resume_id: str, update_fields: dict) -> bool:
        try:
            result = self.resumes.update_one(
                {"_id": ObjectId(resume_id)},
                {"$set": update_fields}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"⚠️ Failed to update resume: {e}")
            return False
        
    def delete_resume(self, resume_id: str) -> bool:
        try:
            resume = self.get_resume_by_id(resume_id)
            if not resume:
                return False
            if "file_id" in resume:
                self.fs.delete(resume["file_id"])
            self.resumes.delete_one({"_id": ObjectId(resume_id)})
            return True
        except Exception as e:
            print(f"⚠️ Failed to delete resume: {e}")
            return False

    def find_resumes_by_field(self, field_name: str, value: str) -> List[dict]:
        try:
            return list(self.resumes.find({field_name: {"$regex": value, "$options": "i"}}))
        except Exception as e:
            print(f"⚠️ Search failed: {e}")
            return []

    def count_resumes(self) -> int:
        return self.resumes.count_documents({})

    def update_resume_file(self, resume_id: str, new_file_content: bytes, filename: str = "resume.pdf") -> bool:
        try:
            resume = self.get_resume_by_id(resume_id)
            if not resume:
                return False
            old_file_id = resume.get("file_id")
            new_file_id = self.fs.put(new_file_content, filename=filename)
            self.resumes.update_one(
                {"_id": ObjectId(resume_id)},
                {"$set": {"file_id": new_file_id}}
            )
            if old_file_id:
                self.fs.delete(old_file_id)
            return True
        except Exception as e:
            print(f"⚠️ Failed to update file: {e}")
            return False

    @staticmethod    
    def get_id(record: dict):
        return str(record["_id"])