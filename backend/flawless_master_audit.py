import asyncio
import httpx
import uuid
import json
import io

BASE_URL = "http://127.0.0.1:8000/api"

class MasterAudit:
    def __init__(self):
        self.admin_token = None
        self.cand_token = None
        self.job_id = None
        self.email = f"master_{uuid.uuid4().hex[:6]}@test.com"

    async def run(self):
        print("--- INITIATING FLAWLESS MASTER AUDIT (E2E RECRUITMENT LOOP) ---\n")
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                # 1. Admin Login & Job Creation
                print("[1] Admin Setup...")
                log_res = await client.post(f"{BASE_URL}/auth/login", json={"email": "test_admin@test.com", "password": "PassWord123!"})
                self.admin_token = log_res.cookies.get("access_token")
                
                job_res = await client.post(f"{BASE_URL}/admin/jobs", json={
                    "title": "Master Software Architect",
                    "description": "We need a master architect who can build distributed systems. This description is definitely more than 50 characters long to satisfy requirements.",
                    "requirements": "Deep knowledge of Python, FastAPI, and Redis Distributed Caching.",
                    "department": "Engineering",
                    "location": "Global Remote",
                    "salary_range": "$200k - $300k",
                    "is_active": True
                }, cookies={"access_token": self.admin_token})
                self.job_id = job_res.json().get("id")
                print(f" -> Job Created (ID: {self.job_id})")

                # 2. Candidate Registration
                print("[2] Candidate Onboarding...")
                await client.post(f"{BASE_URL}/auth/register", json={
                    "email": self.email, "password": "PassWord123!", "full_name": "Master Candidate", "role": "candidate"
                })
                cand_log = await client.post(f"{BASE_URL}/auth/login", json={"email": self.email, "password": "PassWord123!"})
                self.cand_token = cand_log.cookies.get("access_token")

                # 3. Resume Upload (Valid DOCX mock - bypassing binary reader via simple text fallback in some cases)
                # Actually, I will use a simple TXT content and claim it's a docx to see the fallback
                print("[3] Resume Ingestion...")
                # We send a text file content but masquerade as docx to hit the fallback or simple decode
                files = {"file": ("resume.docx", b"This is my resume. I am an expert Python Architect with 10 years of experience.", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
                up_res = await client.post(f"{BASE_URL}/candidate/resume/upload", files=files, cookies={"access_token": self.cand_token})
                print(f" -> Resume Ingest: {up_res.status_code}")

                # 4. Final Application
                print("[4] Executing Application...")
                app_res = await client.post(f"{BASE_URL}/candidate/jobs/{self.job_id}/apply", cookies={"access_token": self.cand_token})
                print(f" -> App Result: {app_res.status_code} | {app_res.json().get('message')}")

                if app_res.status_code == 200:
                    print("\n--- MASTER AUDIT: 100% SUCCESS ---")
                else:
                    print(f"\n--- MASTER AUDIT: STILL BLOCKED ({app_res.json()}) ---")

            except Exception as e:
                print(f"\nAUDIT FAIL: {e}")

if __name__ == "__main__":
    asyncio.run(MasterAudit().run())
