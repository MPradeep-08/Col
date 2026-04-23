from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import AuditLog, User
from app.dependencies import require_role
from typing import List

router = APIRouter(tags=["audit"])

@router.get("/logs", dependencies=[Depends(require_role(["admin"]))])
async def get_audit_logs_alt(limit: int = 100, db: AsyncSession = Depends(get_db)):
    """Returns recent audit logs at /logs path (admin only)."""
    result = await db.execute(
        select(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    return result.scalars().all()

@router.get("/", dependencies=[Depends(require_role(["admin"]))])
async def get_audit_logs(limit: int = 100, db: AsyncSession = Depends(get_db)):
    """Returns recent audit logs (admin only)."""
    result = await db.execute(
        select(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    return result.scalars().all()
