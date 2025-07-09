# 📦 Database Connectors

This project manages **resume data** using multiple backends:

- MySQL
- PostgreSQL
- MongoDB
- AWS S3
- Google Drive (with SQL metadata)

All connectors implement the `BaseResumeConnector` interface. The active connector is selected using the `RESUME_SOURCE` environment variable.

---

## 🔌 Supported Connectors

| Connector             | Metadata Location        | File Location               |
|-----------------------|--------------------------|-----------------------------|
| **MySQL**             | MySQL                    | S3                          |
| **PostgreSQL**        | PostgreSQL               | S3                          |
| **MongoDB**           | MongoDB                  | MongoDB or S3               |
| **S3**                | S3 (`resumes/metadata/`) | S3 (`resumes/files/`)       |
| **MySQL+Drive**       | MySQL                    | Google Drive                |
| **PostgreSQL+Drive**  | PostgreSQL               | Google Drive                |

---

## 🛠️ Available Methods

### `get_id(record: dict) -> str`

**Returns** the resume ID based on the backend.

```python
resume = {"id": 1, "filename": "resume.pdf"}
resume_id = MySQLResumeConnector.get_id(resume)
```

---

### `get_all_resumes() -> List[dict]`

**Retrieves** all resume metadata.

```python
resumes = connector.get_all_resumes()
```

---

### `get_resume_file(file_id: str) -> bytes`

**Fetches** resume file content by ID.

```python
file_content = connector.get_resume_file("resume_123")
```

---

### `insert_resume(metadata: dict, file_content: bytes) -> str`

**Stores** resume metadata and file.

```python
metadata = {"filename": "resume.pdf", "email": "test@example.com"}
file_content = b"Sample resume content"
resume_id = connector.insert_resume(metadata, file_content)
```

---

### `get_resumes_by_ids(resume_ids: List[str]) -> List[dict]`

**Fetches** multiple resumes using IDs.

```python
resumes = connector.get_resumes_by_ids(["1", "2"])
```

---

### `get_resume_by_id(resume_id: str) -> dict`

**Retrieves** single resume metadata.

```python
resume = connector.get_resume_by_id("1")
```

---

### `update_resume_metadata(resume_id: str, update_fields: dict) -> bool`

**Updates** specific metadata fields of a resume.

```python
success = connector.update_resume_metadata("1", {"college": "IIT Delhi"})
```

---

### `delete_resume(resume_id: str) -> bool`

**Deletes** the resume metadata and file.

```python
deleted = connector.delete_resume("1")
```

---

### `find_resumes_by_field(field_name: str, value: str) -> List[dict]`

**Searches** resumes by field name (partial match).

```python
results = connector.find_resumes_by_field("college", "IIT")
```

---

### `count_resumes() -> int`

**Returns** the total number of resumes.

```python
total = connector.count_resumes()
```

---

### `update_resume_file(resume_id: str, new_file_content: bytes, filename: str = "resume.pdf") -> bool`

**Replaces** the existing resume file.

```python
updated = connector.update_resume_file("1", b"new-content", filename="updated_resume.pdf")
```

---

## 🗃️ Database Schemas

### 🐬 MySQL

```sql
CREATE TABLE resumes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255),
    email VARCHAR(255),
    mobile VARCHAR(50),
    experience TEXT,
    graduation VARCHAR(100),
    college VARCHAR(255),
    file_id VARCHAR(255),
    uploaded_at TIMESTAMP
);
```

### 🐘 PostgreSQL

```sql
CREATE TABLE resumes (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(255),
    email VARCHAR(255),
    mobile VARCHAR(50),
    experience TEXT,
    graduation VARCHAR(100),
    college VARCHAR(255),
    file_id VARCHAR(255),
    uploaded_at TIMESTAMP
);
```

### 🍃 MongoDB

- No strict schema  
- Stores metadata as JSON-like documents  
- Common fields: `_id`, `file_id`, `filename`, `email`, etc.

### 🪣 AWS S3

- Metadata: `resumes/metadata/<file_id>.json`  
- Files: `resumes/files/<file_id>`

### 📂 Google Drive

- Files stored in a specific folder  
- File IDs used as reference in SQL/Mongo metadata  
- Requires `credentials.json` for authentication  
- Shared folder ID must be provided

---

## ⚙️ Setup

### ✅ Prerequisites

- Python 3.9+
- MySQL/PostgreSQL/MongoDB server
- AWS S3 bucket
- Google Drive API credentials
- Optional:
  - phpMyAdmin: [http://localhost:8083](http://localhost:8083)
  - pgAdmin: [http://localhost:8082](http://localhost:8082)

---

### 🔐 Environment Variables

Create a `.env` file in your root:

```env
RESUME_SOURCE=mongo  # or mysql | postgres | s3 | mysql_drive | postgres_drive

AWS_ACCESS_KEY_ID=<your_aws_access_key_id>
AWS_SECRET_ACCESS_KEY=<your_aws_secret_access_key>
AWS_REGION=eu-north-1
S3_BUCKET_NAME=my-first-bucket-09890
S3_PREFIX=resumes/

MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=admin
MYSQL_PASSWORD=pass123
MYSQL_DB=resume_jd_db

POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=pass123
POSTGRES_DB=resume_jd_db

MONGO_URI=mongodb://localhost:27017/resume_jd_db

GOOGLE_DRIVE_FOLDER_ID=<your_folder_id>
GOOGLE_DRIVE_CREDENTIALS_PATH=credentials.json
```

---

### 🪣 Create S3 Bucket

```bash
aws s3 mb s3://my-first-bucket-09890 --region eu-north-1
```

---

### 🧱 Create Database Schemas

#### MySQL (via phpMyAdmin)

- Visit: [http://localhost:8083](http://localhost:8083)  
- Login: `admin / pass123`  
- DB: `resume_jd_db`  
- Run schema script

#### PostgreSQL (via pgAdmin)

- Visit: [http://localhost:8082](http://localhost:8082)  
- Login: `admin@admin.com / admin123`  
- Connect to `localhost:5432`  
- Run schema script

#### MongoDB / S3 / Google Drive

- No manual schema setup needed for files  
- For Drive, ensure the folder exists and credentials are valid

---

## ▶️ Example Usage

```python
from app.connectors.factory import ResumeConnectorFactory

connector = ResumeConnectorFactory.get_connector()

metadata = {
    "filename": "resume.pdf",
    "email": "test@example.com",
    "mobile": "1234567890",
    "experience": "5 years",
    "graduation": "B.Sc.",
    "college": "XYZ University"
}
file_content = b"Sample resume content"

resume_id = connector.insert_resume(metadata, file_content)
print(f"Inserted resume with ID: {resume_id}")

resumes = connector.get_all_resumes()
print(f"All resumes: {resumes}")

resume = connector.get_resume_by_id(resume_id)
print(f"Resume metadata: {resume}")
```

---

## 📝 Notes

- `RESUME_SOURCE` options: `mongo`, `mysql`, `postgres`, `s3`, `mysql_drive`, `postgres_drive`
- SQL backends require schema setup
- AWS credentials should have:
  - `s3:ListBucket`
  - `s3:GetObject`
  - `s3:PutObject`
- Google Drive requires OAuth setup and folder permissions
- Connectors fail gracefully and return `None` or empty lists
- For issues, please open a GitHub issue or contact maintainers
