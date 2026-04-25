import sqlite3
import os
from datetime import datetime

db_path = r"backend\hr_system.db"
if not os.path.exists(db_path):
    print(f"Error: {db_path} does not exist.")
else:
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # 1. Ensure an Admin/HR user exists to 'own' the job
        cursor.execute("SELECT id FROM users WHERE role IN ('admin', 'hr') LIMIT 1;")
        user = cursor.fetchone()
        if not user:
            print("Creating a system admin user...")
            cursor.execute("""
                INSERT INTO users (full_name, email, hashed_password, role, is_active, created_at)
                VALUES ('System Admin', 'admin@hr.com', 'hashed_pwd_placeholder', 'admin', 1, ?)
            """, (datetime.utcnow(),))
            conn.commit()
            cursor.execute("SELECT id FROM users WHERE email = 'admin@hr.com';")
            user_id = cursor.fetchone()[0]
        else:
            user_id = user[0]

        # 2. Check and Create Job
        cursor.execute("SELECT COUNT(*) FROM jobs;")
        job_count = cursor.fetchone()[0]
        print(f"Job count: {job_count}")
        
        if job_count == 0:
            print("Creating a test job...")
            cursor.execute("""
                INSERT INTO jobs (title, description, requirements, department, location, salary_range, status, is_active, created_by, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                'Senior Software Engineer', 
                'Full-stack developer with React and FastAPI experience.', 
                'Python, React, SQL', 
                'Engineering', 
                'Remote', 
                '$100k - $150k', 
                'open', 
                1, 
                user_id, 
                datetime.utcnow()
            ))
            conn.commit()
            print("Test job created.")
        else:
            cursor.execute("SELECT id, title, department FROM jobs LIMIT 5;")
            jobs = cursor.fetchall()
            for j in jobs:
                print(f"  Job: {j}")

        conn.close()
    except Exception as e:
        print(f"Error: {str(e)}")
        import traceback
        traceback.print_exc()
