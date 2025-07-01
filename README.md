# HiringAnt - AI-Powered Resume Shortlisting Platform

An intelligent hiring platform that uses AI to match resumes with job descriptions, automate candidate shortlisting, and streamline the interview scheduling process.

## How to Run

### Prerequisites

- Python 3.9+
- MongoDB (local or cloud)
- Node.js 18+ (for frontend)

### Backend Setup

1. Clone the repository:

```bash
git clone <repo-url>
cd hiring-agent
```

2. Create and activate virtual environment:

```bash
python3 -m venv env
source env/bin/activate  # On Windows: env\Scripts\activate
```

3. Install dependencies:

```bash
pip install -r requirements.txt
```

4. Create `.env` file with required environment variables:

```bash
EMAIL_PASSWORD=your_email_password
MONGODB_URI=mongodb://localhost:27017/hiring_agent
OPENAI_API_KEY=your_openai_api_key
```

5. Start the backend server:

```bash
python run.py
```

The backend will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to frontend directory:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Start the frontend development server:

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Using Docker (Optional)

```bash
docker-compose up -d
```

## API Endpoints

### Endpoints Overview

| Category                 | Method | Endpoint                                | Description                                      |
| ------------------------ | ------ | --------------------------------------- | ------------------------------------------------ |
| **Resume Management**    | POST   | `/upload-resume`                        | Upload resume with candidate information         |
| **Job Description**      | POST   | `/upload-jd`                            | Upload job description file                      |
| **AI Matching**          | POST   | `/trigger-matching`                     | Trigger AI matching process                      |
| **Provider Dashboard**   | GET    | `/api/resumes`                          | Get all uploaded resumes                         |
| **Provider Dashboard**   | GET    | `/api/matches`                          | Get all matches with details                     |
| **Provider Dashboard**   | GET    | `/api/matches/pending-emails`           | Get matches pending email                        |
| **Provider Dashboard**   | GET    | `/api/matches/sent-emails`              | Get matches with sent emails                     |
| **Provider Dashboard**   | GET    | `/api/match/{match_id}/details`         | Get detailed match information                   |
| **Email Management**     | POST   | `/send-mails`                           | Send shortlist/rejection emails                  |
| **Interview Scheduling** | POST   | `/schedule-interviews`                  | Schedule interview slots                         |
| **Interview Scheduling** | POST   | `/confirm-slot/{match_id}`              | Confirm interview slot                           |
| **Student Portal**       | GET    | `/student/available-jobs`               | Get available job listings                       |
| **Student Portal**       | POST   | `/student/apply-all-jobs`               | Apply to all available jobs (formal application) |
| **Student Portal**       | POST   | `/student/apply-specific-job/{jd_id}`   | Apply to specific job (formal application)       |

### Detailed API Documentation

#### Resume Management

| Endpoint         | Method | Description                              | Request                                                                                                                                                                                                                                                              | Response                                                                                |
| ---------------- | ------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `/upload-resume` | POST   | Upload resume with candidate information | **Form Data:**<br/>• `resume` (file): PDF, DOC, DOCX<br/>• `job_description_title` (string)<br/>• `email` (string)<br/>• `mobile` (string)<br/>• `experience` (string)<br/>• `graduation` (string)<br/>• `college_name` (string)<br/>• `preferred_location` (string) | `{"message": "Resume uploaded successfully", "resume_id": "string", "metadata": {...}}` |

#### Job Description Management

| Endpoint     | Method | Description                 | Request                                         | Response                                                                        |
| ------------ | ------ | --------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------- |
| `/upload-jd` | POST   | Upload job description file | **Form Data:**<br/>• `jd` (file): PDF, DOC, TXT | `{"message": "JD uploaded successfully", "jd_id": "string", "metadata": {...}}` |

#### AI Matching

| Endpoint            | Method | Description                                 | Request | Response                                                 |
| ------------------- | ------ | ------------------------------------------- | ------- | -------------------------------------------------------- |
| `/trigger-matching` | POST   | Trigger AI matching between resumes and JDs | None    | `{"status": "success", "message": "Matching completed"}` |

#### Provider Dashboard APIs

| Endpoint                        | Method | Description                  | Response                                                                                                                                                                                                                                                                          |
| ------------------------------- | ------ | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/resumes`                  | GET    | Get all uploaded resumes     | `{"resumes": [{"_id": "string", "filename": "string", "email": "string", "mobile": "string", "experience": "string", "graduation": "string", "college_name": "string", "preferred_location": "string", "uploaded_at": "string"}]}`                                                |
| `/api/matches`                  | GET    | Get all matches with details | `{"matches": [{"_id": "string", "score": 85, "explanation": "string", "email_status": "Pending\|Sent", "interview_status": "NOT_SORT_LISTED_YET\|PENDING\|SCHEDULED", "candidate_name": "string", "candidate_email": "string", "job_title": "string", "timestamp": 1234567890}]}` |
| `/api/matches/pending-emails`   | GET    | Get matches pending email    | Same structure as `/api/matches`                                                                                                                                                                                                                                                  |
| `/api/matches/sent-emails`      | GET    | Get matches with sent emails | Same structure as `/api/matches`                                                                                                                                                                                                                                                  |
| `/api/match/{match_id}/details` | GET    | Get detailed match info      | `{"_id": "string", "candidate_name": "string", "candidate_email": "string", "company_name": "string", "job_title": "string", "interviewer_email": "string", "interview_details": {}, "interview_status": "string"}`                                                               |

#### Email Management

| Endpoint      | Method | Description                     | Request                                                                                                      | Response                               |
| ------------- | ------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| `/send-mails` | POST   | Send shortlist/rejection emails | **Form Data:**<br/>• `from_email` (string)<br/>• `proceed` (string): "on"<br/>• `matches` (array): Match IDs | `"Selected emails sent successfully."` |

#### Interview Scheduling

| Endpoint                   | Method | Description              | Request                                                                                                                  | Response                          |
| -------------------------- | ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| `/schedule-interviews`     | POST   | Schedule interview slots | **Form Data:**<br/>• `from_email` (string)<br/>• `match_{match_id}`: Selected match<br/>• `slots_{match_id}`: Time slots | `"Slots shared with candidates."` |
| `/confirm-slot/{match_id}` | POST   | Confirm interview slot   | **Form Data:**<br/>• `selected_slot` (string)                                                                            | `"Your slot has been confirmed."` |

#### Student Portal APIs

| Endpoint                                | Method | Description                                      | Request                                                                                                                                                                                                       | Response                                                                                                                                                                                |
| --------------------------------------- | ------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/student/available-jobs`               | GET    | Get available job listings                       | None                                                                                                                                                                                                          | `{"message": "Available job positions", "total_jobs": 5, "jobs": [{"jd_id": "string", "title": "Software Developer", "filename": "string", "uploaded_at": "string", "size_kb": 25.6}]}` |
| `/student/apply-all-jobs`               | POST   | Apply to all available jobs (formal application) | **Form Data:**<br/>• `resume` (file)<br/>• `student_name` (string)<br/>• `email` (string)<br/>• `mobile` (string)<br/>• `experience` (string)<br/>• `graduation` (string)<br/>• `college_name` (string)<br/>• `preferred_location` (string)               | `{"status": "success", "message": "Applied to 5 positions", "resume_id": "string", "applications_created": 5, "matches": [...], "student_info": {...}}`                                 |
| `/student/apply-specific-job/{jd_id}`   | POST   | Apply to specific job (formal application)       | **Form Data:**<br/>• `resume` (file)<br/>• `student_name` (string)<br/>• `email` (string)<br/>• `mobile` (string)<br/>• `experience` (string)<br/>• `graduation` (string)<br/>• `college_name` (string)<br/>• `preferred_location` (string)               | `{"status": "success", "message": "Applied to position", "match_analysis": {"score": 85, "qualified": true}, "application_created": true, "next_steps": {...}}`                         |

## Configuration

### Email Templates

Email templates are configured in `app/config.yaml`:

```yaml
email_templates:
  shortlist:
    subject: "Congratulations! You're shortlisted for {job}"
    body: "..."
  rejection:
    subject: "Thank you for your application - {job}"
    body: "..."
  slot_selection:
    subject: "Interview Schedule - {job}"
    body: "..."
  interview_confirmation:
    subject: "Interview Confirmed - {job}"
    body: "..."
```

### Scoring Threshold

The minimum score for candidate shortlisting is configured in `config.yaml`:

```yaml
threshold: 70 # Candidates with 70%+ score get shortlisted
```

## File Storage

- Resumes and JDs are stored in MongoDB GridFS
- Metadata is stored in MongoDB collections:
  - `resumes`: Resume metadata and candidate information
  - `jds`: Job description metadata
  - `matches`: AI matching results and status tracking

## Logging

Application logs are available in:

- `app/logs/app.log`: Main application logs
- Console output: Real-time logging during development

## Frontend Integration

The backend provides CORS-enabled APIs that work with the React frontend located in the `frontend/` directory. The frontend uses Vite for development and includes:

- Student portal for resume uploads and job matching
- Employer portal for JD uploads and candidate management
- Interview scheduling interface
- Email management dashboard
