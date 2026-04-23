import os
import time
import json
import asyncio
import logging
import uuid
from typing import Any, Optional, Callable, Awaitable, Set
from app.core.resilience import redis_cb

logger = logging.getLogger("hr_cache")

# Distributed-Caching Interface
REDIS_URL = os.getenv("REDIS_URL")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")
REDIS_TIMEOUT = 0.5 # Strict 500ms limit for cache ops
redis_client = None

if REDIS_URL:
    try:
        from redis import asyncio as aioredis
        redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)
        logger.info("Distributed Redis cache enabled.")
    except (ImportError, AttributeError):
        logger.warning("Redis async sub-module not found. Falling back to in-memory.")
elif ENVIRONMENT == "production":
    logger.error("CRITICAL: Production environment detected WITHOUT Redis! Shared state will DESYNC.")

# Stores
_store = {}
_local_locks = {}
_refresh_tasks: Set[str] = set()

# Metrics
_metrics = {
    "hits": 0,
    "misses": 0,
    "stale_hits": 0,
    "invalidations": 0,
    "db_saves": 0,
    "lock_contentions": 0,
    "redis_failures": 0,
    "redis_latency_avg": 0.0
}

async def _wrapped_redis(func_name: str, *args, **kwargs):
    """Internal helper to call Redis with Circuit Breaker and Timeout."""
    global _metrics
    if not redis_client:
        return None
    
    start = time.perf_counter()
    try:
        # Wrap the redis call in a timeout and circuit breaker
        func = getattr(redis_client, func_name)
        result = await asyncio.wait_for(
            redis_cb.call(func, *args, **kwargs),
            timeout=REDIS_TIMEOUT
        )
        latency = time.perf_counter() - start
        _metrics["redis_latency_avg"] = (_metrics["redis_latency_avg"] + latency) / 2
        return result
    except Exception as e:
        _metrics["redis_failures"] += 1
        logger.warning(f"Redis fallback triggered for {func_name}: {e}")
        return None

async def get_cache_record(key: str) -> Optional[dict]:
    # 1. Try Redis
    val = await _wrapped_redis("get", key)
    if val:
        return json.loads(val)
    # 2. Local fallback
    return _store.get(key)

async def set_cache_record(key: str, value: Any, ttl: float, stale_ttl: float):
    now = time.time()
    record = {
        "value": value,
        "expires": now + ttl,
        "stale_at": now + stale_ttl
    }
    # Persistence
    await _wrapped_redis("setex", key, int(ttl) or 10, json.dumps(record))
    _store[key] = record

async def acquire_distributed_lock(lock_key: str, timeout: int = 5) -> Optional[str]:
    unique_id = str(uuid.uuid4())
    # Try Redis
    acquired = await _wrapped_redis("set", lock_key, unique_id, nx=True, ex=timeout)
    if acquired:
        return unique_id
        
    # Local fallback Lock Coalescing
    if lock_key not in _local_locks:
        _local_locks[lock_key] = asyncio.Lock()
    
    if not _local_locks[lock_key].locked():
        try:
            # We don't want to wait forever for local lock either
            await asyncio.wait_for(_local_locks[lock_key].acquire(), timeout=1.0)
            return unique_id
        except asyncio.TimeoutError:
            pass
            
    return None

async def release_distributed_lock(lock_key: str, identifier: str):
    if redis_client:
        script = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end"
        await _wrapped_redis("eval", script, 1, lock_key, identifier)
    
    if lock_key in _local_locks and _local_locks[lock_key].locked():
        _local_locks[lock_key].release()

async def get_or_set(
    key: str, 
    creator: Callable[[], Awaitable[Any]], 
    ttl: float = 60.0, 
    stale_ttl: float = 5.0
) -> Any:
    global _metrics
    lock_key = f"lock:{key}"
    
    # 1. Immediate Read
    record = await get_cache_record(key)
    now = time.time()
    
    if record:
        if now < record["stale_at"]:
            _metrics["hits"] += 1
            return record["value"]
        
        if now < record["expires"]:
            # Stale-While-Revalidate: Return fast, refresh in background
            if key not in _refresh_tasks:
                _metrics["stale_hits"] += 1
                asyncio.create_task(refresh_cache_in_background(key, lock_key, creator, ttl, stale_ttl))
            return record["value"]
            
    # 2. Full Miss / Hard Expiry -> Single-Flight Rebuild
    _metrics["misses"] += 1
    
    # Fast-acquire attempt
    lock_id = await acquire_distributed_lock(lock_key, timeout=5)
    if not lock_id:
        # CONCURRENCY PRESSURE: Lock held by someone else. 
        # Instead of blocking, do one last check for stale data (graceful degradation)
        _metrics["lock_contentions"] += 1
        if record:
            logger.info(f"Lock contention for {key}. Serving stale fallback.")
            return record["value"]
        
        # Absolute miss: Wait briefly for the lock-holder to finish
        await asyncio.sleep(0.3)
        record = await get_cache_record(key)
        if record: return record["value"]
        
        # Final safety: Call creator (potential minor stampede but keeps site alive)
        return await creator()

    try:
        # Double check inside lock
        record = await get_cache_record(key)
        if record and now < record["stale_at"]:
            return record["value"]
            
        logger.info(f"Hard Cache Miss for '{key}'. Global Refreshing...")
        _metrics["db_saves"] += 1
        data = await creator()
        await set_cache_record(key, data, ttl, stale_ttl)
        return data
    finally:
        await release_distributed_lock(lock_key, lock_id)

async def refresh_cache_in_background(key, lock_key, creator, ttl, stale_ttl):
    if key in _refresh_tasks: return
    _refresh_tasks.add(key)
    try:
        # 10s max for background refresh
        await asyncio.wait_for(do_refresh(key, lock_key, creator, ttl, stale_ttl), timeout=10.0)
    except Exception as e:
        logger.error(f"Background refresh task failed for {key}: {e}")
    finally:
        _refresh_tasks.discard(key)

async def do_refresh(key, lock_key, creator, ttl, stale_ttl):
    lock_id = await acquire_distributed_lock(lock_key, timeout=10)
    if not lock_id: return
    try:
        # Re-check stale_at
        record = await get_cache_record(key)
        if record and time.time() < record["stale_at"]: return
        
        data = await creator()
        await set_cache_record(key, data, ttl, stale_ttl)
    finally:
        await release_distributed_lock(lock_key, lock_id)

async def invalidate_cache(key: str):
    global _metrics
    _metrics["invalidations"] += 1
    await _wrapped_redis("delete", key)
    if key in _store:
        del _store[key]

def get_metrics():
    hits = _metrics["hits"] + _metrics["stale_hits"]
    misses = _metrics["misses"]
    total = hits + misses
    reduction = (hits / total * 100) if total > 0 else 0
    return {
        **_metrics,
        "hit_ratio": f"{reduction:.2f}%",
        "reduction_percentage": f"{reduction:.2f}%"
    }
