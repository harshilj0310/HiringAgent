import io
import json
import logging
from datetime import datetime
from typing import List, Optional

from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload, MediaIoBaseUpload
from googleapiclient.errors import HttpError

from app.connectors.base import BaseResumeConnector
from app.connectors.drive_auth import get_drive_service

logger = logging.getLogger(__name__)

class GoogleDriveResumeConnector(BaseResumeConnector):
    def __init__(self, folder_id: str):
        self.folder_id = folder_id
        self.service = get_drive_service()

    def _extract_metadata(self, file_obj) -> dict:
        try:
            description = file_obj.get("description", "{}")
            metadata = json.loads(description)
        except json.JSONDecodeError:
            metadata = {}

        return {
            "file_id": file_obj["id"],
            "filename": file_obj["name"],
            "uploaded_at": file_obj.get("modifiedTime", datetime.utcnow().isoformat()),
            **metadata
        }

    def get_all_resumes(self) -> List[dict]:
        query = f"'{self.folder_id}' in parents and mimeType != 'application/vnd.google-apps.folder'"
        try:
            results = self.service.files().list(q=query, fields="files(id, name, mimeType, modifiedTime, description)").execute()
            files = results.get('files', [])
            return [self._extract_metadata(f) for f in files]
        except Exception as e:
            logger.error(f"⚠️ Failed to fetch resumes: {e}")
            return []

    def get_resume_by_id(self, resume_id: str) -> Optional[dict]:
        try:
            file = self.service.files().get(fileId=resume_id, fields="id, name, mimeType, modifiedTime, description").execute()
            return self._extract_metadata(file)
        except Exception as e:
            logger.error(f"⚠️ Failed to fetch resume metadata by id: {e}")
            return None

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
            logger.error(f"⚠️ Failed to fetch file content: {e}")
            return None

    def get_resume_file_content(self, resume_id: str) -> Optional[bytes]:
        try:
            resume = self.get_resume_by_id(resume_id)
            if not resume or "file_id" not in resume:
                return None
            return self.get_resume_file(resume["file_id"])
        except Exception as e:
            logger.error(f"⚠️ Failed to fetch resume file content for {resume_id}: {e}")
            return None

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        results = []
        for resume_id in resume_ids:
            resume = self.get_resume_by_id(resume_id)
            if resume:
                results.append(resume)
        return results

    def insert_resume(self, metadata: dict, file_content: bytes) -> Optional[str]:
        try:
            metadata["uploaded_at"] = metadata.get("uploaded_at", datetime.utcnow().isoformat())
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
            return uploaded_file.get("id")
        except Exception as e:
            logger.error(f"⚠️ Failed to upload resume to Drive: {e}")
            return None

    def update_resume_metadata(self, resume_id: str, update_fields: dict) -> bool:
        try:
            existing = self.get_resume_by_id(resume_id)
            if not existing:
                return False
            updated_metadata = existing.copy()
            updated_metadata.update(update_fields)
            file_metadata = {
                'description': json.dumps(updated_metadata)
            }
            self.service.files().update(fileId=resume_id, body=file_metadata).execute()
            return True
        except Exception as e:
            logger.error(f"⚠️ Failed to update metadata: {e}")
            return False

    def delete_resume(self, resume_id: str) -> bool:
        try:
            self.service.files().delete(fileId=resume_id).execute()
            return True
        except Exception as e:
            logger.error(f"⚠️ Failed to delete resume {resume_id}: {e}")
            return False

    def find_resumes_by_field(self, field_name: str, value: str) -> List[dict]:
        results = []
        all_resumes = self.get_all_resumes()
        for resume in all_resumes:
            try:
                if field_name in resume and value.lower() in str(resume[field_name]).lower():
                    results.append(resume)
            except Exception as e:
                logger.warning(f"⚠️ Error during field search: {e}")
        return results

    def count_resumes(self) -> int:
        return len(self.get_all_resumes())

    def update_resume_file(self, resume_id: str, new_file_content: bytes, filename: str = "resume.pdf") -> bool:
        try:
            existing = self.get_resume_by_id(resume_id)
            if not existing:
                return False
            file_metadata = {
                'name': filename,
                'description': json.dumps(existing)
            }
            media = MediaIoBaseUpload(io.BytesIO(new_file_content), mimetype='application/pdf')
            self.service.files().update(
                fileId=resume_id,
                body=file_metadata,
                media_body=media
            ).execute()
            return True
        except Exception as e:
            logger.error(f"⚠️ Failed to update resume file for {resume_id}: {e}")
            return False

    @staticmethod
    def get_id(record: dict) -> str:
        return str(record.get("file_id"))
