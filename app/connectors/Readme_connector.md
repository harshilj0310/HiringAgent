# 📦 Database Connectors

This project manages **resume data** using multiple backends:

- MySQL
- PostgreSQL
- MongoDB
- AWS S3

All connectors implement the `BaseResumeConnector` interface. The active connector is selected using the `RESUME_SOURCE` environment variable.

---

## 🔌 Supported Connectors

| Connector     | Metadata Location        | File Location               |
|---------------|--------------------------|-----------------------------|
| **MySQL**     | MySQL                    | S3                          |
| **PostgreSQL**| PostgreSQL               | S3                          |
| **MongoDB**   | MongoDB                  | MongoDB or S3               |
| **S3**        | S3 (`resumes/metadata/`) | S3 (`resumes/files/`)       |

---

## 🛠️ Available Methods

### `get_id(record: dict) -> str`

- **Description**: Returns the resume ID based on the backend
- **Input**: Metadata dictionary  
- **Output**: ID string or `None`

```python
resume = {"id": 1, "filename": "resume.pdf"}
resume_id = MySQLResumeConnector.get_id(resume)  # "1"
```

---

### `get_all_resumes() -> List[dict]`

- **Description**: Retrieves all resume metadata  
- **Output**: List of metadata dictionaries

```python
connector = PostgresResumeConnector()
resumes = connector.get_all_resumes()
```

---

### `get_resume_file(file_id: str) -> bytes`

- **Description**: Fetches resume file content from appropriate backend  
- **Input**: Resume file ID  
- **Output**: File bytes or None

```python
file_content = connector.get_resume_file("resume_123")
```

---

### `insert_resume(metadata: dict, file_content: bytes) -> str`

- **Description**: Stores resume metadata and file  
- **Input**: Metadata dictionary, file bytes  
- **Output**: Resume ID or `None`

```python
metadata = {"filename": "resume.pdf", "email": "test@example.com"}
file_content = b"Sample resume content"
resume_id = connector.insert_resume(metadata, file_content)
```

---

### `get_resumes_by_ids(resume_ids: List[str]) -> List[dict]`

- **Description**: Retrieves metadata for multiple resume IDs  
- **Input**: List of IDs  
- **Output**: List of metadata dictionaries or empty list

```python
resumes = connector.get_resumes_by_ids(["1", "2"])
```

---

### `get_resume_by_id(resume_id: str) -> dict`

- **Description**: Fetches metadata for a single resume  
- **Input**: Resume ID  
- **Output**: Metadata dictionary or `None`

```python
resume = connector.get_resume_by_id("1")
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

- Metadata stored at: `resumes/metadata/<file_id>.json`
- File stored at: `resumes/files/<file_id>`
- Ensure bucket exists before use

---

## ⚙️ Setup

### ✅ Prerequisites

- Python 3.9+
- MySQL/PostgreSQL/MongoDB server
- AWS S3 access
- Optional:  
  - phpMyAdmin: [http://localhost:8083](http://localhost:8083)  
  - pgAdmin: [http://localhost:8082](http://localhost:8082)

---

### 🔐 Environment Variables

Create a `.env` file in the project root:

```env
RESUME_SOURCE=mongo  # or mysql | postgres | s3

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
```

---

### 🪣 Create S3 Bucket

```bash
aws s3 mb s3://my-first-bucket-09890 --region eu-north-1
```

---

### 🧱 Create Database Schemas

#### MySQL via phpMyAdmin

- Visit: [http://localhost:8083](http://localhost:8083)
- Login with: `admin / pass123`
- Select DB: `resume_jd_db`
- Run schema script

#### PostgreSQL via pgAdmin

- Visit: [http://localhost:8082](http://localhost:8082)
- Login: `admin@admin.com / admin123`
- Connect to: `localhost:5432`
- Run schema script

#### MongoDB / S3

- No schema setup required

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

- **MySQL/PostgreSQL** require manual schema creation.
- Set `RESUME_SOURCE` to one of: `mongo`, `mysql`, `postgres`, `s3`.
- Ensure AWS credentials have:
  - `s3:ListBucket`
  - `s3:GetObject`
  - `s3:PutObject`
- Connectors handle errors gracefully and return `None` or empty lists when appropriate.
- For issues, please check the GitHub repository or contact the maintainers.
