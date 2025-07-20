import os
from dotenv import load_dotenv
from connectors.mongo_connector import MongoResumeConnector
from connectors.mysql_drive_connector import MySQLDriveResumeConnector
from connectors.postgres_drive_connector import PostgresDriveResumeConnector
from connectors.s3_resume_connector import S3ResumeConnector
from connectors.mysql_resume_connector import MySQLResumeConnector
from connectors.postgres_resume_connector import PostgresResumeConnector
from connectors.drive_resume_connector import GoogleDriveResumeConnector
load_dotenv(override=True)

def get_resume_connector():
    source = os.getenv("RESUME_SOURCE", "mongo").lower()

    if source == "mongo":
        return MongoResumeConnector()
    elif source == "s3":
        return S3ResumeConnector()
    elif source == "postgres":
        return PostgresResumeConnector()
    elif source == "mysql":
        return MySQLResumeConnector()
    elif source == "postgresdrive":
        return PostgresDriveResumeConnector()
    elif source == "mysqldrive":
        return MySQLDriveResumeConnector()
    elif source == "gdrive":
        return GoogleDriveResumeConnector(folder_id=os.getenv("GOOGLE_DRIVE_FOLDER_ID"))
    else:
        raise ValueError(f"Unsupported resume source: {source}")
