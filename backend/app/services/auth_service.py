from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import User
from app.utils import logger
from app.exceptions import AuthenticationError
from app.core.security import verify_password

class AuthService:
    @staticmethod
    def login(db: Session, email: str, password: str):
        user = db.query(User).filter(User.email == email).first()
        
        if not user:
            logger.warning(f"Login attempt for non-existent user: {email}")
            raise AuthenticationError("Invalid email or password")

        # Check Lockout
        if user.lockout_until and user.lockout_until > datetime.utcnow():
            logger.warning(f"Login attempt for locked account: {email}")
            raise AuthenticationError(f"Account locked. Try again after {user.lockout_until}")

        if not verify_password(password, user.password_hash):
            user.login_attempts += 1
            if user.login_attempts >= 5:
                user.lockout_until = datetime.utcnow() + timedelta(minutes=15)
                logger.warning(f"Account locked due to brute force: {email}")
            db.commit()
            raise AuthenticationError("Invalid email or password")

        # Success - Reset attempts
        user.login_attempts = 0
        user.lockout_until = None
        db.commit()
        
        return {
            "user_id": user.id,
            "email": user.email,
            "role": user.role,
            "name": user.name,
            "mfa_enabled": bool(user.mfa_enabled)
        }
