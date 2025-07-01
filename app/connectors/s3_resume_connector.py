import os
import json
import boto3
from typing import List
from datetime import datetime
from dotenv import load_dotenv
from app.connectors.base import BaseResumeConnector

load_dotenv(override=True)

class S3ResumeConnector(BaseResumeConnector):
    def __init__(self, bucket_name=None):
        self.s3 = boto3.client(
            "s3",
            aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
            region_name=os.getenv("AWS_REGION")
        )
        self.bucket_name = bucket_name or os.getenv("S3_BUCKET_NAME", "my-first-bucket-09890")
        self.metadata_prefix = "metadata/"
        self.content_prefix = "files/"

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
                obj = self.s3.get_object(Bucket=self.bucket_name, Key=item["Key"])
                metadata = json.loads(obj["Body"].read().decode("utf-8"))
                resumes.append(metadata)
            return resumes
        except Exception as e:
            print(f"⚠️ Failed to fetch all resumes: {e}")
            return []

    def get_resume_file(self, file_id: str) -> bytes:
        try:
            key = self._get_content_key(file_id)
            response = self.s3.get_object(Bucket=self.bucket_name, Key=key)
            return response["Body"].read()
        except Exception as e:
            print(f"⚠️ Failed to fetch resume file: {e}")
            return None

    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        try:
            file_id = metadata.get("file_id") or f"{metadata.get('filename', 'resume')}_{datetime.utcnow().timestamp()}"
            metadata["file_id"] = file_id
            metadata["uploaded_at"] = metadata.get("uploaded_at") or datetime.utcnow().isoformat()

            # Store resume file
            self.s3.put_object(
                Bucket=self.bucket_name,
                Key=self._get_content_key(file_id),
                Body=file_content
            )

            # Store metadata
            self.s3.put_object(
                Bucket=self.bucket_name,
                Key=self._get_metadata_key(file_id),
                Body=json.dumps(metadata).encode("utf-8"),
                ContentType="application/json"
            )

            return file_id
        except Exception as e:
            print(f"⚠️ Failed to insert resume: {e}")
            return None

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        resumes = []
        for file_id in resume_ids:
            try:
                key = self._get_metadata_key(file_id)
                obj = self.s3.get_object(Bucket=self.bucket_name, Key=key)
                metadata = json.loads(obj["Body"].read().decode("utf-8"))
                resumes.append(metadata)
            except Exception as e:
                print(f"⚠️ Failed to fetch metadata for {file_id}: {e}")
        return resumes

    def get_resume_by_id(self, resume_id: str) -> dict:
        try:
            key = self._get_metadata_key(resume_id)
            obj = self.s3.get_object(Bucket=self.bucket_name, Key=key)
            return json.loads(obj["Body"].read().decode("utf-8"))
        except Exception as e:
            print(f"⚠️ Failed to fetch resume by id {resume_id}: {e}")
            return None

    @staticmethod
    def get_id(record: dict) -> str:
        return str(record["file_id"])
