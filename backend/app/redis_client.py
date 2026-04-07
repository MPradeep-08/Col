import redis.asyncio as redis
from app.config import settings
from app.utils import logger

redis_client = None

async def init_redis():
    global redis_client
    try:
        redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
        # Test connection
        await redis_client.ping()
        logger.info(f"Connected to Redis at {settings.REDIS_URL}")
    except Exception as e:
        logger.error(f"Failed to connect to Redis: {e}")
        # In case of failure, we might want to continue without Redis (offline mode)
        # but for production, this should be a fatal error.
        redis_client = None

async def close_redis():
    if redis_client:
        await redis_client.close()

async def get_redis():
    if not redis_client:
        await init_redis()
    return redis_client
