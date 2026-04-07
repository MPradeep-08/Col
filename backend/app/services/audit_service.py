# Service layer for managing system audit logs.
import json
from sqlalchemy.orm import Session
from app.models import AuditLog

class AuditService:
    @staticmethod
    def log_action(db: Session, user_id: int, action: str, target_entity: str, target_id: int = None, metadata: dict = None):
        """Creates a persistent audit log entry."""
        log_entry = AuditLog(
            user_id=user_id,
            action=action,
            target_entity=target_entity,
            target_id=target_id,
            metadata_json=json.dumps(metadata) if metadata else None
        )
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        return log_entry
