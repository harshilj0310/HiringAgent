import io
from datetime import datetime
from typing import List
import googleapiclient
from app.connectors.base import BaseResumeConnector
from app.connectors.drive_auth import get_drive_service
from googleapiclient.http import MediaIoBaseDownload
class GoogleDriveResumeConnector(BaseResumeConnector):
    def __init__(self, folder_id: str):
        self.folder_id = folder_id
        self.service = get_drive_service()

    def get_all_resumes(self) -> List[dict]:
        query = f"'{self.folder_id}' in parents and mimeType != 'application/vnd.google-apps.folder'"
        results = self.service.files().list(q=query, fields="files(id, name, mimeType, modifiedTime)").execute()
        files = results.get('files', [])

        resumes = []
        for file in files:
            file_id = file['id']
            name = file['name']
            uploaded_at = file.get('modifiedTime', datetime.utcnow().isoformat())

            resumes.append({
                "file_id": file_id,
                "filename": name,
                "uploaded_at": uploaded_at
            })

        return resumes

    def get_resume_by_id(self, file_id: str) -> dict:
        try:
            file = self.service.files().get(fileId=file_id, fields="id, name, mimeType, modifiedTime").execute()
            return {
                "file_id": file["id"],
                "filename": file["name"],
                "uploaded_at": file.get("modifiedTime", datetime.utcnow().isoformat())
            }
        except Exception as e:
            print(f"⚠️ Failed to fetch resume metadata by id: {e}")
            return None

    def get_resume_file(self, file_id: str) -> bytes:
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
            print(f"⚠️ Failed to fetch file content: {e}")
            return None

    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        results = []
        for file_id in resume_ids:
            resume = self.get_resume_by_id(file_id)
            if resume:
                results.append(resume)
        return results

    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        try:
            file_metadata = {
                'name': metadata.get("filename", "resume.pdf"),
                'parents': [self.folder_id]
            }
            media = googleapiclient.http.MediaIoBaseUpload(io.BytesIO(file_content), mimetype='application/pdf')
            uploaded_file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields='id'
            ).execute()

            return uploaded_file.get("id")
        except Exception as e:
            print(f"⚠️ Failed to upload resume to Drive: {e}")
            return None

    @staticmethod
    def get_id(record: dict) -> str:
        return record.get("file_id")
