import time
import asyncio
import logging
from enum import Enum
from typing import Callable, Any, Awaitable

logger = logging.getLogger("hr_resilience")

class CircuitState(Enum):
    CLOSED = "CLOSED"
    OPEN = "OPEN"
    HALF_OPEN = "HALF_OPEN"

class CircuitBreaker:
    def __init__(self, name: str, failure_threshold: int = 5, recovery_timeout: float = 30.0):
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.state = CircuitState.CLOSED
        self.failures = 0
        self.last_failure_time = 0

    async def call(self, func: Callable[..., Awaitable[Any]], *args, **kwargs) -> Any:
        if self.state == CircuitState.OPEN:
            if time.time() - self.last_failure_time > self.recovery_timeout:
                self.state = CircuitState.HALF_OPEN
                logger.info(f"Circuit Breaker [{self.name}] moving to HALF_OPEN")
            else:
                raise Exception(f"Circuit Breaker [{self.name}] is OPEN. Fallback triggered.")

        try:
            result = await func(*args, **kwargs)
            
            if self.state == CircuitState.HALF_OPEN:
                logger.info(f"Circuit Breaker [{self.name}] restored to CLOSED")
                self.state = CircuitState.CLOSED
                self.failures = 0
            
            return result
        except Exception as e:
            self.failures += 1
            self.last_failure_time = time.time()
            logger.error(f"Circuit Breaker [{self.name}] failure {self.failures}: {e}")
            
            if self.failures >= self.failure_threshold:
                self.state = CircuitState.OPEN
                logger.error(f"Circuit Breaker [{self.name}] moving to OPEN! Traffic redirected to fallback.")
            
            raise e

# Concurrency Limiter (Backpressure)
class ConcurrencyLimiter:
    def __init__(self, limit: int):
        self.semaphore = asyncio.Semaphore(limit)

    async def run(self, func: Callable[..., Awaitable[Any]], *args, **kwargs) -> Any:
        async with self.semaphore:
            return await func(*args, **kwargs)

# Global Instance for Redis
redis_cb = CircuitBreaker("redis", failure_threshold=3, recovery_timeout=10.0)
# Global instance for DB stabilization
db_limiter = ConcurrencyLimiter(limit=40)
