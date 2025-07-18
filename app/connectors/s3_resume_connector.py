import os
import json
import boto3
import logging
from typing import List
from datetime import datetime
from dotenv import load_dotenv
from app.connectors.base import BaseResumeConnector

load_dotenv(override=True)

logger = logging.getLogger(__name__)

class S3ResumeConnector(BaseResumeConnector):
    def __init__(self):
        self.s3 = boto3.client(
            "s3",
            aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
            region_name=os.getenv("AWS_REGION")
        )
        self.bucket_name = os.getenv("S3_BUCKET_NAME", "my-first-bucket-09890")
        self.metadata_prefix = "metadata/"
        self.content_prefix = "files/"
        logger.info(f"S3ResumeConnector initialized for bucket: {self.bucket_name}")

    def _get_metadata_key(self, file_id: str) -> str:
        return f"{self.metadata_prefix}{file_id}.json"

    def _get_content_key(self, file_id: str) -> str:
        return f"{self.content_prefix}{file_id}"

    def get_all_resumes(self) -> List[dict]:
        try:
            response = self.s3.list_objects_v2(Bucket=self.bucket_name, Prefix=self.metadata_prefix)
            items = response.get("Contents", [])
            resumes = []
            for item in items:
                key = item["Key"]
                obj = self.s3.get_object(Bucket=self.bucket_name, Key=key)
                metadata = json.loads(obj["Body"].read().decode("utf-8"))
                resumes.append(metadata)
            return resumes
        except Exception as e:
            logger.warning(f"Failed to fetch all resumes: {e}")
            return []

    def get_resume_file(self, file_id: str) -> bytes:
        try:
            response = self.s3.get_object(Bucket=self.bucket_name, Key=self._get_content_key(file_id))
            return response["Body"].read()
        except Exception as e:
            logger.warning(f"Failed to fetch resume file {file_id}: {e}")
            return None

    def get_resume_file_content(self, resume_id: str) -> bytes:
        try:
            resume = self.get_resume_by_id(resume_id)
            if not resume or "file_id" not in resume:
                return None
            return self.get_resume_file(resume["file_id"])
        except Exception as e:
            logger.warning(f"Failed to fetch resume file content for {resume_id}: {e}")
            return None

    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        try:
            file_id = metadata.get("file_id") or f"{metadata.get('filename', 'resume')}_{datetime.utcnow().timestamp()}"
            metadata["file_id"] = file_id
            uploaded_at = metadata.get("uploaded_at", datetime.utcnow())
            if isinstance(uploaded_at, datetime):
                uploaded_at = uploaded_at.isoformat()
            metadata["uploaded_at"] = uploaded_at

            self.s3.put_object(Bucket=self.bucket_name, Key=self._get_content_key(file_id), Body=file_content)
            self.s3.put_object(Bucket=self.bucket_name, Key=self._get_metadata_key(file_id),
                               Body=json.dumps(metadata).encode("utf-8"), ContentType="application/json")
            return file_id
        except Exception as e:
            logger.warning(f"Failed to insert resume: {e}")
            return None

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        resumes = []
        for rid in resume_ids:
            resume = self.get_resume_by_id(rid)
            if resume:
                resumes.append(resume)
        return resumes

    def get_resume_by_id(self, resume_id: str) -> dict:
        try:
            obj = self.s3.get_object(Bucket=self.bucket_name, Key=self._get_metadata_key(resume_id))
            return json.loads(obj["Body"].read().decode("utf-8"))
        except Exception as e:
            logger.warning(f"Failed to fetch resume metadata {resume_id}: {e}")
            return None

    def update_resume_metadata(self, resume_id: str, update_fields: dict) -> bool:
        try:
            metadata = self.get_resume_by_id(resume_id)
            if not metadata:
                return False
            metadata.update(update_fields)
            self.s3.put_object(
                Bucket=self.bucket_name,
                Key=self._get_metadata_key(resume_id),
                Body=json.dumps(metadata).encode("utf-8"),
                ContentType="application/json"
            )
            return True
        except Exception as e:
            logger.warning(f"Failed to update metadata for {resume_id}: {e}")
            return False

    def update_resume_file(self, resume_id: str, new_file_content: bytes, filename: str = "resume.pdf") -> bool:
        try:
            self.s3.put_object(Bucket=self.bucket_name, Key=self._get_content_key(resume_id), Body=new_file_content)
            self.update_resume_metadata(resume_id, {"filename": filename})
            return True
        except Exception as e:
            logger.warning(f"Failed to update resume file {resume_id}: {e}")
            return False

    def delete_resume(self, resume_id: str) -> bool:
        try:
            self.s3.delete_object(Bucket=self.bucket_name, Key=self._get_metadata_key(resume_id))
            self.s3.delete_object(Bucket=self.bucket_name, Key=self._get_content_key(resume_id))
            return True
        except Exception as e:
            logger.warning(f"Failed to delete resume {resume_id}: {e}")
            return False

    def find_resumes_by_field(self, field_name: str, value: str) -> List[dict]:
        matches = []
        for resume in self.get_all_resumes():
            field_val = str(resume.get(field_name, "")).lower()
            if value.lower() in field_val:
                matches.append(resume)
        return matches

    def count_resumes(self) -> int:
        return len(self.get_all_resumes())

    @staticmethod
    def get_id(record: dict) -> str:
        return str(record["file_id"])
