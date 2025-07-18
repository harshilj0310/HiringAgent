import os
import logging
import pymysql
import io
import json
from typing import List, Optional
from datetime import datetime
from googleapiclient.http import MediaIoBaseUpload, MediaIoBaseDownload
from app.connectors.base import BaseResumeConnector
from app.connectors.drive_auth import get_drive_service

logger = logging.getLogger(__name__)

class MySQLDriveResumeConnector(BaseResumeConnector):
    def __init__(self, folder_id: str):
        self.folder_id = folder_id
        self.service = get_drive_service()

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

    def get_all_resumes(self) -> List[dict]:
        self.cursor.execute("SELECT * FROM resumes")
        return self.cursor.fetchall()

    def get_resume_file(self, file_id: str) -> Optional[bytes]:
        try:
            request = self.service.files().get_media(fileId=file_id)
            fh = io.BytesIO()
            downloader = MediaIoBaseDownload(fh, request)
            done = False
            while not done:
                status, done = downloader.next_chunk()
            fh.seek(0)
            return fh.read()
        except Exception as e:
            logger.error(f"⚠️ Failed to fetch file from Drive: {e}")
            return None

    def insert_resume(self, metadata: dict, file_content: bytes) -> Optional[str]:
        try:
            metadata["uploaded_at"] = metadata.get("uploaded_at") or datetime.utcnow()
            file_metadata = {
                'name': metadata.get("filename", "resume.pdf"),
                'parents': [self.folder_id],
                'description': json.dumps(metadata)
            }
            media = MediaIoBaseUpload(io.BytesIO(file_content), mimetype='application/pdf')
            uploaded_file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields='id'
            ).execute()
            file_id = uploaded_file.get("id")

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

            self.cursor.execute("SELECT LAST_INSERT_ID() AS id")
            return str(self.cursor.fetchone()["id"])
        except Exception as e:
            logger.error(f"⚠️ Failed to insert resume: {e}")
            return None

    def get_resume_by_id(self, resume_id: str) -> Optional[dict]:
        try:
            self.cursor.execute("SELECT * FROM resumes WHERE id = %s", (resume_id,))
            return self.cursor.fetchone()
        except Exception as e:
            logger.error(f"⚠️ Failed to fetch resume by id: {e}")
            return None

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        try:
            placeholders = ','.join(['%s'] * len(resume_ids))
            query = f"SELECT * FROM resumes WHERE id IN ({placeholders})"
            self.cursor.execute(query, tuple(resume_ids))
            return self.cursor.fetchall()
        except Exception as e:
            logger.error(f"⚠️ Failed to fetch resumes by ids: {e}")
            return []

    def get_resume_file_content(self, resume_id: str) -> Optional[bytes]:
        try:
            resume = self.get_resume_by_id(resume_id)
            if not resume or not resume.get("file_id"):
                return None
            return self.get_resume_file(resume["file_id"])
        except Exception as e:
            logger.error(f"⚠️ Failed to fetch resume file content: {e}")
            return None

    def update_resume_metadata(self, resume_id: str, update_fields: dict) -> bool:
        try:
            if not update_fields:
                return False
            set_clause = ", ".join([f"{k} = %s" for k in update_fields])
            values = list(update_fields.values()) + [resume_id]
            query = f"UPDATE resumes SET {set_clause} WHERE id = %s"
            self.cursor.execute(query, tuple(values))
            return self.cursor.rowcount > 0
        except Exception as e:
            logger.error(f"⚠️ Failed to update metadata: {e}")
            return False

    def delete_resume(self, resume_id: str) -> bool:
        try:
            resume = self.get_resume_by_id(resume_id)
            if not resume:
                return False
            if resume.get("file_id"):
                self.service.files().delete(fileId=resume["file_id"]).execute()
            self.cursor.execute("DELETE FROM resumes WHERE id = %s", (resume_id,))
            return self.cursor.rowcount > 0
        except Exception as e:
            logger.error(f"⚠️ Failed to delete resume: {e}")
            return False

    def find_resumes_by_field(self, field_name: str, value: str) -> List[dict]:
        try:
            query = f"SELECT * FROM resumes WHERE {field_name} LIKE %s"
            self.cursor.execute(query, (f"%{value}%",))
            return self.cursor.fetchall()
        except Exception as e:
            logger.error(f"⚠️ Failed to search resumes: {e}")
            return []

    def count_resumes(self) -> int:
        try:
            self.cursor.execute("SELECT COUNT(*) AS total FROM resumes")
            return self.cursor.fetchone()["total"]
        except Exception as e:
            logger.error(f"⚠️ Failed to count resumes: {e}")
            return 0

    def update_resume_file(self, resume_id: str, new_file_content: bytes, filename: str = "resume.pdf") -> bool:
        try:
            resume = self.get_resume_by_id(resume_id)
            if not resume:
                return False

            # Upload new file to Drive
            new_metadata = {
                'name': filename,
                'parents': [self.folder_id],
                'description': "Updated resume"
            }
            media = MediaIoBaseUpload(io.BytesIO(new_file_content), mimetype='application/pdf')
            new_file = self.service.files().create(body=new_metadata, media_body=media, fields='id').execute()
            new_file_id = new_file.get("id")

            # Delete old file
            if resume.get("file_id"):
                self.service.files().delete(fileId=resume["file_id"]).execute()

            # Update metadata
            self.cursor.execute("UPDATE resumes SET file_id = %s WHERE id = %s", (new_file_id, resume_id))
            return True
        except Exception as e:
            logger.error(f"⚠️ Failed to update file: {e}")
            return False

    @staticmethod
    def get_id(record: dict) -> str:
        return str(record["id"])
