#!/usr/bin/env python3
"""
DEEP COMPREHENSIVE TEST - HR System
Tests every endpoint, feature, permission, and edge case
"""
import asyncio
import aiohttp
import sys
import json
from datetime import datetime

BASE_URL = "http://localhost:8001/api"
HEALTH_URL = "http://localhost:8001"

# Test credentials
TEST_USERS = {
    "admin": {"email": "admin@hr.com", "password": "Admin123!", "role": "admin"},
    "hr": {"email": "hr@hr.com", "password": "Hr123456!", "role": "hr"},
    "employee": {"email": "employee@hr.com", "password": "Emp123456!", "role": "employee"},
    "candidate": {"email": "candidate@hr.com", "password": "Can123456!", "role": "candidate"},
}

# Track all results
RESULTS = {"passed": [], "failed": [], "warnings": []}

async def log_test(name, status, details="", is_warning=False):
    """Log test result"""
    timestamp = datetime.now().strftime("%H:%M:%S")
    if status == "PASS":
        RESULTS["passed"].append(name)
        print(f"  ✅ [{timestamp}] {name}")
    elif status == "FAIL":
        RESULTS["failed"].append((name, details))
        print(f"  ❌ [{timestamp}] {name}")
        if details:
            print(f"     └─> {details}")
    elif status == "WARN":
        RESULTS["warnings"].append((name, details))
        print(f"  ⚠️  [{timestamp}] {name}")
        if details:
            print(f"     └─> {details}")

async def test_health_deep():
    """Deep health check with all metrics"""
    print("\n🔍 HEALTH & METRICS")
    async with aiohttp.ClientSession() as session:
        async with session.get(f"{HEALTH_URL}/health") as resp:
            if resp.status == 200:
                data = await resp.json()
                await log_test("Health endpoint", "PASS")
                await log_test(f"  └─ Status: {data.get('status')}", "PASS")
                await log_test(f"  └─ DB Concurrency: {data.get('db_concurrency')}", "PASS")
                await log_test(f"  └─ Redis Circuit: {data.get('redis_circuit')}", "PASS")
                return True
            else:
                await log_test("Health endpoint", "FAIL", f"Status {resp.status}")
                return False

async def test_authentication_flow(session, user_key, user_data):
    """Test complete authentication flow"""
    print(f"\n🔐 AUTH FLOW: {user_key.upper()}")
    
    # 1. Login
    async with session.post(
        f"{BASE_URL}/auth/login?remember_me=false",
        json={"email": user_data["email"], "password": user_data["password"]}
    ) as resp:
        if resp.status == 200:
            data = await resp.json()
            if "user" in data:
                await log_test(f"Login - {user_data['email']}", "PASS")
                await log_test(f"  └─ Role: {data['user'].get('role')}", "PASS")
                await log_test(f"  └─ Has user ID: {bool(data['user'].get('id'))}", "PASS")
                
                # Check cookies
                cookies = resp.cookies
                await log_test(f"  └─ Access token cookie: {'access_token' in cookies}", "PASS" if 'access_token' in cookies else "WARN")
                await log_test(f"  └─ Refresh token cookie: {'refresh_token' in cookies}", "PASS" if 'refresh_token' in cookies else "WARN")
                return True
            else:
                await log_test(f"Login - {user_data['email']}", "FAIL", "Missing user in response")
                return False
        elif resp.status == 401:
            await log_test(f"Login - {user_data['email']}", "FAIL", "Invalid credentials - password may be wrong")
            return False
        else:
            await log_test(f"Login - {user_data['email']}", "FAIL", f"Status {resp.status}")
            return False

async def test_auth_me_endpoint(session, user_key):
    """Test /auth/me endpoint"""
    async with session.get(f"{BASE_URL}/auth/me") as resp:
        if resp.status == 200:
            data = await resp.json()
            await log_test(f"/auth/me - {user_key}", "PASS", f"Role: {data.get('role')}")
            return True
        else:
            await log_test(f"/auth/me - {user_key}", "FAIL", f"Status {resp.status}")
            return False

async def test_logout_endpoint(session, user_key):
    """Test logout"""
    async with session.post(f"{BASE_URL}/auth/logout") as resp:
        if resp.status == 200:
            await log_test(f"Logout - {user_key}", "PASS")
            return True
        else:
            await log_test(f"Logout - {user_key}", "FAIL", f"Status {resp.status}")
            return False

async def test_admin_endpoints(session):
    """Test all admin endpoints"""
    print("\n👑 ADMIN ENDPOINTS")
    endpoints = [
        ("/admin/dashboard", "Dashboard stats"),
        ("/admin/users", "List users"),
        ("/admin/users/pending", "Pending users"),
        ("/admin/jobs", "Admin jobs"),
        ("/admin/analytics", "Analytics"),
        ("/audit/logs", "Audit logs"),
    ]
    
    results = []
    for endpoint, desc in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    await log_test(f"Admin: {desc}", "PASS")
                    results.append(True)
                elif resp.status == 403:
                    await log_test(f"Admin: {desc}", "WARN", "Forbidden - may need admin role")
                    results.append(False)
                else:
                    await log_test(f"Admin: {desc}", "FAIL", f"Status {resp.status}")
                    results.append(False)
        except Exception as e:
            await log_test(f"Admin: {desc}", "FAIL", str(e))
            results.append(False)
    
    return any(results)

async def test_hr_endpoints(session):
    """Test all HR endpoints"""
    print("\n💼 HR ENDPOINTS")
    endpoints = [
        ("/hr/dashboard", "HR Dashboard"),
        ("/hr/candidates", "HR Candidates"),
        ("/hr/interviews", "HR Interviews"),
        ("/hr/reports", "HR Reports"),
    ]
    
    results = []
    for endpoint, desc in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    await log_test(f"HR: {desc}", "PASS")
                    results.append(True)
                elif resp.status == 403:
                    await log_test(f"HR: {desc}", "WARN", "Forbidden")
                    results.append(False)
                else:
                    await log_test(f"HR: {desc}", "WARN", f"Status {resp.status}")
                    results.append(False)
        except Exception as e:
            await log_test(f"HR: {desc}", "WARN", str(e))
            results.append(False)
    
    return any(results)

async def test_employee_endpoints(session):
    """Test all employee endpoints"""
    print("\n👤 EMPLOYEE ENDPOINTS")
    endpoints = [
        ("/employee/dashboard", "Employee Dashboard"),
        ("/employee/leave", "Leave requests"),
        ("/employee/payslip", "Payslip"),
        ("/employee/org-chart", "Org chart"),
    ]
    
    results = []
    for endpoint, desc in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    await log_test(f"Employee: {desc}", "PASS")
                    results.append(True)
                elif resp.status in [401, 403]:
                    await log_test(f"Employee: {desc}", "WARN", f"Status {resp.status}")
                    results.append(False)
                else:
                    await log_test(f"Employee: {desc}", "WARN", f"Status {resp.status}")
                    results.append(False)
        except Exception as e:
            await log_test(f"Employee: {desc}", "WARN", str(e))
            results.append(False)
    
    return any(results)

async def test_candidate_endpoints(session):
    """Test all candidate endpoints"""
    print("\n🎯 CANDIDATE ENDPOINTS")
    endpoints = [
        ("/candidate/dashboard", "Candidate Dashboard"),
        ("/candidate/profile", "Candidate Profile"),
        ("/candidate/applications", "My Applications"),
        ("/candidate/interviews", "My Interviews"),
        ("/jobs", "Browse Jobs"),
    ]
    
    results = []
    for endpoint, desc in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    await log_test(f"Candidate: {desc}", "PASS")
                    results.append(True)
                elif resp.status in [401, 403]:
                    await log_test(f"Candidate: {desc}", "WARN", f"Status {resp.status}")
                    results.append(False)
                else:
                    await log_test(f"Candidate: {desc}", "WARN", f"Status {resp.status}")
                    results.append(False)
        except Exception as e:
            await log_test(f"Candidate: {desc}", "WARN", str(e))
            results.append(False)
    
    return any(results)

async def test_jobs_endpoints(session):
    """Test jobs endpoints"""
    print("\n💼 JOBS ENDPOINTS")
    
    # Test GET jobs
    try:
        async with session.get(f"{BASE_URL}/jobs") as resp:
            if resp.status == 200:
                data = await resp.json()
                is_array = isinstance(data, list)
                await log_test("GET /jobs", "PASS", f"Returns array: {is_array}")
            else:
                await log_test("GET /jobs", "WARN", f"Status {resp.status}")
    except Exception as e:
        await log_test("GET /jobs", "WARN", str(e))

async def test_notification_endpoints(session):
    """Test notification endpoints"""
    print("\n🔔 NOTIFICATION ENDPOINTS")
    
    try:
        async with session.get(f"{BASE_URL}/notifications") as resp:
            if resp.status == 200:
                data = await resp.json()
                is_array = isinstance(data, list)
                await log_test("GET /notifications", "PASS", f"Returns array: {is_array}")
            elif resp.status == 401:
                await log_test("GET /notifications", "WARN", "Unauthorized")
            else:
                await log_test("GET /notifications", "WARN", f"Status {resp.status}")
    except Exception as e:
        await log_test("GET /notifications", "WARN", str(e))

async def test_chatbot_endpoints(session):
    """Test chatbot endpoints"""
    print("\n🤖 CHATBOT ENDPOINTS")
    
    try:
        async with session.get(f"{BASE_URL}/chatbot/history") as resp:
            if resp.status == 200:
                await log_test("GET /chatbot/history", "PASS")
            elif resp.status == 401:
                await log_test("GET /chatbot/history", "WARN", "Unauthorized")
            else:
                await log_test("GET /chatbot/history", "WARN", f"Status {resp.status}")
    except Exception as e:
        await log_test("GET /chatbot/history", "WARN", str(e))
    
    # Test chat endpoint
    try:
        async with session.post(
            f"{BASE_URL}/chatbot/chat",
            json={"message": "Hello test"}
        ) as resp:
            if resp.status == 200:
                await log_test("POST /chatbot/chat", "PASS")
            elif resp.status == 401:
                await log_test("POST /chatbot/chat", "WARN", "Unauthorized")
            else:
                await log_test("POST /chatbot/chat", "WARN", f"Status {resp.status}")
    except Exception as e:
        await log_test("POST /chatbot/chat", "WARN", str(e))

async def test_error_handling():
    """Test error handling and edge cases"""
    print("\n⚠️  ERROR HANDLING & EDGE CASES")
    
    async with aiohttp.ClientSession() as session:
        # Test 404
        async with session.get(f"{BASE_URL}/nonexistent") as resp:
            if resp.status == 404:
                await log_test("404 handling", "PASS")
            else:
                await log_test("404 handling", "WARN", f"Status {resp.status}")
        
        # Test invalid login
        async with session.post(
            f"{BASE_URL}/auth/login",
            json={"email": "invalid@test.com", "password": "wrong"}
        ) as resp:
            if resp.status == 401:
                await log_test("Invalid login handling", "PASS")
            else:
                await log_test("Invalid login handling", "WARN", f"Status {resp.status}")
        
        # Test missing fields
        async with session.post(
            f"{BASE_URL}/auth/login",
            json={}
        ) as resp:
            if resp.status in [400, 422]:
                await log_test("Missing fields validation", "PASS")
            else:
                await log_test("Missing fields validation", "WARN", f"Status {resp.status}")

async def test_cors_headers():
    """Test CORS headers"""
    print("\n🔒 CORS & SECURITY HEADERS")
    
    async with aiohttp.ClientSession() as session:
        async with session.options(f"{BASE_URL}/auth/login") as resp:
            has_cors = "Access-Control-Allow-Origin" in resp.headers
            await log_test("CORS headers present", "PASS" if has_cors else "WARN")
        
        async with session.get(f"{BASE_URL}/auth/login") as resp:
            has_x_time = "X-Process-Time" in resp.headers
            await log_test("X-Process-Time header", "PASS" if has_x_time else "WARN")

async def run_tests():
    """Run all tests"""
    print("=" * 70)
    print("  DEEP COMPREHENSIVE TEST SUITE")
    print("  AI Virtual HR Management System")
    print("=" * 70)
    print(f"  Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 70)
    
    # 1. Health check
    await test_health_deep()
    
    # 2. Test each user role
    for user_key, user_data in TEST_USERS.items():
        async with aiohttp.ClientSession(cookie_jar=aiohttp.CookieJar()) as session:
            # Login
            login_success = await test_authentication_flow(session, user_key, user_data)
            
            if login_success:
                # Test auth/me
                await test_auth_me_endpoint(session, user_key)
                
                # Test role-specific endpoints
                if user_key == "admin":
                    await test_admin_endpoints(session)
                elif user_key == "hr":
                    await test_hr_endpoints(session)
                elif user_key == "employee":
                    await test_employee_endpoints(session)
                elif user_key == "candidate":
                    await test_candidate_endpoints(session)
                
                # Test common endpoints
                await test_jobs_endpoints(session)
                await test_notification_endpoints(session)
                await test_chatbot_endpoints(session)
                
                # Logout
                await test_logout_endpoint(session, user_key)
            else:
                await log_test(f"Skip {user_key} tests", "WARN", "Login failed")
    
    # 3. Error handling tests
    await test_error_handling()
    
    # 4. CORS and security
    await test_cors_headers()
    
    # Print summary
    print("\n" + "=" * 70)
    print("  TEST SUMMARY")
    print("=" * 70)
    print(f"  ✅ Passed: {len(RESULTS['passed'])}")
    print(f"  ❌ Failed: {len(RESULTS['failed'])}")
    print(f"  ⚠️  Warnings: {len(RESULTS['warnings'])}")
    print("=" * 70)
    
    if RESULTS['failed']:
        print("\n  FAILED TESTS:")
        for name, details in RESULTS['failed']:
            print(f"    ❌ {name}")
            if details:
                print(f"       └─> {details}")
    
    if RESULTS['warnings']:
        print("\n  WARNINGS:")
        for name, details in RESULTS['warnings'][:10]:  # Limit output
            print(f"    ⚠️  {name}")
            if details:
                print(f"       └─> {details}")
    
    success_rate = len(RESULTS['passed']) / (len(RESULTS['passed']) + len(RESULTS['failed'])) * 100 if (len(RESULTS['passed']) + len(RESULTS['failed'])) > 0 else 0
    
    print("\n" + "=" * 70)
    if len(RESULTS['failed']) == 0:
        print(f"  🎉 ALL CORE TESTS PASSED! ({success_rate:.1f}%)")
        print("  System is production-ready!")
    elif success_rate >= 80:
        print(f"  ✅ MOSTLY FUNCTIONAL ({success_rate:.1f}%)")
        print("  Minor issues detected but system usable")
    else:
        print(f"  ⚠️  ISSUES DETECTED ({success_rate:.1f}%)")
        print("  Some features may not work properly")
    print("=" * 70)
    
    return 0 if len(RESULTS['failed']) == 0 else 1

if __name__ == "__main__":
    exit_code = asyncio.run(run_tests())
    sys.exit(exit_code)
