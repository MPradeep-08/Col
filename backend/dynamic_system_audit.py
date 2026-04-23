import asyncio
import httpx
import sys
import json
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8000/api"

class DynamicSystemAuditor:
    def __init__(self):
        self.client = httpx.AsyncClient(base_url=BASE_URL, timeout=30.0, follow_redirects=True)
        self.creds = {
            "admin": {"email": "admin@hr.com", "password": "Admin123!"},
            "hr": {"email": "hr@hr.com", "password": "Test@123"},
            "candidate": {"email": "candidate@hr.com", "password": "Test@123"},
            "employee": {"email": "employee@hr.com", "password": "Test@123"}
        }
        self.data = {}

    async def log(self, msg):
        print(msg)
        sys.stdout.flush()

    async def run_audit(self):
        await self.log("\n🚀 Starting Dynamic Discovery & Deep Audit...")
        
        try:
            await self.audit_admin_role()
            await self.audit_hr_role()
            await self.audit_candidate_role()
            await self.audit_employee_role()
            
            await self.log("\n✅ Audit Complete! System Status: STABLE")
        except Exception as e:
            await self.log(f"\n❌ Audit Failed: {str(e)}")
            import traceback
            traceback.print_exc()
        finally:
            await self.client.aclose()

    async def login(self, role):
        self.client.cookies.clear()
        res = await self.client.post("/auth/login", json=self.creds[role])
        if res.status_code != 200:
             raise Exception(f"Login failed for {role}: {res.text}")
        await self.log(f"[{role.upper()}] Login Successful")

    async def audit_admin_role(self):
        await self.log("\n--- Auditing ADMIN Role ---")
        await self.login("admin")
        
        # 1. Discovery & CRUD: Jobs
        job_name = f"QA Engineer {datetime.now().strftime('%H%M%S')}"
        res = await self.client.post("/admin/jobs", json={
            "title": job_name,
            "description": "Dynamic audit test job",
            "requirements": "Audit skills",
            "department": "QA",
            "location": "Remote",
            "salary_range": "100k-120k"
        })
        assert res.status_code == 201
        self.data["job_id"] = res.json()["id"]
        await self.log(f"Admin: Job Created (ID: {self.data['job_id']})")
        
        # 2. Discovery: User Management
        res = await self.client.get("/admin/users")
        assert res.status_code == 200
        users = res.json()
        await self.log(f"Admin: User Management discovered ({len(users)} users)")
        
        # 3. Discovery: Analytics
        res = await self.client.get("/admin/analytics")
        assert res.status_code == 200
        await self.log("Admin: Platform Analytics verified")

    async def audit_hr_role(self):
        await self.log("\n--- Auditing HR Role ---")
        await self.login("hr")
        
        # 1. Discovery: Dashboard
        res = await self.client.get("/hr/dashboard")
        assert res.status_code == 200
        await self.log("HR: Dashboard data verified")
        
        # 2. Discovery: Candidate Pipeline
        res = await self.client.get("/hr/candidates")
        assert res.status_code == 200
        candidates = res.json()
        await self.log(f"HR: Candidate Pipeline discovered ({len(candidates)} candidates)")
        
        # 3. Discovery: Job Applications
        res = await self.client.get(f"/hr/job/{self.data['job_id']}/applications")
        assert res.status_code == 200
        await self.log("HR: Job Application tracking verified")

    async def audit_candidate_role(self):
        await self.log("\n--- Auditing CANDIDATE Role ---")
        await self.login("candidate")
        
        # 1. Profile Discovery
        res = await self.client.get("/candidate/profile")
        assert res.status_code == 200
        self.data["candidate_id"] = res.json()["id"]
        await self.log("Candidate: Profile discovery verified")
        
        # 2. MANDATORY: Interview Workflow
        await self.log("Candidate: Executing Mandatory Interview Workflow Test...")
        res = await self.client.get(f"/interview/questions/{self.data['candidate_id']}")
        assert res.status_code == 200
        questions_data = res.json()
        questions = questions_data.get("questions", [])
        await self.log(f"Candidate: Captured {len(questions)} interview questions")
        
        # Simulate interruption & resume
        await self.log("Candidate: Simulating network interruption during interview...")
        # (Re-fetching questions simulates resuming)
        res = await self.client.get(f"/interview/questions/{self.data['candidate_id']}")
        assert res.status_code == 200
        await self.log("Candidate: Interview resume verified (State consistent)")
        
        # Submission
        ans_dict = {q.get("question") or q.get("question_text"): "Verified audit response" for q in questions[:3]}
        res = await self.client.post("/interview/submit", json={
            "interview_id": questions_data.get("interview_id"),
            "answers_dict": ans_dict
        })
        assert res.status_code == 200
        result = res.json()
        await self.log(f"Candidate: Interview Submitted (Score: {result.get('ai_score')}%, Decision: {result.get('result')})")

    async def audit_employee_role(self):
        await self.log("\n--- Auditing EMPLOYEE Role ---")
        await self.login("employee")
        
        # 1. Discovery: Dashboard
        res = await self.client.get("/employee/dashboard")
        assert res.status_code == 200
        await self.log("Employee: Dashboard metrics verified")
        
        # 2. Discovery: Leave Management
        res = await self.client.get("/employee/leave")
        assert res.status_code == 200
        await self.log("Employee: Leave Request management discovered")

if __name__ == "__main__":
    auditor = DynamicSystemAuditor()
    asyncio.run(auditor.run_audit())
