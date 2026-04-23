from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy.pool import StaticPool
from sqlalchemy import text
from fastapi import HTTPException
from app.config import settings
import logging

logger = logging.getLogger(__name__)

# Base Model
Base = declarative_base()

# Configure engine based on prefix
DATABASE_URL = settings.DATABASE_URL or "sqlite+aiosqlite:///./hr_system.db"

# Engine configuration for both SQLite (aiosqlite) and PostgreSQL (asyncpg)
engine_args = {
    "echo": False,
}

if not DATABASE_URL.startswith("sqlite"):
    engine_args["pool_size"] = 15
    engine_args["max_overflow"] = 10
    engine_args["connect_args"] = {"command_timeout": 5.0}

# SQLite specific optimization for async
if DATABASE_URL.startswith("sqlite"):
    engine_args["connect_args"] = {"check_same_thread": False}
    # StaticPool is safer for in-memory or small SQLite async workloads
    # engine_args["poolclass"] = StaticPool

async_engine = create_async_engine(DATABASE_URL, **engine_args)

# Create Async Session Factory
AsyncSessionLocal = async_sessionmaker(
    bind=async_engine, 
    class_=AsyncSession, 
    expire_on_commit=False,
    autoflush=False
)

async def init_db():
    """Initializes the database by creating all tables asynchronously."""
    try:
        async with async_engine.begin() as conn:
            # For development, you might want to uncomment this to clear DB
            # await conn.run_sync(Base.metadata.drop_all)
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
        # Note: Do not raise in production if you use Alembic migrations, 
        # but for this dev-to-prod project we use create_all as requested.

async def get_db():
    """Dependency for obtaining an async database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except HTTPException:
            # Let FastAPI handle HTTP exceptions normally without logging them as DB errors
            raise
        except Exception as e:
            logger.error(f"Database session error: {e}")
            await session.rollback()
            raise
        finally:
            await session.close()
