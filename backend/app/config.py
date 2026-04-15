import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv

load_dotenv()

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    ENVIRONMENT: str = "development"
    APP_VERSION: str = "1.0.0-production"
    DATABASE_URL: str = "sqlite+aiosqlite:///./hr_system.db"
    REDIS_URL: str = "redis://localhost:6373"
    SECRET_KEY: str = "75e609e25a6b6a37a50e7c1765682668483ca88ea29ce03b46c97bea79e5eb95"
    
    FRONTEND_URL: str = "http://localhost:5173"
    
    # Feature Flags
    ENABLE_AI: bool = True
    ENABLE_REDIS: bool = False
    ENABLE_SUPABASE: bool = False
    DEBUG: bool = True

    # AI Settings
    AI_PROVIDER: str = "groq" # groq or openai
    AI_API_KEY: str = ""
    AI_MODEL: str = "llama-3.3-70b-versatile" # Default for Groq
    GROQ_API_KEY: str = "" # Backwards compatibility
    
    ADMIN_EMAIL: str = "admin@hr.com"
    ADMIN_PASSWORD: str = "Admin123!"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:5174"

    # SMTP Settings
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASS: str = ""
    SMTP_FROM: str = "hr-system@hr.com"

    # Supabase Settings
    SUPABASE_URL: str = ""
    SUPABASE_KEY: str = ""
    SUPABASE_BUCKET: str = "resumes"

settings = Settings()

# Fatal startup validation
if not settings.SECRET_KEY or settings.SECRET_KEY == "supersecretkey_please_change_in_prod":
    # Fallback to os.getenv if Pydantic didn't pick it up
    env_secret = os.getenv("SECRET_KEY")
    if env_secret and env_secret != "supersecretkey_please_change_in_prod":
        settings.SECRET_KEY = env_secret
    else:
        raise RuntimeError("FATAL: SECRET_KEY is missing or insecure. System startup aborted.")

if settings.ENVIRONMENT == "production" and not settings.DATABASE_URL.startswith("postgresql"):
    # More robust check for production DB
    if not os.getenv("DATABASE_URL"):
        raise RuntimeError("FATAL: DATABASE_URL must be set in production environment.")
