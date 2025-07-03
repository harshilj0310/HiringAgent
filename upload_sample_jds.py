# #!/usr/bin/env python3
# """
# Script to upload sample job descriptions to the hiring agent database.
# This will create diverse JDs with proper titles and metadata.
# """

# import sys
# import os
# from datetime import datetime
# from pathlib import Path

# # Add the app directory to Python path
# sys.path.append('/Users/himanshuchauhan/Desktop/deepak/hiring-agent')

# from app.db import jds_collection, fs

# def upload_jd_to_db(file_path, job_title, company):
#     """Upload a job description file to the database"""
#     try:
#         # Read the file content
#         with open(file_path, 'r', encoding='utf-8') as f:
#             content = f.read()
        
#         # Store file in GridFS
#         filename = os.path.basename(file_path)
#         file_id = fs.put(
#             content.encode('utf-8'),
#             filename=filename,
#             content_type='text/plain'
#         )
        
#         # Create JD document
#         jd_doc = {
#             "filename": filename,
#             "job_title": job_title,
#             "company": company,
#             "uploaded_at": datetime.now().isoformat(),
#             "file_id": file_id,
#             "size_bytes": len(content.encode('utf-8')),
#             "extension": "txt",
#             "description": content[:500] + "..." if len(content) > 500 else content,
#             "status": "active"
#         }
        
#         # Insert into collection
#         result = jds_collection.insert_one(jd_doc)
#         print(f"✅ Uploaded {job_title} at {company}")
#         print(f"   File: {filename}")
#         print(f"   ID: {result.inserted_id}")
#         print(f"   Size: {len(content)} characters")
#         print()
        
#         return result.inserted_id
        
#     except Exception as e:
#         print(f"❌ Error uploading {file_path}: {e}")
#         return None

# def main():
#     """Upload all sample job descriptions"""
#     print("🚀 Uploading Sample Job Descriptions to Database\n")
    
#     # Define job descriptions to upload
#     jds_to_upload = [
#         {
#             "file": "/Users/himanshuchauhan/Desktop/deepak/hiring-agent/sample_jds/software_engineer.txt",
#             "title": "Senior Software Engineer",
#             "company": "TechCorp Solutions"
#         },
#         {
#             "file": "/Users/himanshuchauhan/Desktop/deepak/hiring-agent/sample_jds/data_scientist.txt",
#             "title": "Data Scientist",
#             "company": "DataFlow Analytics"
#         },
#         {
#             "file": "/Users/himanshuchauhan/Desktop/deepak/hiring-agent/sample_jds/product_manager.txt",
#             "title": "Product Manager",
#             "company": "InnovateTech"
#         },
#         {
#             "file": "/Users/himanshuchauhan/Desktop/deepak/hiring-agent/sample_jds/frontend_developer.txt",
#             "title": "Frontend Developer",
#             "company": "WebCraft Studios"
#         },
#         {
#             "file": "/Users/himanshuchauhan/Desktop/deepak/hiring-agent/sample_jds/devops_engineer.txt",
#             "title": "DevOps Engineer",
#             "company": "CloudScale Systems"
#         }
#     ]
    
#     uploaded_ids = []
    
#     # Upload each JD
#     for jd in jds_to_upload:
#         if os.path.exists(jd["file"]):
#             jd_id = upload_jd_to_db(jd["file"], jd["title"], jd["company"])
#             if jd_id:
#                 uploaded_ids.append(jd_id)
#         else:
#             print(f"❌ File not found: {jd['file']}")
    
#     print(f"📊 Summary:")
#     print(f"   Total JDs uploaded: {len(uploaded_ids)}")
#     print(f"   IDs: {[str(id) for id in uploaded_ids]}")
    
#     # Show current database state
#     print(f"\n📋 Current JDs in database:")
#     all_jds = list(jds_collection.find())
#     for jd in all_jds:
#         print(f"   - {jd.get('job_title', 'Unknown')} at {jd.get('company', 'Unknown Company')} (ID: {jd['_id']})")

# if __name__ == "__main__":
#     main()
