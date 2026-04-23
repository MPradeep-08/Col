import asyncio
import httpx
import json
import uuid

BASE_URL = "http://127.0.0.1:8000/api"

async def marianas_audit():
    print("!!! MARIANAS TRENCH AUDIT: DEEPEST PACKET & ALGORITHM ATTACK !!!")
    async with httpx.AsyncClient(timeout=15.0) as client:
        # 1. JWT "None" Algorithm Attack
        print("[1] Deep Security: Attempting 'alg: none' JWT bypass...")
        # Crafting a manually forged token with algorithm set to none
        # (Standard vuln in some libraries)
        none_token = "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxIiwicm9sZSI6ImFkbWluIn0."
        r = await client.get(f"{BASE_URL}/admin/users", cookies={"access_token": none_token})
        print(f" -> Access with alg:none: {r.status_code}")

        # 2. JSON Depth Bomb
        print("[2] Parser Stress: Nested JSON Depth Bomb (50 levels deep)...")
        bomb = {"a": {}}
        curr = bomb["a"]
        for i in range(50):
            curr["a"] = {}
            curr = curr["a"]
        r = await client.post(f"{BASE_URL}/chatbot/message", json={"message": json.dumps(bomb)}, headers={"Content-Type": "application/json"})
        print(f" -> Depth Bomb Payload: {r.status_code}")

        # 3. Unicode Homograph Attack
        print("[3] Data Integrity: Unicode Homograph collision check...")
        email1 = "test@example.com"
        # Using Cyrillic 'а' instead of Latin 'a'
        email2 = "test@exаmple.com" 
        await client.post(f"{BASE_URL}/auth/register", json={"email": email1, "password": "PassWord123!", "full_name": "Latin", "role": "candidate"})
        r2 = await client.post(f"{BASE_URL}/auth/register", json={"email": email2, "password": "PassWord123!", "full_name": "Cyrillic", "role": "candidate"})
        print(f" -> Homograph registration: {r2.status_code} (201 is expected, but check isolation)")

        # 4. Service Hang Impact
        print("[4] Event-Loop Stability: Simulating slow client connection...")
        # We start a request but don't close the pipe? (Not easy with httpx).
        # We'll just fire a massive burst of unauthenticated requests to check the rate limiter again at scale.
        tasks = [client.get(f"{BASE_URL}/jobs") for _ in range(200)]
        results = await asyncio.gather(*tasks)
        print(f" -> Mass read burst: {len([r for r in results if r.status_code == 200])} success, {len([r for r in results if r.status_code == 429])} throttled")

    print("\n--- MARIANAS TRENCH AUDIT COMPLETE ---")

if __name__ == "__main__":
    asyncio.run(marianas_audit())
