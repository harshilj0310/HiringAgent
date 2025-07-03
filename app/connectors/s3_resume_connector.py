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
            logger.info(f"Found {len(items)} metadata files in bucket.")
            for item in items:
                key = item["Key"]
                obj = self.s3.get_object(Bucket=self.bucket_name, Key=key)
                metadata = json.loads(obj["Body"].read().decode("utf-8"))
                resumes.append(metadata)
                logger.debug(f"Loaded metadata: {key}")
            return resumes
        except Exception as e:
            logger.warning(f"Failed to fetch all resumes: {e}")
            return []

    def get_resume_file(self, file_id: str) -> bytes:
        try:
            key = self._get_content_key(file_id)
            logger.info(f"Fetching resume file from S3: {key}")
            response = self.s3.get_object(Bucket=self.bucket_name, Key=key)
            return response["Body"].read()
        except Exception as e:
            logger.warning(f"Failed to fetch resume file {file_id}: {e}")
            return None

    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        try:
            file_id = metadata.get("file_id") or f"{metadata.get('filename', 'resume')}_{datetime.utcnow().timestamp()}"
            metadata["file_id"] = file_id
            uploaded_at = metadata.get("uploaded_at", datetime.utcnow())
            if isinstance(uploaded_at, datetime):
                uploaded_at = uploaded_at.isoformat()
            metadata["uploaded_at"] = uploaded_at

            content_key = self._get_content_key(file_id)
            metadata_key = self._get_metadata_key(file_id)

            logger.info(f"Inserting resume: {file_id}")
            self.s3.put_object(
                Bucket=self.bucket_name,
                Key=content_key,
                Body=file_content
            )
            logger.debug(f"Uploaded resume file to {content_key}")

            self.s3.put_object(
                Bucket=self.bucket_name,
                Key=metadata_key,
                Body=json.dumps(metadata).encode("utf-8"),
                ContentType="application/json"
            )
            logger.debug(f"Uploaded metadata to {metadata_key}")

            return file_id
        except Exception as e:
            logger.warning(f"Failed to insert resume {metadata.get('filename')}: {e}")
            return None

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        resumes = []
        for file_id in resume_ids:
            try:
                key = self._get_metadata_key(file_id)
                obj = self.s3.get_object(Bucket=self.bucket_name, Key=key)
                metadata = json.loads(obj["Body"].read().decode("utf-8"))
                resumes.append(metadata)
                logger.debug(f"Fetched metadata for {file_id}")
            except Exception as e:
                logger.warning(f"Failed to fetch metadata for {file_id}: {e}")
        logger.info(f"Fetched {len(resumes)} out of {len(resume_ids)} requested resumes.")
        return resumes

    def get_resume_by_id(self, resume_id: str) -> dict:
        try:
            key = self._get_metadata_key(resume_id)
            obj = self.s3.get_object(Bucket=self.bucket_name, Key=key)
            logger.debug(f"Fetched metadata for resume ID: {resume_id}")
            return json.loads(obj["Body"].read().decode("utf-8"))
        except Exception as e:
            logger.warning(f"Failed to fetch resume by ID {resume_id}: {e}")
            return None

    @staticmethod
    def get_id(record: dict) -> str:
        return str(record["file_id"])
