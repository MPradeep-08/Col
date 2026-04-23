import asyncio
import httpx
import time

BASE_URL = "http://127.0.0.1:8000/api"

async def stress_rate_limit():
    print("[ATTACK] Stressing Rate Limiter with 400 registrations (limited concurrency)...")
    # Increase pool size to avoid client-side timeout
    limits = httpx.Limits(max_connections=100, max_keepalive_connections=20)
    async with httpx.AsyncClient(limits=limits, timeout=30.0) as client:
        # Send in batches of 50
        all_results = []
        for i in range(8):
            tasks = [client.post(f"{BASE_URL}/auth/register", json={
                "email": f"rate_{i}_{j}@test.com",
                "password": "PassWord123!",
                "full_name": "Rate Tester",
                "role": "candidate"
            }) for j in range(50)]
            results = await asyncio.gather(*tasks)
            all_results.extend(results)
            print(f" -> Batch {i+1} complete.")
        
        status_429 = [r for r in results if r.status_code == 429]
        status_201 = [r for r in results if r.status_code == 201]
        
        print(f" -> Final Results: 201 Created: {len(status_201)} | 429 Too Many: {len(status_429)}")
        if len(status_201) > 300:
            print("!!! VULNERABILITY: Rate limiter bypassed!")
        else:
            print(" -> Rate limiter engaged correctly.")

if __name__ == "__main__":
    asyncio.run(stress_rate_limit())
