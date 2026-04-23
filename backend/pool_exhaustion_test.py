import asyncio
import httpx
import time

BASE_URL = "http://127.0.0.1:8000/api"

async def connection_exhaustion_test():
    print("!!! DEEP-DIVE: DATABASE CONNECTION POOL EXHAUSTION (UNAUTH) !!!")
    
    # We fire more requests than the pool size (pool_size=15, max_overflow=10 = 25 total)
    CONCURRENCY = 100 
    
    async with httpx.AsyncClient(timeout=15.0) as client:
        start_time = time.perf_counter()
        # Hit a route that requires auth but NOT using a real token.
        # This will trigger get_current_user, which acquires a DB session.
        tasks = [client.get(f"{BASE_URL}/admin/users", cookies={"access_token": f"fake_{i}"}) for i in range(CONCURRENCY)]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        duration = time.perf_counter() - start_time
        
        status_401 = [r for r in results if not isinstance(r, Exception) and r.status_code == 401]
        timeouts = [r for r in results if isinstance(r, Exception)]
        
        print(f" -> Load: {CONCURRENCY} unauth requests")
        print(f" -> Duration: {duration:.2f}s")
        print(f" -> Success (401): {len(status_401)}")
        print(f" -> Failures/Timeouts: {len(timeouts)}")
        
        if len(timeouts) > 0:
            print(" !!! VULNERABILITY: Pool exhausted by unauthenticated traffic!")
        else:
            print(" -> Pool handled burst (fast releases).")

if __name__ == "__main__":
    asyncio.run(connection_exhaustion_test())
