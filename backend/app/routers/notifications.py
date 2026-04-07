from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.database import get_db
from app.models import Notification, User
from app.dependencies import get_current_user
from app.schemas import NotificationResponse
from app.utils import logger
from typing import List

router = APIRouter(tags=["notifications"])

@router.get("", response_model=List[NotificationResponse])
async def get_notifications(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Returns notifications for current user."""
    try:
        result = await db.execute(
            select(Notification)
            .where(Notification.user_id == current_user.id)
            .order_by(Notification.created_at.desc())
        )
        return result.scalars().all()
    except Exception as e:
        logger.error(f"Error fetching notifications: {e}")
        return []

@router.post("/mark-read/{notif_id}")
async def mark_notification_read(notif_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Marks single notification as read."""
    await db.execute(
        update(Notification)
        .where(Notification.id == notif_id)
        .where(Notification.user_id == current_user.id)
        .values(is_read=True)
    )
    return {"message": "Notification marked as read"}

@router.post("/mark-all-read")
async def mark_all_read(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Marks all as read for current user."""
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id)
        .values(is_read=True)
    )
    return {"message": "All notifications marked as read"}

async def create_notification(db: AsyncSession, user_id: int, title: str, message: str):
    """Helper function to create a notification."""
    notification = Notification(user_id=user_id, title=title, message=message)
    db.add(notification)
    await db.flush()
    return notification
