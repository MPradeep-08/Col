from datetime import datetime, timedelta
from typing import Optional, List
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import asyncio
from app.config import settings
from app.database import get_db
from app.models import User
import logging

logger = logging.getLogger(__name__)

# Passlib/Bcrypt 4.0 compatibility hack
try:
    import passlib.handlers.bcrypt
    import bcrypt
    if not hasattr(bcrypt, "__about__"):
        class MockAbout:
            __version__ = getattr(bcrypt, "__version__", "4.0.0")
        bcrypt.__about__ = MockAbout()
    passlib.handlers.bcrypt._BcryptCommon._finalize_backend_mixin = classmethod(lambda cls, name, dryrun: True)
except Exception:
    pass

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plain password against a hashed one async."""
    try:
        return await asyncio.to_thread(pwd_context.verify, plain_password, hashed_password)
    except Exception:
        return False

async def get_password_hash(password: str) -> str:
    """Hashes a password for storage async."""
    return await asyncio.to_thread(pwd_context.hash, password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Creates a JWT access token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_refresh_token(data: dict) -> str:
    """Creates a JWT refresh token."""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def verify_token(token: str) -> dict:
    """Decodes and verifies a JWT token. Returns payload or raises 401."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )

def decode_token(token: str) -> Optional[dict]:
    """Decodes a JWT token without raising exceptions. Returns None on failure."""
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        return None

async def get_current_user(request: Request, db: AsyncSession = Depends(get_db)) -> User:
    """
    Dependency to get the currently authenticated user from cookies.
    Reads 'access_token' from HTTP-only cookie.
    """
    token = request.cookies.get("access_token")
    if not token:
        # Check Authorization header as fallback for development/API testing
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated"
            )
            
    try:
        payload = verify_token(token)
        user_id: str = str(payload.get("sub"))
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
    except Exception:
        raise HTTPException(status_code=401, detail="Could not validate credentials")
        
    result = await db.get(User, int(user_id))
    if not result:
        raise HTTPException(status_code=401, detail="User not found")
        
    if not result.is_active:
        raise HTTPException(status_code=403, detail="User account is inactive")
        
    return result

def require_role(*roles: str):
    """
    Role-based dependency. Admin always bypasses role checks.
    Usage: user = Depends(require_role("hr", "manager"))
    """
    async def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role == "admin":
            return current_user
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, 
                detail=f"Resource requires role(s): {', '.join(roles)}"
            )
        return current_user
    return role_checker
