import asyncio
import httpx
import time
import statistics

BASE_URL = "http://127.0.0.1:8000/api"
HEALTH_URL = "http://127.0.0.1:8000/health"
THREADS = 60
DURATION = 20 # seconds

async def get_admin_token():
    async with httpx.AsyncClient() as client:
        res = await client.post(f"{BASE_URL}/auth/login", json={"email": "test_admin@test.com", "password": "PassWord123!"})
        return res.cookies.get("access_token")

async def worker(token):
    latencies = []
    end_time = time.time() + DURATION
    
    async with httpx.AsyncClient(timeout=15.0) as client:
        while time.time() < end_time:
            t0 = time.perf_counter()
            try:
                r = await client.get(f"{BASE_URL}/admin/analytics", cookies={"access_token": token})
                if r.status_code == 200:
                    latencies.append(time.perf_counter() - t0)
            except Exception:
                pass
            await asyncio.sleep(0.01)
            
    return latencies

async def run_chaos():
    token = await get_admin_token()
    if not token:
        print("Failed to get admin token. Exiting.")
        return

    print(f"Starting Highly Convergent Chaos Test: {THREADS} workers. DURATION: {DURATION}s")
    tasks = [worker(token) for i in range(THREADS)]
    results = await asyncio.gather(*tasks)
    
    all_latencies = [l for r in results for l in r]
    
    if all_latencies:
        print("="*60)
        print("           EXTREME HARDENING RESULTS")
        print("="*60)
        print(f"Total Combined Traffic: {len(all_latencies)} requests")
        print(f"P50 Latency:           {statistics.median(all_latencies)*1000:.2f} ms")
        print(f"P95 Latency:           {statistics.quantiles(all_latencies, n=20)[18]*1000:.2f} ms")
        print(f"P99 Latency:           {statistics.quantiles(all_latencies, n=100)[98]*1000:.2f} ms")
        
        # Check Health
        async with httpx.AsyncClient() as client:
            h = await client.get(HEALTH_URL)
            print(f"Resilience Health Signature: {h.json()}")
        print("="*60)

if __name__ == "__main__":
    asyncio.run(run_chaos())
