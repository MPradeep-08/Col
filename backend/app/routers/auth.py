from fastapi import APIRouter, Depends, HTTPException, status, Response, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import User, AuditLog
from app.schemas import RegisterRequest, LoginRequest, TokenResponse, UserResponse
from app.utils import logger, log_audit
from app.config import settings
from app.core.security import (
    get_password_hash, 
    verify_password, 
    create_access_token, 
    create_refresh_token, 
    verify_token,
    get_current_user
)
from app.core.cache import invalidate_cache
from jose import jwt, JWTError
from datetime import datetime, timedelta
from typing import Optional
import json

from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", status_code=status.HTTP_201_CREATED)
@limiter.limit("300/minute")
async def register(request: Request, payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """Registers a new user (Candidate or HR)."""
    # 1. Existence check
    existing_user = await db.execute(select(User).where(User.email == payload.email))
    if existing_user.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # 2. Block disposable emails (Optional but helpful)
    disposable = ["mailinator.com", "yopmail.com", "tempmail.com"]
    if payload.email.split("@")[-1] in disposable:
        raise HTTPException(status_code=400, detail="Disposable emails not allowed")

    # 3. Create User
    # HR users are inactive by default (awaiting admin approval)
    new_user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=await get_password_hash(payload.password),
        role=payload.role,
        is_active=True if payload.role == "candidate" else False # HR needs manual approval
    )
    
    db.add(new_user)
    
    await db.flush() # Ensure new_user.id is populated
    await log_audit(db, new_user.id, "REGISTER", "user", new_user.id, f"Role: {payload.role}")
    
    try:
        await db.commit()
        # Invalidate analytics buffer to ensure strict dashboard consistency
        await invalidate_cache("system_analytics")
    except Exception as e:
        await db.rollback()
        logger.error(f"Registration failed: {e}")
        raise HTTPException(status_code=500, detail="Registration failed")
        
    return {"message": "Registration successful", "user_id": new_user.id}

@router.post("/login")
async def login(payload: LoginRequest, response: Response, db: AsyncSession = Depends(get_db)):
    """Authenticates user and sets HTTP-only cookies."""
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()
    
    if not user or not await verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account pending approval or disabled")
        
    # MFA Check (TBD in Service layer)
    if user.mfa_enabled:
        return {"mfa_required": True, "user_id": user.id}

    # Generate Tokens
    access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
    refresh_token = create_refresh_token(data={"sub": str(user.id)})
    
    # Set Cookies
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.ENVIRONMENT == "production",
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=settings.ENVIRONMENT == "production",
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600
    )
    
    await log_audit(db, user.id, "LOGIN", "user", user.id, "User logged in")
    await db.commit()
    
    return {
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role,
            "full_name": user.full_name
        }
    }

@router.post("/refresh")
async def refresh(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    """Reissues access token using a valid refresh token."""
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token missing")
        
    try:
        payload = jwt.decode(refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
            
        user_id = payload.get("sub")
        user = await db.get(User, int(user_id))
        
        if not user or not user.is_active:
            raise HTTPException(status_code=401, detail="User not found or inactive")
            
        # New Access Token
        access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=settings.ENVIRONMENT == "production",
            samesite="lax",
            max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )
        return {"status": "success"}
    except Exception:
        raise HTTPException(status_code=401, detail="Session expired")

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Returns basic profile of current user."""
    return current_user

@router.post("/logout")
async def logout(response: Response, request: Request, db: AsyncSession = Depends(get_db)):
    """Clears auth cookies and logs the action if user is authenticated."""
    access_token = request.cookies.get("access_token")
    if access_token:
        try:
            user = await get_current_user(access_token, db)
            if user:
                await log_audit(db, user.id, "LOGOUT", "user", user.id, "User logged out")
                await db.commit()
        except Exception:
            pass # Ignore errors during audit logging for logout
            
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"message": "Logged out"}

@router.post("/reset-password-request")
async def reset_password_request(payload: dict, db: AsyncSession = Depends(get_db)):
    """Handles password reset request. In a real app, this sends an email."""
    email = payload.get("email")
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    
    if not user:
        # Return success even if email not found to prevent user enumeration
        return {"message": "Recovery protocol initiated. Check email if registered."}
        
    import secrets
    token = secrets.token_urlsafe(32)
    # Store token in DB (omitting full persistence logic for brevity, but model exists)
    from app.models import PasswordResetToken
    reset_record = PasswordResetToken(
        user_id=user.id,
        token_hash=token, # In real app, hash this
        expires_at=datetime.utcnow() + timedelta(hours=1)
    )
    db.add(reset_record)
    await log_audit(db, user.id, "PWD_RESET_REQ", "user", user.id, "Password reset link generated")
    await db.commit()
    
    logger.info(f"PASSWORD RESET TOKEN FOR {email}: {token}")
    return {"message": "Recovery link dispatched."}

@router.post("/reset-password-confirm")
async def reset_password_confirm(payload: dict, db: AsyncSession = Depends(get_db)):
    """Confirms password reset using token."""
    token = payload.get("token")
    new_password = payload.get("new_password")
    
    from app.models import PasswordResetToken
    result = await db.execute(
        select(PasswordResetToken, User)
        .join(User, PasswordResetToken.user_id == User.id)
        .where(PasswordResetToken.token_hash == token, PasswordResetToken.used_at == None)
    )
    record = result.first()
    if not record or record.PasswordResetToken.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Recovery link expired or invalid.")
        
    reset_token, user = record
    user.hashed_password = await get_password_hash(new_password)
    reset_token.used_at = datetime.utcnow()
    
    await log_audit(db, user.id, "PWD_RESET_CONFIRM", "user", user.id, "Password successfully reset")
    await db.commit()
    return {"message": "Credentials updated successfully."}
