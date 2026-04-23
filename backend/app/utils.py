import os
from typing import Optional
import logging
import json
import uuid
from logging.handlers import RotatingFileHandler
import time
from datetime import datetime, timezone
from passlib.context import CryptContext
from pydantic_settings import BaseSettings
from fastapi import Request, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import User, Notification, AuditLog

async def log_audit(db: AsyncSession, user_id: Optional[int], action: str, target_type: str, target_id: Optional[int] = None, details: Optional[str] = None):
    """
    Records an action in the audit logs.
    """
    log = AuditLog(
        user_id=user_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        details=details,
        created_at=datetime.now(timezone.utc).replace(tzinfo=None)
    )
    db.add(log)
    await db.flush()
    return log

async def notify(db: AsyncSession, user_id: int, title: str, message: str):
    """
    Simulates email/notification system. 
    Stores in DB and logs for visibility.
    """
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        created_at=datetime.now(timezone.utc).replace(tzinfo=None)
    )
    db.add(notification)
    # logger.info(f"NOTIFICATION [User:{user_id}]: {title} - {message}")
    await db.flush()
    return notification

RATE_LIMIT_STORAGE = {}

def rate_limit(max_requests: int, window: int = 60):
    def dependency(request: Request):
        client_ip = request.client.host if request.client else "unknown"
        key = f"{client_ip}:{request.url.path}"
        current_time = time.time()
        
        if key not in RATE_LIMIT_STORAGE:
            RATE_LIMIT_STORAGE[key] = []
        
        RATE_LIMIT_STORAGE[key] = [req_time for req_time in RATE_LIMIT_STORAGE[key] if current_time - req_time < window]
        
        if len(RATE_LIMIT_STORAGE[key]) >= max_requests:
            raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
            
        RATE_LIMIT_STORAGE[key].append(current_time)
        return True
    return dependency

class JsonFormatter(logging.Formatter):
    def format(self, record):
        log_record = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "name": record.name,
            "message": record.getMessage(),
            "request_id": getattr(record, "request_id", "none")
        }
        if record.exc_info:
            log_record["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_record)

# Standardized Production Logging (Phase 7 & 9)
LOG_DIR = "logs"
os.makedirs(LOG_DIR, exist_ok=True)
LOG_FILE = os.path.join(LOG_DIR, "system.log")

logger = logging.getLogger("hr_system")
logger.setLevel(logging.INFO)

# Rotating File Handler: Max 5MB, 3 backups (Phase 9 requirement)
file_handler = RotatingFileHandler(LOG_FILE, maxBytes=5000000, backupCount=3)
file_handler.setFormatter(JsonFormatter())
logger.addHandler(file_handler)

# Console handler for development
console_handler = logging.StreamHandler()
console_handler.setFormatter(logging.Formatter('%(asctime)s | %(levelname)s | %(name)s | %(message)s'))
logger.addHandler(console_handler)

# Configuration import
from app.config import settings
