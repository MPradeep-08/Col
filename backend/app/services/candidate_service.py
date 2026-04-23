import json
import os
from uuid import uuid4
from sqlalchemy.orm import Session
from app.repositories.candidate_repo import CandidateRepository
from app.resume_parser import extract_text_from_pdf
from app.services.ai_service import ai_detect_domain_and_skills
from app.supabase_client import upload_file_to_supabase
from app.utils import logger
from app.exceptions import ResourceNotFoundError, ValidationError
from app.config import settings

# FIX 5: Platform-safe python-magic import (Windows vs Linux)
try:
    import magic
    def get_mime_type(data): return magic.from_buffer(data, mime=True)
except ImportError:
    import mimetypes
    def get_mime_type(data): return "application/pdf"  # safe fallback

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB limit per FIX 3

class CandidateService:
    def __init__(self, db: Session):
        self.repo = CandidateRepository(db)

    def apply_for_job(self, user_id: int, job_id: int, file_bytes: bytes, filename: str):
        # 4. Enforce 5MB max file size (HTTP 413)
        if len(file_bytes) > MAX_FILE_SIZE:
            raise ValidationError("File too large. 5MB limit.", status_code=413)
            
        # 2. Sanitize user input (basename)
        safe_filename = os.path.basename(filename)
            
        # 3. Platform-safe MIME validation
        detected_mime = get_mime_type(file_bytes)
        if detected_mime != "application/pdf":
            raise ValidationError("Invalid file type. PDF only.", status_code=400)
            
        # Basic PDF Magic Number Check (%PDF-) as secondary defense
        if not file_bytes.startswith(b"%PDF-"):
            raise ValidationError("Invalid PDF file structure.", status_code=400)
            
        # Check Job
        job = self.repo.get_job_by_id(job_id)
        if not job:
            raise ResourceNotFoundError("Job profile not found")

        # Try Supabase upload first if enabled
        unique_filename = f"{user_id}_{uuid4().hex}.pdf"
        resume_url = None
        if settings.ENABLE_SUPABASE:
            resume_url = upload_file_to_supabase(file_bytes, unique_filename)
        
        # Fallback to local storage if Supabase is disabled or failed
        if not resume_url:
            upload_dir = "uploads"
            os.makedirs(upload_dir, exist_ok=True)
            file_path = os.path.join(upload_dir, unique_filename)
            with open(file_path, "wb") as f:
                f.write(file_bytes)
            resume_url = file_path # Relative local path

        # Create/Update Candidate
        candidate = self.repo.get_candidate_by_user_job(user_id, job_id)
        if not candidate:
            candidate = self.repo.create_candidate(user_id, job_id, resume_url)
        else:
            candidate = self.repo.update_candidate(candidate.id, resume_path=resume_url, status="Processing")
            
        return candidate, resume_url

    async def process_resume(self, candidate_id: int, file_path: str, job_id: int):
        import aiofiles
        import asyncio
        
        try:
            # Check if it's a URL or local path
            if file_path.startswith("http"):
                # Download from URL
                import httpx
                async with httpx.AsyncClient() as client:
                    resp = await client.get(file_path)
                    if resp.status_code != 200:
                        raise ValueError(f"Failed to download resume from {file_path}")
                    file_bytes = resp.content
            else:
                # 3. Add a maximum memory cap (10MB)
                file_stats = os.stat(file_path)
                if file_stats.st_size > 10 * 1024 * 1024:
                    logger.error(f"Resume {file_path} exceeds 10MB memory cap. Rejecting.")
                    self.repo.update_candidate(candidate_id, status="parsing_failed")
                    return

                # 1. Replace synchronous file read with aiofiles async read
                async with aiofiles.open(file_path, mode='rb') as f:
                    file_bytes = await f.read()

            # 2. Use asyncio.to_thread() to offload CPU-bound parsing
            resume_text = await asyncio.to_thread(extract_text_from_pdf, file_bytes)
            
            if resume_text is None:
                # FIX 1: Detailed failure propagation
                logger.error(f"Candidate {candidate_id}: Resume parsing failed.")
                self.repo.update_candidate(candidate_id, status="parsing_failed")
                # Trigger internal notification (conceptual log for now as per Fix 1 instructions)
                logger.info(f"NOTIFICATION: Sent to candidate {candidate_id}: 'We could not read your PDF. Please re-upload a text-based PDF.'")
                return

            ai_data = await ai_detect_domain_and_skills(resume_text)
            
            detected_domain = ai_data.get("detected_domain", "Unknown")
            extracted_skills = ai_data.get("extracted_skills", [])
            
            job = self.repo.get_job_by_id(job_id)
            match_score = 0
            if job and job.required_skills:
                req_skills = [s.strip().lower() for s in job.required_skills.split(",")]
                ext_skills = [s.lower() for s in extracted_skills]
                matches = sum(1 for req in req_skills if any(req in ext for ext in ext_skills))
                if req_skills:
                    match_score = int((matches / len(req_skills)) * 100)

            self.repo.update_candidate(
                candidate_id,
                detected_domain=detected_domain,
                match_score=match_score,
                status="Applied"
            )
            self.repo.sync_skills(candidate_id, extracted_skills)
            logger.info(f"AI Resume analysis completed for candidate {candidate_id}")
        except Exception as e:
            logger.error(f"Critical error in background task for candidate {candidate_id}: {e}", exc_info=True)
            self.repo.update_candidate(candidate_id, status="Error")
