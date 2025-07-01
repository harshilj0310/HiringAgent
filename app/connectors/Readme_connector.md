<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Database Connectors</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            margin: 40px;
            max-width: 800px;
            color: #333;
        }
        h1, h2, h3 {
            color: #2c3e50;
        }
        h1 {
            border-bottom: 2px solid #2c3e50;
            padding-bottom: 10px;
        }
        h2 {
            border-bottom: 1px solid #ccc;
            padding-bottom: 5px;
        }
        h3 {
            margin-top: 20px;
        }
        p, li {
            margin: 10px 0;
        }
        ul {
            list-style-type: disc;
            margin-left: 20px;
        }
        pre {
            background: #f4f4f4;
            padding: 15px;
            border-radius: 5px;
            overflow-x: auto;
        }
        code {
            font-family: 'Courier New', Courier, monospace;
            background: #f4f4f4;
            padding: 2px 4px;
            border-radius: 3px;
        }
    </style>
</head>
<body>
    <h1>Database Connectors</h1>
    <p>The database connector system provides a modular architecture for managing resume data across multiple storage backends: MySQL, PostgreSQL, MongoDB, and S3. Each connector implements the <code>BaseResumeConnector</code> interface, ensuring consistent functionality for storing and retrieving resume metadata and files. The active connector is selected based on the <code>RESUME_SOURCE</code> environment variable.</p>

    <h2>Available Connectors</h2>
    <ul>
        <li><strong>MySQL Connector</strong>: Stores resume metadata in a MySQL database and resume files in AWS S3.</li>
        <li><strong>PostgreSQL Connector</strong>: Stores resume metadata in a PostgreSQL database and resume files in AWS S3.</li>
        <li><strong>MongoDB Connector</strong>: Stores resume metadata and optionally files in a MongoDB database.</li>
        <li><strong>S3 Connector</strong>: Stores resume metadata as JSON files in <code>resumes/metadata/&lt;file_id&gt;.json</code> and resume files as binary data in <code>resumes/files/&lt;file_id&gt;</code> in an AWS S3 bucket.</li>
    </ul>

    <h2>Connector Methods</h2>
    <p>All database connectors implement the following methods defined in <code>BaseResumeConnector</code>:</p>
    <ul>
        <li>
            <h3><code>get_id(record: dict) -&gt; str</code></h3>
            <p><strong>Description</strong>: Returns the unique identifier of a resume metadata record as a string. For MySQL and PostgreSQL, this is <code>str(record["id"])</code>; for MongoDB, this is <code>str(record["_id"])</code> or <code>str(record["file_id"])</code>; for S3, this is <code>str(record["file_id"])</code>.</p>
            <p><strong>Input</strong>: A dictionary containing resume metadata.</p>
            <p><strong>Output</strong>: The resume ID as a string, or <code>None</code> if missing.</p>
            <p><strong>Example</strong>:</p>
            <pre><code>resume = {"id": 1, "filename": "resume.pdf"}  # MySQL/PostgreSQL
resume_id = MySQLResumeConnector.get_id(resume)  # Returns "1"
            </code></pre>
        </li>
        <li>
            <h3><code>get_all_resumes() -&gt; List[dict]</code></h3>
            <p><strong>Description</strong>: Retrieves all resume metadata records from the storage backend.</p>
            <p><strong>Output</strong>: A list of dictionaries containing metadata for each resume.</p>
            <p><strong>Example</strong>:</p>
            <pre><code>connector = PostgresResumeConnector()
resumes = connector.get_all_resumes()  # Returns list of metadata
            </code></pre>
        </li>
        <li>
            <h3><code>get_resume_file(file_id: str) -&gt; bytes</code></h3>
            <p><strong>Description</strong>: Fetches the binary content of a resume file. For MySQL and PostgreSQL, retrieves from S3; for MongoDB, retrieves from MongoDB or S3; for S3, retrieves from <code>resumes/files/&lt;file_id&gt;</code>.</p>
            <p><strong>Input</strong>: The resume ID (e.g., <code>"1"</code> or <code>"resume_123"</code>).</p>
            <p><strong>Output</strong>: The resume file content as bytes, or <code>None</code> if not found.</p>
            <p><strong>Example</strong>:</p>
            <pre><code>file_content = connector.get_resume_file("resume_123")  # Returns bytes
            </code></pre>
        </li>
        <li>
            <h3><code>insert_resume(metadata: dict, file_content: bytes) -&gt; str</code></h3>
            <p><strong>Description</strong>: Stores resume metadata and file content, returning the generated ID. For MySQL and PostgreSQL, stores metadata in the database and files in S3; for MongoDB, stores both in MongoDB or files in S3; for S3, stores metadata in <code>resumes/metadata/&lt;file_id&gt;.json</code> and files in <code>resumes/files/&lt;file_id&gt;</code>.</p>
            <p><strong>Input</strong>: A metadata dictionary and resume file content as bytes.</p>
            <p><strong>Output</strong>: The generated ID as a string, or <code>None</code> on failure.</p>
            <p><strong>Example</strong>:</p>
            <pre><code>metadata = {"filename": "resume.pdf", "email": "test@example.com"}
file_content = b"Sample resume content"
resume_id = connector.insert_resume(metadata, file_content)  # Returns ID
            </code></pre>
        </li>
        <li>
            <h3><code>get_resumes_by_ids(resume_ids: List[str]) -&gt; List[dict]</code></h3>
            <p><strong>Description</strong>: Retrieves metadata for multiple resumes by their IDs.</p>
            <p><strong>Input</strong>: A list of resume ID strings.</p>
            <p><strong>Output</strong>: A list of metadata dictionaries, or an empty list on failure.</p>
            <p><strong>Example</strong>:</p>
            <pre><code>resumes = connector.get_resumes_by_ids(["1", "2"])  # Returns list of metadata
            </code></pre>
        </li>
        <li>
            <h3><code>get_resume_by_id(resume_id: str) -&gt; dict</code></h3>
            <p><strong>Description</strong>: Fetches metadata for a single resume by its ID.</p>
            <p><strong>Input</strong>: The resume ID.</p>
            <p><strong>Output</strong>: A metadata dictionary, or <code>None</code> if not found.</p>
            <p><strong>Example</strong>:</p>
            <pre><code>resume = connector.get_resume_by_id("1")  # Returns metadata dictionary
            </code></pre>
        </li>
    </ul>

    <h2>Database Schema</h2>
    <p>For MySQL and PostgreSQL connectors, the <code>resumes</code> table must be created manually before using the connector. This is done by executing the appropriate SQL queries in phpMyAdmin (for MySQL) or pgAdmin (for PostgreSQL). The MongoDB and S3 connectors do not require a predefined schema.</p>

    <h3>MySQL Schema</h3>
    <p>Execute the following SQL query in phpMyAdmin (<code>http://localhost:8083</code>) to create the <code>resumes</code> table in the <code>resume_jd_db</code> database:</p>
    <pre><code>CREATE TABLE IF NOT EXISTS resumes (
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
    </code></pre>

    <h3>PostgreSQL Schema</h3>
    <p>Execute the following SQL query in pgAdmin (<code>http://localhost:8082</code>) to create the <code>resumes</code> table in the <code>resume_jd_db</code> database:</p>
    <pre><code>CREATE TABLE IF NOT EXISTS resumes (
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
    </code></pre>

    <h3>MongoDB Schema</h3>
    <p>MongoDB is schemaless, so no predefined schema is required. The connector stores resume metadata as documents in a collection (e.g., <code>resumes</code>), typically with fields like <code>_id</code> or <code>file_id</code>, <code>filename</code>, <code>email</code>, <code>mobile</code>, <code>experience</code>, <code>graduation</code>, <code>college</code>, and <code>uploaded_at</code>. Files may be stored in MongoDB or S3, depending on configuration.</p>

    <h3>S3 Schema</h3>
    <p>The S3 connector stores metadata as JSON files in <code>resumes/metadata/&lt;file_id&gt;.json</code> and resume files in <code>resumes/files/&lt;file_id&gt;</code>. No schema creation is required, but the S3 bucket must exist.</p>

    <p><strong>Important</strong>: For MySQL and PostgreSQL, the <code>resumes</code> table must be created manually using the provided SQL queries in phpMyAdmin or pgAdmin before using the respective connectors. Failure to create the schema will result in errors (e.g., <code>table 'resumes' does not exist</code>).</p>

    <h2>Setup Instructions</h2>
    <ol>
        <li>
            <h3>Prerequisites</h3>
            <ul>
                <li>Python 3.9+</li>
                <li>MySQL, PostgreSQL, and MongoDB servers running locally or remotely</li>
                <li>AWS account with S3 bucket access (for S3, MySQL, PostgreSQL connectors)</li>
                <li>phpMyAdmin (<code>http://localhost:8083</code>) for MySQL</li>
                <li>pgAdmin (<code>http://localhost:8082</code>) for PostgreSQL</li>
                <li>AWS CLI (optional, for S3 bucket verification)</li>
            </ul>
        </li>
        <li>
            <h3>Environment Variables</h3>
            <p>Create a <code>.env</code> file in the project root with the following variables:</p>
            <pre><code># General
RESUME_SOURCE=[mongo|mysql|postgres|s3]

# S3 Connector
AWS_ACCESS_KEY_ID=&lt;your_aws_access_key_id&gt;
AWS_SECRET_ACCESS_KEY=&lt;your_aws_secret_access_key&gt;
AWS_REGION=eu-north-1
S3_BUCKET_NAME=my-first-bucket-09890
S3_PREFIX=resumes/

# MySQL Connector
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=admin
MYSQL_PASSWORD=pass123
MYSQL_DB=resume_jd_db

# PostgreSQL Connector
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=pass123
POSTGRES_DB=resume_jd_db

# MongoDB Connector
MONGO_URI=mongodb://localhost:27017/resume_jd_db
            </code></pre>
            <p>Set <code>RESUME_SOURCE</code> to <code>mongo</code>, <code>mysql</code>, <code>postgres</code>, or <code>s3</code> to select the connector. Ensure AWS credentials have permissions for <code>s3:ListBucket</code>, <code>s3:GetObject</code>, and <code>s3:PutObject</code> for S3-based connectors.</p>
        </li>
        <li>
            <h3>Create S3 Bucket (for S3, MySQL, PostgreSQL connectors)</h3>
            <p>Ensure the S3 bucket exists in the specified region:</p>
            <pre><code>aws s3 mb s3://my-first-bucket-09890 --region eu-north-1
            </code></pre>
        </li>
        <li>
            <h3>Create Database Schemas</h3>
            <ul>
                <li>
                    <strong>MySQL</strong>:
                    <ul>
                        <li>Open phpMyAdmin at <code>http://localhost:8083</code>.</li>
                        <li>Log in with <code>username: admin</code>, <code>password: pass123</code>.</li>
                        <li>Select the <code>resume_jd_db</code> database.</li>
                        <li>Go to the <strong>SQL</strong> tab and execute the MySQL schema query provided above.</li>
                        <li>Verify the <code>resumes</code> table appears in the database.</li>
                    </ul>
                </li>
                <li>
                    <strong>PostgreSQL</strong>:
                    <ul>
                        <li>Open pgAdmin at <code>http://localhost:8082</code>.</li>
                        <li>Log in with <code>email: admin@admin.com</code>, <code>password: admin123</code>.</li>
                        <li>Connect to the PostgreSQL server (<code>host: localhost</code>, <code>port: 5432</code>, <code>username: postgres</code>, <code>password: pass123</code>, <code>database: resume_jd_db</code>).</li>
                        <li>Open the <strong>Query Tool</strong> and execute the PostgreSQL schema query provided above.</li>
                        <li>Verify the <code>resumes</code> table appears under <code>Schemas &gt; public &gt; Tables</code>.</li>
                    </ul>
                </li>
                <li><strong>MongoDB</strong>: No schema creation is needed.</li>
                <li><strong>S3</strong>: Ensure the bucket exists; no schema is required.</li>
            </ul>
        </li>
    </ol>

    <h2>Usage Example</h2>
    <pre><code>from app.connectors.factory import ResumeConnectorFactory

# Initialize connector based on RESUME_SOURCE
connector = ResumeConnectorFactory.get_connector()

# Insert a resume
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

# Retrieve all resumes
resumes = connector.get_all_resumes()
print(f"All resumes: {resumes}")

# Get resume metadata by ID
resume = connector.get_resume_by_id(resume_id)
print(f"Resume metadata: {resume}")

# Get resume ID
print(f"Resume ID: {connector.get_id(resume)}")

# Get resume file content
file_content = connector.get_resume_file(resume_id)
print(f"Resume file content: {file_content[:50]}")
    </code></pre>

    <h2>Additional Setup Steps</h2>
    <ul>
        <li>
            <strong>Schema Creation</strong>:
            <ul>
                <li>MySQL and PostgreSQL connectors require the <code>resumes</code> table to be created manually using the provided SQL queries in phpMyAdmin or pgAdmin before running the application.</li>
                <li>Verify table creation in phpMyAdmin/pgAdmin to avoid errors like <code>table 'resumes' does not exist</code>.</li>
            </ul>
        </li>
        <li>
            <strong>S3 Permissions (for S3, MySQL, PostgreSQL connectors)</strong>:
            <p>Ensure AWS credentials have the following permissions:</p>
            <pre><code>{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": ["s3:ListBucket", "s3:GetObject", "s3:PutObject"],
            "Resource": ["arn:aws:s3:::my-first-bucket-09890", "arn:aws:s3:::my-first-bucket-09890/*"]
        }
    ]
}
            </code></pre>
        </li>
        <li>
            <strong>Database Access</strong>:
            <ul>
                <li><strong>MySQL</strong>: Use phpMyAdmin (<code>http://localhost:8083</code>) with <code>username: admin</code>, <code>password: pass123</code> to manage the <code>resume_jd_db</code> database.</li>
                <li><strong>PostgreSQL</strong>: Use pgAdmin (<code>http://localhost:8082</code>) with <code>email: admin@admin.com</code>, <code>password: admin123</code> to manage the <code>resume_jd_db</code> database.</li>
                <li><strong>MongoDB</strong>: Connect via a MongoDB client (e.g., <code>mongo mongodb://localhost:27017/resume_jd_db</code>).</li>
            </ul>
        </li>
    </ul>

    <h2>Notes</h2>
    <ul>
        <li><strong>Schema Requirement</strong>: MySQL and PostgreSQL connectors require the <code>resumes</code> table to be created manually before use. S3 and MongoDB connectors are schemaless.</li>
        <li><strong>Connector Selection</strong>: Set <code>RESUME_SOURCE</code> in <code>.env</code> to <code>mongo</code>, <code>mysql</code>, <code>postgres</code>, or <code>s3</code> to select the active connector.</li>
        <li><strong>Error Handling</strong>: All connectors include try-except blocks to handle errors gracefully, returning <code>None</code> or empty lists on failure.</li>
    </ul>

    <p>For issues or contributions, please check the project’s Git repository or contact the maintainers.</p>
</body>
</html>