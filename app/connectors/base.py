from abc import ABC, abstractmethod
from typing import List

class BaseResumeConnector(ABC):
    @abstractmethod
    def get_all_resumes(self):
        """Fetch all resumes."""
        pass

    @abstractmethod
    def get_resume_file(self, file_id: str) -> bytes:
        """Fetch the resume content by file_id."""
        pass

    @abstractmethod
    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        """Insert a resume and return the inserted resume ID as string."""
        pass

    @abstractmethod
    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        """Fetch resumes by a list of resume_ids."""
        pass

    @abstractmethod
    def get_resume_by_id(self, resume_id: str) -> dict:
        """Fetch resumes by resume_id."""
        pass

    @abstractmethod
    def get_resume_file_content(self, resume_id: str) -> bytes:
        """Fetch the resume file content by resume_id."""
        pass

    @staticmethod 
    @abstractmethod   
    def get_id(record: dict):
        """input : an resume documnet
        output : returns the id of resume, like str(record["id"])"""
        pass