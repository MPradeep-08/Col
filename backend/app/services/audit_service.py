# Service layer for managing system audit logs.
import json
from sqlalchemy.orm import Session
from app.models import AuditLog

class AuditService:
    @staticmethod
    def log_action(db: Session, user_id: int, action: str, target_type: str, target_id: int = None, details: str = None):
        """Creates a persistent audit log entry."""
        log_entry = AuditLog(
            user_id=user_id,
            action=action,
            target_type=target_type,
            target_id=target_id,
            details=details
        )
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        return log_entry
