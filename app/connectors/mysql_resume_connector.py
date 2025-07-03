import os
import boto3
import pymysql
from typing import List
from datetime import datetime
from dotenv import load_dotenv
from app.connectors.base import BaseResumeConnector
load_dotenv(override=True)
class MySQLResumeConnector(BaseResumeConnector):
    def __init__(self):
        self.conn = pymysql.connect(
            host=os.getenv("MYSQL_HOST", "localhost"),
            user=os.getenv("MYSQL_USER", "root"),
            password=os.getenv("MYSQL_PASSWORD", ""),
            database=os.getenv("MYSQL_DB", "resumes_db"),
            port=int(os.getenv("MYSQL_PORT", 3306)),
            cursorclass=pymysql.cursors.DictCursor,
            autocommit=True
        )
        self.cursor = self.conn.cursor()

        self.s3 = boto3.client(
            "s3",
            aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
            region_name=os.getenv("AWS_REGION")
        )
        self.bucket_name = os.getenv("S3_BUCKET_NAME", "my-first-bucket-09890")

    def get_all_resumes(self) -> List[dict]:
        self.cursor.execute("SELECT * FROM resumes")
        return self.cursor.fetchall()

    def get_resume_file(self, file_id: str) -> bytes:
        try:
            response = self.s3.get_object(Bucket=self.bucket_name, Key=file_id)
            return response["Body"].read()
        except Exception as e:
            print(f"⚠️ Failed to fetch file from S3: {e}")
            return None

    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        try:
            file_id = metadata.get("file_id") or f"{metadata.get('filename', 'resume')}_{datetime.utcnow().timestamp()}"
            self.s3.put_object(Bucket=self.bucket_name, Key=file_id, Body=file_content)

            metadata["uploaded_at"] = metadata.get("uploaded_at") or datetime.utcnow()

            insert_query = """
                INSERT INTO resumes (filename, email, mobile, experience, graduation, college, file_id, uploaded_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """
            self.cursor.execute(insert_query, (
                metadata.get("filename"),
                metadata.get("email"),
                metadata.get("mobile"),
                metadata.get("experience"),
                metadata.get("graduation"),
                metadata.get("college"),
                file_id,
                metadata["uploaded_at"]
            ))

            # Fetch last inserted ID
            self.cursor.execute("SELECT LAST_INSERT_ID() AS id")
            return str(self.cursor.fetchone()["id"])
        except Exception as e:
            print(f"⚠️ Failed to insert resume: {e}")
            return None

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        try:
            placeholders = ','.join(['%s'] * len(resume_ids))
            query = f"SELECT * FROM resumes WHERE id IN ({placeholders})"
            self.cursor.execute(query, tuple(resume_ids))
            return self.cursor.fetchall()
        except Exception as e:
            print(f"⚠️ Failed to fetch resumes by ids: {e}")
            return []

    def get_resume_by_id(self, resume_id: str) -> dict:
        try:
            self.cursor.execute("SELECT * FROM resumes WHERE id = %s", (resume_id,))
            return self.cursor.fetchone()
        except Exception as e:
            print(f"⚠️ Failed to fetch resume by id: {e}")
            return None

    @staticmethod    
    def get_id(record: dict):
        return str(record["id"])