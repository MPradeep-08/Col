import time
import uuid
import psycopg2
import requests
import threading
import statistics

BASE_URL = "http://127.0.0.1:8000/api"
DB_CONN_STR = "dbname=hrdb user=postgres password=0000 host=localhost"
THREADS = 25
ITERATIONS_PER_THREAD = 10

results = []
lock = threading.Lock()

def get_db():
    return psycopg2.connect(DB_CONN_STR)

def get_admin_token():
    # Helper to fetch an admin token
    res = requests.post(f"{BASE_URL}/auth/login", json={"email": "test_admin@test.com", "password": "PassWord123!"})
    return res.cookies.get("access_token")

admin_token = get_admin_token()

def strict_worker():
    conn = get_db()
    c = conn.cursor()
    
    for _ in range(ITERATIONS_PER_THREAD):
        uid = str(uuid.uuid4())[:8]
        # 1. Create User
        register_payload = {"email": f"strict_{uid}@test.com", "password": "PassWord123!", "full_name": "Strict Strict", "role": "candidate"}
        requests.post(f"{BASE_URL}/auth/register", json=register_payload)
        
        # 2. Immediately Query DB
        t0 = time.perf_counter()
        c.execute("SELECT COUNT(*) FROM users")
        db_count = c.fetchone()[0]
        t1 = time.perf_counter()
        
        # 3. Immediately Query API
        stats_res = requests.get(f"{BASE_URL}/admin/analytics", cookies={"access_token": admin_token})
        api_count = stats_res.json().get("stats", {}).get("users", -1) if stats_res.status_code == 200 else -1
        t2 = time.perf_counter()
        
        # 4. Compare Instantly
        mismatch = db_count != api_count
        db_time = t1 - t0
        api_time = t2 - t1
        
        with lock:
            results.append({
                "db_count": db_count,
                "api_count": api_count,
                "mismatch": mismatch,
                "db_latency": db_time,
                "api_latency": api_time
            })
            
    conn.close()

if not admin_token:
    # Quick fix if admin not present
    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM users WHERE email='test_admin@test.com'")
    conn.commit()
    requests.post(f"{BASE_URL}/auth/register", json={"email": "test_admin@test.com", "password": "PassWord123!", "full_name": "Test Admin", "role": "admin"})
    c.execute("UPDATE users SET is_active=True WHERE email='test_admin@test.com'")
    conn.commit()
    admin_token = get_admin_token()

print(f"Running Strict Concurrency Test: {THREADS} threads, {ITERATIONS_PER_THREAD} ops/thread. No retries, no delays.")

threads = [threading.Thread(target=strict_worker) for _ in range(THREADS)]
for t in threads:
    t.start()
for t in threads:
    t.join()

# Analysis
mismatches = [r for r in results if r["mismatch"]]
total = len(results)
mismatch_freq = (len(mismatches) / total) * 100 if total > 0 else 0

api_latencies = [r["api_latency"] for r in results]
avg_api = statistics.mean(api_latencies) if api_latencies else 0

print("="*50)
print("       STRICT CONSISTENCY METRICS")
print("="*50)
print(f"Total Combined Observations: {total}")
print(f"Exact Mismatches Logged:   {len(mismatches)}")
print(f"Mismatch Frequency:        {mismatch_freq:.2f}%")
print(f"Avg DB Query Latency:      {statistics.mean([r['db_latency'] for r in results])*1000:.2f} ms")
print(f"Avg API Query Latency:     {avg_api*1000:.2f} ms")
print("-" * 50)
if mismatches:
    print("Sample Mismatches (DB vs API):")
    for m in mismatches[:10]:
        print(f"  -> DB Count: {m['db_count']:<5} | API Count: {m['api_count']:<5} | Delta: {abs(m['db_count'] - m['api_count'])}")
print("="*50)
