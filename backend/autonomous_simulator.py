import asyncio
import httpx
import time
import random
import uuid
import psutil
import os
import statistics
import logging
from typing import Dict, List

# CONFIGURATION
BASE_URL = "http://127.0.0.1:8000/api"
HEALTH_URL = "http://127.0.0.1:8000/health"
SIMULATION_DURATION = 150  # 2.5 minutes
MAX_BURST_LOAD = 80
NORMAL_LOAD = 20

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(message)s')
logger = logging.getLogger("AutonomousSim")

class AutonomousSimulator:
    def __init__(self):
        self.stats = {
            "requests": 0,
            "errors": 0,
            "auth_blocks": 0,
            "latencies": [],
            "drift_observations": [],
            "redis_status": "CLOSED",
            "mem_usage": [],
            "threads": []
        }
        self.stop_event = asyncio.Event()
        self.tokens = []
        self.admin_token = None

    async def get_admin_token(self):
        async with httpx.AsyncClient() as client:
            try:
                r = await client.post(f"{BASE_URL}/auth/login", json={"email":"test_admin@test.com", "password":"PassWord123!"})
                self.admin_token = r.cookies.get("access_token")
            except Exception:
                pass

    async def user_worker(self):
        """Simulates a normal candidate's lifecycle."""
        async with httpx.AsyncClient(timeout=10.0) as client:
            while not self.stop_event.is_set():
                try:
                    # 1. Register
                    email = f"sim_{uuid.uuid4().hex[:6]}@test.com"
                    start = time.perf_counter()
                    r1 = await client.post(f"{BASE_URL}/auth/register", json={
                        "email": email, "password": "PassWord123!", "full_name": "Sim User", "role": "candidate"
                    })
                    self.stats["requests"] += 1
                    
                    if r1.status_code == 201:
                        # 2. Login
                        r2 = await client.post(f"{BASE_URL}/auth/login", json={"email": email, "password": "PassWord123!"})
                        token = r2.cookies.get("access_token")
                        if token:
                            # 3. Access Profile/Jobs
                            await client.get(f"{BASE_URL}/jobs", cookies={"access_token": token})
                            self.stats["latencies"].append(time.perf_counter() - start)
                            
                    elif r1.status_code == 429:
                        self.stats["auth_blocks"] += 1
                        
                except Exception:
                    self.stats["errors"] += 1
                await asyncio.sleep(random.uniform(0.5, 2.0))

    async def attacker_worker(self):
        """Simulates an adversarial agent trying to break auth/cache."""
        async with httpx.AsyncClient(timeout=10.0) as client:
            while not self.stop_event.is_set():
                try:
                    # Attack 1: Role Escalation attempt
                    r = await client.get(f"{BASE_URL}/admin/users", cookies={"access_token": "MALICIOUS_TOKEN_HERE"})
                    self.stats["requests"] += 1
                    if r.status_code in [401, 403]:
                        self.stats["auth_blocks"] += 1
                    
                    # Attack 2: Payload spam (Input validation test)
                    await client.post(f"{BASE_URL}/auth/register", json={"email": "not_real", "role": "admin"})
                    
                except Exception:
                    pass
                await asyncio.sleep(random.uniform(1.0, 3.0))

    async def monitor_system(self):
        """Periodically tracks health, metrics, and consistency."""
        process = psutil.Process(os.getpid())
        async with httpx.AsyncClient() as client:
            while not self.stop_event.is_set():
                try:
                    # 1. Capture Resource State
                    self.stats["mem_usage"].append(process.memory_info().rss / (1024*1024))
                    self.stats["threads"].append(process.num_threads())
                    
                    # 2. Capture API Health & Cache Metrics
                    h = await client.get(HEALTH_URL)
                    if h.status_code == 200:
                        data = h.json()
                        self.stats["redis_status"] = data.get("redis_circuit")
                        # Observe drift via Analytics endpoint
                        if self.admin_token:
                            a = await client.get(f"{BASE_URL}/admin/analytics", cookies={"access_token": self.admin_token})
                            if a.status_code == 200:
                                self.stats["drift_observations"].append(a.json()["stats"]["users"])
                except Exception:
                    pass
                await asyncio.sleep(5.0)

    async def run(self):
        print(f"Autonomous Simulator started. Duration: {SIMULATION_DURATION}s")
        await self.get_admin_token()
        
        # Start initial workers
        workers = [asyncio.create_task(self.user_worker()) for _ in range(NORMAL_LOAD)]
        attackers = [asyncio.create_task(self.attacker_worker()) for _ in range(5)]
        monitor = asyncio.create_task(self.monitor_system())
        
        # Cycle through load spikes
        start_time = time.time()
        while time.time() - start_time < SIMULATION_DURATION:
            elapsed = time.time() - start_time
            print(f" -> T+{int(elapsed)}s: Redis Circuit: {self.stats['redis_status']} | Req Count: {self.stats['requests']}")
            
            # Spike every minute for 15 seconds
            if int(elapsed) % 60 < 15:
                # Add burst load
                burst = [asyncio.create_task(self.user_worker()) for _ in range(MAX_BURST_LOAD - NORMAL_LOAD)]
                await asyncio.sleep(15)
                for task in burst: task.cancel()
            else:
                await asyncio.sleep(30)
        
        print("Simulation window closed. Cleaning up...")
        self.stop_event.set()
        for w in workers: w.cancel()
        for a in attackers: a.cancel()
        monitor.cancel()

    def report(self):
        print("\n\n" + "="*60)
        print("          AUTONOMOUS STABILITY REPORT (5 MIN RUN)")
        print("="*60)
        print(f"Total Requests:      {self.stats['requests']}")
        print(f"Protocol Failures:   {self.stats['errors']}")
        print(f"Threats Blocked:     {self.stats['auth_blocks']}")
        
        if self.stats["latencies"]:
            print(f"Avg Latency:         {statistics.mean(self.stats['latencies'])*1000:.2f}ms")
            print(f"P95 Latency:         {statistics.quantiles(self.stats['latencies'], n=20)[18]*1000:.2f}ms")
        
        # Inconsistency / Drift analysis
        drifts = self.stats["drift_observations"]
        if len(drifts) > 1:
            total_drift = max(drifts) - min(drifts)
            print(f"Global Data Drift:   {total_drift} records growth over interval")
        
        # Resource growth analysis
        mems = self.stats["mem_usage"]
        if mems:
            growth = mems[-1] - mems[0]
            print(f"Memory Trajectory:   {growth:+.2f} MB (Delta: {mems[0]:.2f} -> {mems[-1]:.2f})")
            if growth > 50:
                print(" !!! POTENTIAL MEMORY LEAK DETECTED !!!")
        
        print(f"Max Thread Count:    {max(self.stats['threads'] if self.stats['threads'] else [0])}")
        print(f"Final Redis State:   {self.stats['redis_status']}")
        print("="*60)

if __name__ == "__main__":
    sim = AutonomousSimulator()
    try:
        asyncio.run(sim.run())
    except asyncio.CancelledError:
        pass
    finally:
        sim.report()
