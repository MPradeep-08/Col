from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, func, and_
from app.database import get_db
from app.models import Job, User, Application
from app.dependencies import require_role, get_current_user
from app.schemas import JobCreate, JobResponse
from app.core.responses import success_response, error_response
from typing import List
from html import escape
import re

router = APIRouter(tags=["jobs"])

@router.get("")
async def list_jobs(db: AsyncSession = Depends(get_db)):
    """Returns all open jobs list."""
    result = await db.execute(select(Job).where(Job.status == "open"))
    return success_response(data=result.scalars().all())

@router.get("/{job_id}")
async def get_job(job_id: int, db: AsyncSession = Depends(get_db)):
    """Returns single job details."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return success_response(data=job)

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_job(
    payload: JobCreate, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(require_role(["hr", "admin"]))
):
    """Creates new job posting."""
    # TITLE UNIQUE: No duplicate job titles for same department → 400
    title_exists = (await db.execute(
        select(Job).where(and_(Job.title == payload.title, Job.department == payload.department))
    )).scalar_one_or_none()
    if title_exists:
        raise HTTPException(status_code=400, detail="A job with this title already exists in this department")

    # SALARY VALIDATION: must contain numbers → 400
    if not any(char.isdigit() for char in payload.salary_range):
        raise HTTPException(status_code=400, detail="Please provide a valid salary range containing numbers")

    # MAX OPEN JOBS: If more than 50 open jobs exist → 400
    open_jobs_count = (await db.execute(
        select(func.count(Job.id)).where(Job.status == "open")
    )).scalar()
    if open_jobs_count >= 50:
        raise HTTPException(status_code=400, detail="Maximum open job limit reached. Please close some positions first.")

    job = Job(
        title=escape(payload.title),
        description=escape(payload.description),
        requirements=escape(payload.requirements),
        department=escape(payload.department),
        location=escape(payload.location),
        salary_range=escape(payload.salary_range),
        created_by=current_user.id
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return success_response(data=job, message="Job created successfully")

@router.put("/{job_id}")
async def update_job(
    job_id: int, 
    payload: JobCreate, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(require_role(["hr", "admin"]))
):
    """Updates job posting."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # SALARY VALIDATION: must contain numbers → 400
    if not any(char.isdigit() for char in payload.salary_range):
        raise HTTPException(status_code=400, detail="Please provide a valid salary range containing numbers")

    job.title = escape(payload.title)
    job.description = escape(payload.description)
    job.requirements = escape(payload.requirements)
    job.department = escape(payload.department)
    job.location = escape(payload.location)
    job.salary_range = escape(payload.salary_range)
    
    await db.commit()
    await db.refresh(job)
    return success_response(data=job, message="Job updated successfully")

@router.get("/export/csv", dependencies=[Depends(require_role(["admin", "hr"]))])
async def export_jobs_csv(db: AsyncSession = Depends(get_db)):
    """Exports all jobs to a CSV file."""
    import csv, io
    from fastapi.responses import StreamingResponse
    
    result = await db.execute(select(Job))
    jobs = result.scalars().all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Title", "Department", "Location", "Salary", "Status", "Created"])
    
    for j in jobs:
        writer.writerow([j.id, j.title, j.department, j.location, j.salary_range, j.status, j.created_at])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=jobs.csv"}
    )

@router.delete("/{job_id}")
async def delete_job(
    job_id: int, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(require_role(["hr", "admin"]))
):
    """Deletes job posting."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # ACTIVE APPLICATIONS CHECK: If job has applications with status 'reviewing' or 'accepted' → 400
    active_apps = (await db.execute(
        select(func.count(Application.id))
        .where(and_(Application.job_id == job_id, Application.status.in_(['reviewing', 'accepted'])))
    )).scalar()
    if active_apps > 0:
        raise HTTPException(
            status_code=400, 
            detail="Cannot delete job with active candidate reviews. Please reject or complete all applications first."
        )

    await db.delete(job)
    await db.commit()
    return {"message": "Job deleted"}
