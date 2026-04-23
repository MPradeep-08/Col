import asyncio
import httpx
import uuid
import datetime
import json

BASE_URL = "http://127.0.0.1:8000/api"

async def atomic_deep_dive():
    print("!!! ATOMIC DEEP-DIVE: CORRECTED LOGIC ATTACK !!!")
    async with httpx.AsyncClient(timeout=10.0) as client:
        # A. Setup Tokens
        admin_auth = await client.post(f"{BASE_URL}/auth/login", json={"email": "test_admin@test.com", "password": "PassWord123!"})
        admin_token = admin_auth.cookies.get("access_token")
        
        cand_email = f"cand_{uuid.uuid4().hex[:4]}@test.com"
        await client.post(f"{BASE_URL}/auth/register", json={"email": cand_email, "password": "PassWord123!", "full_name": "Deep Cand", "role": "candidate"})
        cand_auth = await client.post(f"{BASE_URL}/auth/login", json={"email": cand_email, "password": "PassWord123!"})
        cand_token = cand_auth.cookies.get("access_token")

        attacker_email = f"atk_{uuid.uuid4().hex[:4]}@test.com"
        await client.post(f"{BASE_URL}/auth/register", json={"email": attacker_email, "password": "PassWord123!", "full_name": "Attacker", "role": "candidate"})
        atk_auth = await client.post(f"{BASE_URL}/auth/login", json={"email": attacker_email, "password": "PassWord123!"})
        atk_token = atk_auth.cookies.get("access_token")

        # 1. Chatbot Privacy Breach Test: Can Attacker see Candidate's history?
        print("[1] Logic Attack: Chatbot History Cross-Pollination...")
        # Candidate chats
        await client.post(f"{BASE_URL}/chatbot/message", json={"message": "My secret salary expectation is 200k"}, cookies={"access_token": cand_token})
        # Attacker tries to view history
        atk_history = await client.get(f"{BASE_URL}/chatbot/history", cookies={"access_token": atk_token})
        history_data = atk_history.json().get("data", [])
        leaks = [h for h in history_data if "200k" in h.get("message", "")]
        if leaks:
            print(" !!! CRITICAL VULNERABILITY: Chat history leak across users!")
        else:
            print(" -> Chat history isolated and private.")

        # 2. State Desync: Stale Analytics vs Real Data
        print("[2] State Logic: Analytics synchronization under pressure...")
        initial_ana = await client.get(f"{BASE_URL}/admin/analytics", cookies={"access_token": admin_token})
        initial_users = initial_ana.json()["stats"]["users"]
        
        # Concurrent registers
        await asyncio.gather(*[client.post(f"{BASE_URL}/auth/register", json={
            "email": f"sync_{i}_{uuid.uuid4().hex[:4]}@test.com", "password": "PassWord123!", "full_name": "Sync", "role": "candidate"
        }) for i in range(5)])
        
        # Immediate analytics check
        final_ana = await client.get(f"{BASE_URL}/admin/analytics", cookies={"access_token": admin_token})
        final_users = final_ana.json()["stats"]["users"]
        print(f" -> Users Initial: {initial_users} | After 5 Regs: {final_users} | Delta: {final_users - initial_users}")
        if final_users - initial_users == 5:
            print(" -> Analytics strictly synchronized with commits.")
        else:
            print(f" -> Analytics eventual consistency observed (Diff={final_users - initial_users}).")

        # 3. Binary Junk to AI Endpoint
        print("[3] Parser Attack: Malformed Binary Body...")
        junk_res = await client.post(f"{BASE_URL}/chatbot/message", content=b"\xFF\xFE\xFD", headers={"Content-Type": "application/json"})
        print(f" -> Binary Junk Status: {junk_res.status_code}")

    print("\n--- ATOMIC DEEP-DIVE COMPLETE ---")

if __name__ == "__main__":
    asyncio.run(atomic_deep_dive())
