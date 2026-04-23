import requests
import io
import json
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8000/api"

def deep_test_backend():
    session = requests.Session()
    
    # 1. Login as Admin
    print("1. Logging in as Admin...")
    res = session.post(f"{BASE_URL}/auth/login", json={"email": "admin@hr.com", "password": "Admin123!"})
    if res.status_code != 200:
        print(f"FAIL: Admin login failed. {res.text}")
        return
    print("PASS: Admin login successful.")

    # 2. Create Job
    print("2. Creating Job 'Senior AI Engineer'...")
    job_payload = {
        "title": "Senior AI Engineer",
        "department": "AI Research",
        "location": "San Francisco, CA",
        "salary_range": "$180k - $250k",
        "description": "We are seeking a visionary Senior AI Engineer to spearhead our next-generation HR intelligence platform. You will be responsible for architecting scalable LLM pipelines, optimizing retrieval-augmented generation (RAG) systems, and driving technical excellence across our core engineering teams.",
        "requirements": "Minimum 5 years of Python experience; Expertise in PyTorch/TensorFlow; Proven track record with Large Language Models and production RAG deployments.",
        "is_active": True
    }
    res = session.post(f"{BASE_URL}/admin/jobs", json=job_payload)
    if res.status_code not in [200, 201]:
        print(f"FAIL: Job creation failed. {res.text}")
        return
    job_id = res.json().get("id")
    print(f"PASS: Job created with ID: {job_id}")

    # 3. Candidate Login
    print("3. Logging in as Candidate...")
    c_session = requests.Session()
    res = c_session.post(f"{BASE_URL}/auth/login", json={"email": "candidate@hr.com", "password": "Test@123"})
    if res.status_code != 200:
        print(f"FAIL: Candidate login failed. {res.text}")
        return
    print("PASS: Candidate login successful.")

    # 4. Upload Resume
    print("4. Uploading mock resume...")
    resume_content = b"Experienced AI Engineer with 6 years of experience in Python, PyTorch, and LLMs. Built several RAG systems and production-grade AI agents."
    files = {"file": ("resume.pdf", io.BytesIO(resume_content), "application/pdf")}
    res = c_session.post(f"{BASE_URL}/candidate/resume/upload", files=files)
    if res.status_code == 200:
        print("PASS: Resume uploaded successfully.")
    else:
        print(f"FAIL: Resume upload failed. {res.text}")
        return

    # 5. Apply for the job
    print(f"5. Applying for job {job_id}...")
    res = c_session.post(f"{BASE_URL}/candidate/jobs/{job_id}/apply")
    if res.status_code == 200:
        print("PASS: Job application successful.")
    else:
        print(f"FAIL: Job application failed. {res.text}")
        return

    # 6. Get Candidate ID
    res = c_session.get(f"{BASE_URL}/candidate/profile")
    candidate_id = res.json().get("id")
    print(f"Candidate Table ID: {candidate_id}")

    # 7. Schedule Interview (As Admin)
    print("7. Scheduling interview...")
    schedule_payload = {
        "candidate_id": candidate_id,
        "job_id": job_id,
        "scheduled_at": (datetime.utcnow() + timedelta(days=1)).isoformat()
    }
    res = session.post(f"{BASE_URL}/interview/schedule", json=schedule_payload)
    if res.status_code == 200:
        print("PASS: Interview scheduled successfully.")
    else:
        print(f"FAIL: Interview scheduling failed. {res.text}")
        return

    # 8. Fetch Questions (As Candidate)
    print("8. Fetching interview questions...")
    res = c_session.get(f"{BASE_URL}/interview/questions/{candidate_id}")
    if res.status_code == 200:
        data = res.json()
        questions = data.get('questions', [])
        print(f"PASS: Questions received. Count: {len(questions)}")
        
        if not questions:
            print("FAIL: No questions generated.")
            return

        interview_id = data.get('interview_id')
        
        # 9. Submit Interview
        print("9. Submitting interview answers...")
        answers = {}
        for q in questions:
            # Match logic in interview.py
            q_text = q.get("question") or q.get("question_text") if isinstance(q, dict) else q
            print(f"  Answering: {q_text[:50]}...")
            answers[q_text] = "I have extensive experience in building scalable AI systems using RAG and fine-tuning LLMs."
        
        res = c_session.post(f"{BASE_URL}/interview/submit", json={
            "interview_id": interview_id,
            "answers_dict": answers
        })
        if res.status_code == 200:
            print("PASS: Interview submitted.")
            print(f"Results: {json.dumps(res.json(), indent=2)}")
        else:
            print(f"FAIL: Interview submission failed. {res.text}")
    else:
        print(f"FAIL: Could not fetch questions. {res.text}")

if __name__ == "__main__":
    deep_test_backend()
