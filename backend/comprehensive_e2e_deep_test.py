import asyncio
import httpx
import uuid
import json
from datetime import datetime, timedelta

BASE_URL = "http://127.0.0.1:8000/api"

class DeepE2ETester:
    def __init__(self):
        self.admin_token = None
        self.hr_token = None
        self.cand_token = None
        self.cand_id = None
        self.cand_user_id = None
        self.job_id = None
        self.interview_id = None
        self.report = {
            "bugs": [],
            "broken_flows": [],
            "ai_inconsistencies": [],
            "observations": []
        }
        self.session = uuid.uuid4().hex[:6]
        self.cand_email = f"deep_cand_{self.session}@test.com"
        
    def add_bug(self, msg):
        print(f"[BUG] {msg}")
        self.report["bugs"].append(msg)
        
    def add_flow_error(self, msg):
        print(f"[BROKEN FLOW] {msg}")
        self.report["broken_flows"].append(msg)
        
    def add_ai_issue(self, msg):
        print(f"[AI ISSUE] {msg}")
        self.report["ai_inconsistencies"].append(msg)

    async def run(self):
        print("\n=== STARTING FULL DEEP E2E TEST ===\n")
        async with httpx.AsyncClient(timeout=60.0) as client:
            # --------------------------------------------------
            # SETUP
            # --------------------------------------------------
            # Use the known admin credentials we reset earlier
            admin_log = await client.post(f"{BASE_URL}/auth/login?remember_me=false", json={"email": "admin@hr.com", "password": "Admin@123"})
            if admin_log.status_code == 200:
                self.admin_token = admin_log.cookies.get("access_token")
            else:
                self.add_flow_error("Admin login failed. Cannot proceed with admin actions.")
                return

            # --------------------------------------------------
            # PHASE 1: JOB CREATION
            # --------------------------------------------------
            print("\n--- PHASE 1: JOB CREATION ---")
            # 1a. Invalid Job Creation (Missing Fields)
            inv_job = await client.post(f"{BASE_URL}/admin/jobs", json={"title": "Invalid"}, cookies={"access_token": self.admin_token})
            if inv_job.status_code == 422:
                print("[OK] Invalid job creation blocked successfully.")
            else:
                self.add_bug(f"Invalid job creation returned {inv_job.status_code} instead of 422.")
                
            # 1b. Valid Job Creation
            job_payload = {
                "title": f"Deep Test Engineer {self.session}",
                "description": "We are looking for a highly skilled test engineer to break our systems. Must have deep knowledge of Python and AI workflows.",
                "requirements": "Python, Pytest, AI Evaluation, CI/CD, React, Node.js",
                "department": "Quality Assurance",
                "location": "Remote",
                "salary_range": "$120k - $150k"
            }
            job_res = await client.post(f"{BASE_URL}/admin/jobs", json=job_payload, cookies={"access_token": self.admin_token})
            if job_res.status_code in [200, 201]:
                self.job_id = job_res.json().get("id")
                print(f"[OK] Job created successfully (ID: {self.job_id}).")
            else:
                self.add_flow_error(f"Failed to create job: {job_res.text}")
                
            # 1c. Job Visibility (Candidate perspective without auth)
            jobs_res = await client.get(f"{BASE_URL}/candidate/jobs")
            if jobs_res.status_code in [200, 201]:
                jobs = jobs_res.json()
                if any(j.get("id") == self.job_id for j in jobs):
                    print("[OK] Job is visible to candidates.")
                else:
                    self.add_flow_error("Job created but not visible in candidate jobs list.")
            else:
                self.add_bug("Candidate jobs endpoint failed.")

            # --------------------------------------------------
            # PHASE 2: CANDIDATE APPLICATION
            # --------------------------------------------------
            print("\n--- PHASE 2: CANDIDATE APPLICATION ---")
            await client.post(f"{BASE_URL}/auth/register", json={
                "email": self.cand_email, "password": "Password123!", "full_name": "Deep Tester", "role": "candidate"
            })
            cand_log = await client.post(f"{BASE_URL}/auth/login?remember_me=false", json={"email": self.cand_email, "password": "Password123!"})
            self.cand_token = cand_log.cookies.get("access_token")
            self.cand_user_id = cand_log.json()["user"]["id"]
            
            # Get Candidate Profile ID
            prof_res = await client.get(f"{BASE_URL}/candidate/profile", cookies={"access_token": self.cand_token})
            self.cand_id = prof_res.json().get("id")

            # 2a. Resume Upload (Valid)
            resume_content = b"Resume of Deep Tester. Expert in Python, React, and Node.js with 5 years experience in QA."
            files = {"file": ("resume.pdf", resume_content, "application/pdf")}
            up_res = await client.post(f"{BASE_URL}/candidate/upload-resume", files=files, cookies={"access_token": self.cand_token})
            
            if up_res.status_code in [200, 201]:
                skills = up_res.json().get("skills", [])
                if not skills or len(skills) == 0:
                    self.add_ai_issue("Resume parsed successfully but no skills extracted.")
                else:
                    print(f"[OK] Resume parsed. Extracted skills: {skills}")
            else:
                self.add_flow_error(f"Resume upload failed: {up_res.text}")

            # 2b. Apply for Job
            if not self.job_id:
                self.add_flow_error("Skipping job application because job_id is None")
            else:
                app_res = await client.post(f"{BASE_URL}/candidate/jobs/{self.job_id}/apply", cookies={"access_token": self.cand_token})
                if app_res.status_code in [200, 201]:
                    score = app_res.json().get("match_score")
                    print(f"[OK] Applied successfully. AI Match Score: {score}")
                    if score == 0.0:
                        self.add_ai_issue("AI Match score returned 0.0 despite matching skills.")
                else:
                    self.add_flow_error(f"Job application failed: {app_res.text}")

            # --------------------------------------------------
            # PHASE 3: AI INTERVIEW SCHEDULING
            # --------------------------------------------------
            print("\n--- PHASE 3: AI INTERVIEW SCHEDULING ---")
            if not self.job_id:
                self.add_flow_error("Skipping interview scheduling because job_id is None")
            else:
                sched_payload = {
                    "candidate_id": self.cand_id,
                    "job_id": self.job_id,
                    "scheduled_at": (datetime.utcnow() + timedelta(days=1)).isoformat()
                }
                sched_res = await client.post(f"{BASE_URL}/interview/schedule", json=sched_payload, cookies={"access_token": self.admin_token})
                if sched_res.status_code in [200, 201]:
                    self.interview_id = sched_res.json().get("id")
                    questions = sched_res.json().get("questions", [])
                    print(f"[OK] Interview Scheduled (ID: {self.interview_id}). Questions generated: {len(questions)}")
                    if len(questions) == 0:
                        self.add_ai_issue("AI failed to generate interview questions.")
                else:
                    self.add_flow_error(f"Interview scheduling failed: {sched_res.text}")

            # --------------------------------------------------
            # PHASE 4: AI INTERVIEW EXECUTION
            # --------------------------------------------------
            print("\n--- PHASE 4: AI INTERVIEW EXECUTION ---")
            if self.interview_id:
                # Get questions as candidate
                q_res = await client.get(f"{BASE_URL}/interview/questions/{self.cand_id}", cookies={"access_token": self.cand_token})
                if q_res.status_code in [200, 201]:
                    actual_q_list = q_res.json().get("questions", [])
                    print(f"[OK] Candidate fetched {len(actual_q_list)} questions.")
                else:
                    self.add_bug(f"Failed to fetch questions: {q_res.text}")
                    actual_q_list = []

                # Submit answers
                answers_dict = {}
                for i, q in enumerate(actual_q_list):
                    q_text = q.get("question") if isinstance(q, dict) else q
                    if i == 0:
                        answers_dict[q_text] = "I have 5 years of experience in Python and QA."
                    else:
                        answers_dict[q_text] = "I don't know the answer to this one."
                
                sub_res = await client.post(f"{BASE_URL}/interview/submit", json={
                    "interview_id": self.interview_id,
                    "answers_dict": answers_dict
                }, cookies={"access_token": self.cand_token})
                
                if sub_res.status_code in [200, 201]:
                    ai_score = sub_res.json().get("ai_score")
                    feedback = sub_res.json().get("explanation")
                    print(f"[OK] Interview Evaluated. Score: {ai_score}")
                    if ai_score == 0.0 and feedback == "":
                        self.add_ai_issue("AI Evaluation returned 0 score and empty feedback.")
                else:
                    self.add_flow_error(f"Interview submission failed: {sub_res.text}")

            # --------------------------------------------------
            # PHASE 5: HIRING & ONBOARDING
            # --------------------------------------------------
            print("\n--- PHASE 5: HIRING & ONBOARDING ---")
            if self.cand_id:
                onb_res = await client.post(f"{BASE_URL}/hr/onboard?candidate_id={self.cand_id}", cookies={"access_token": self.admin_token})
                if onb_res.status_code in [200, 201]:
                    print("[OK] Candidate onboarded successfully.")
                    # Verify Role Change
                    verify_res = await client.get(f"{BASE_URL}/auth/me", cookies={"access_token": self.cand_token})
                    if verify_res.status_code in [200, 201]:
                        role = verify_res.json().get("role")
                        if role == "employee":
                            print("[OK] Role successfully changed to employee.")
                        else:
                            self.add_bug(f"Role did not change to employee. Still {role}.")
                else:
                    self.add_flow_error(f"Onboarding failed: {onb_res.text}")

            # --------------------------------------------------
            # ADVANCED TESTING: SECURITY
            # --------------------------------------------------
            print("\n--- ADVANCED TESTING ---")
            sec_res = await client.post(f"{BASE_URL}/admin/jobs", json=job_payload, cookies={"access_token": self.cand_token})
            if sec_res.status_code in [401, 403]:
                print("[OK] Role bypass blocked correctly (Candidate cannot create jobs).")
            else:
                self.add_bug(f"Security Flaw: Candidate accessed admin endpoint! Returned {sec_res.status_code}")

        # Dump Report
        with open("e2e_report_data.json", "w") as f:
            json.dump(self.report, f, indent=2)
        print("\n=== DEEP TEST COMPLETE. DATA SAVED ===")

if __name__ == "__main__":
    asyncio.run(DeepE2ETester().run())
