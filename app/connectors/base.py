from abc import ABC, abstractmethod
from typing import List, Optional


class BaseResumeConnector(ABC):
    @abstractmethod
    def get_all_resumes(self) -> List[dict]:
        """Fetch all resumes."""
        pass

    @abstractmethod
    def get_resume_file(self, file_id: str) -> Optional[bytes]:
        """Fetch the resume content by file_id from GridFS or other store."""
        pass

    @abstractmethod
    def insert_resume(self, metadata: dict, file_content: bytes) -> str:
        """Insert a resume document and associated file. Return inserted resume ID."""
        pass

    @abstractmethod
    def get_resumes_by_ids(self, resume_ids: List[str]) -> List[dict]:
        """Fetch multiple resumes by a list of IDs."""
        pass

    @abstractmethod
    def get_resume_by_id(self, resume_id: str) -> Optional[dict]:
        """Fetch a single resume by its ID."""
        pass

    @abstractmethod
    def get_resume_file_content(self, resume_id: str) -> Optional[bytes]:
        """Fetch the binary file content of a resume by its document ID."""
        pass

    @abstractmethod
    def update_resume_metadata(self, resume_id: str, update_fields: dict) -> bool:
        """Update the metadata fields of a resume."""
        pass

    @abstractmethod
    def delete_resume(self, resume_id: str) -> bool:
        """Delete a resume document and its associated file."""
        pass

    @abstractmethod
    def find_resumes_by_field(self, field_name: str, value: str) -> List[dict]:
        """Search resumes by a field name with partial text match."""
        pass

    @abstractmethod
    def count_resumes(self) -> int:
        """Return the total number of resumes."""
        pass

    @abstractmethod
    def update_resume_file(self, resume_id: str, new_file_content: bytes, filename: str = "resume.pdf") -> bool:
        """Replace the file associated with a resume."""
        pass

    @staticmethod
    @abstractmethod
    def get_id(record: dict) -> str:
        """Return string representation of the resume's ID from the document."""
        pass
