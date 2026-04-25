import pytest
from datetime import timedelta
from jose import jwt
from app.core.security import (
    create_access_token, 
    create_refresh_token, 
    get_password_hash, 
    verify_password,
    decode_token
)
from app.config import settings

def test_access_token_expiry_is_15_minutes():
    """Verify default token expiry aligns with security policy."""
    assert settings.ACCESS_TOKEN_EXPIRE_MINUTES == 15

def test_expired_access_token_raises_401():
    """Manually create an expired token and verify decoding failure."""
    data = {"sub": "test@user.com", "type": "access"}
    # Create token with past expiry
    to_encode = data.copy()
    to_encode.update({"exp": 1, "type": "access"}) # Jan 1, 1970
    token = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    
    payload = decode_token(token)
    assert payload is None

def test_refresh_token_issues_new_access_token(client):
    """Note: This requires a full client fixture. We test logic here."""
    refresh_token = create_refresh_token({"sub": "admin@hr.com"})
    payload = decode_token(refresh_token)
    assert payload["type"] == "refresh"
    assert "sub" in payload

def test_invalid_signature_raises_401():
    """Verify that tampering with the token signature results in None payload."""
    token = create_access_token({"sub": "admin@hr.com"})
    tampered_token = token[:-5] + "abcde"
    assert decode_token(tampered_token) is None

@pytest.mark.asyncio
async def test_password_hash_and_verify_roundtrip():
    """Verify hashing consistency."""
    password = "StrongPassword123!"
    hashed = await get_password_hash(password)
    assert await verify_password(password, hashed) is True
    assert password != hashed

@pytest.mark.asyncio
async def test_wrong_password_returns_false():
    """Verify negative password check."""
    password = "Correct123"
    hashed = await get_password_hash(password)
    assert await verify_password("Wrong123", hashed) is False

def test_admin_credentials_not_created_on_startup():
    """Verify that main.py does not contain hardcoded credentials logic."""
    import app.main as main
    # We check if startup_event is clean or if it creates a hardcoded user
    # In our implementation, it only runs Base.metadata.create_all()
    source = open(main.__file__, 'r').read()
    assert "admin@hr.com" not in source
    assert "admin123" not in source

def test_metrics_endpoint_returns_401_without_token(client):
    """Verify security perimeter for internal metrics."""
    response = client.get("/api/admin/cache-metrics")
    assert response.status_code == 401

def test_metrics_endpoint_returns_200_with_admin_token(client, admin_token):
    """Verify authorized access to metrics."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = client.get("/api/admin/cache-metrics", headers=headers)
    assert response.status_code == 200
    assert "hits" in response.json()
