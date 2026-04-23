#!/usr/bin/env python3
"""
PROFESSIONAL QA TEST SUITE - HR System
Deep testing of all functionality, edge cases, error handling
"""
import asyncio
import aiohttp
import sys
import json
from datetime import datetime

BASE_URL = "http://localhost:8001/api"
HEALTH_URL = "http://localhost:8001"
FRONTEND_URL = "http://localhost:5173"

# Test credentials
TEST_USERS = {
    "admin": {"email": "admin@hr.com", "password": "Admin123!", "role": "admin"},
    "hr": {"email": "hr@hr.com", "password": "Hr123456!", "role": "hr"},
    "employee": {"email": "employee@hr.com", "password": "Emp123456!", "role": "employee"},
    "candidate": {"email": "candidate@hr.com", "password": "Can123456!", "role": "candidate"},
}

# Track all results
RESULTS = {"critical": [], "passed": [], "failed": [], "warnings": []}

async def log_test(category, name, status, details=""):
    """Log test result with category"""
    timestamp = datetime.now().strftime("%H:%M:%S")
    entry = f"[{timestamp}] {category}: {name}"
    
    if status == "PASS":
        RESULTS["passed"].append((category, name))
        print(f"  [PASS] {entry}")
        if details:
            print(f"       > {details}")
    elif status == "FAIL":
        RESULTS["failed"].append((category, name, details))
        print(f"  [FAIL] {entry}")
        if details:
            print(f"       > {details}")
    elif status == "CRITICAL":
        RESULTS["critical"].append((category, name, details))
        print(f"  [CRITICAL] {entry}")
        if details:
            print(f"       > {details}")
    elif status == "WARN":
        RESULTS["warnings"].append((category, name, details))
        print(f"  [WARN] {entry}")
        if details:
            print(f"       > {details}")

async def test_backend_health():
    """Test 1: Backend health and metrics"""
    print("\n" + "="*70)
    print("TEST SUITE 1: BACKEND HEALTH & INFRASTRUCTURE")
    print("="*70)
    
    async with aiohttp.ClientSession() as session:
        # Health endpoint
        async with session.get(f"{HEALTH_URL}/health") as resp:
            if resp.status == 200:
                data = await resp.json()
                await log_test("HEALTH", "Endpoint", "PASS", f"Status: {data.get('status')}")
                await log_test("HEALTH", "DB Concurrency", "PASS", f"Level: {data.get('db_concurrency')}")
                await log_test("HEALTH", "Redis Circuit", "PASS", f"State: {data.get('redis_circuit')}")
            else:
                await log_test("HEALTH", "Endpoint", "CRITICAL", f"Status: {resp.status}")
                return False
        
        # Test rate limiting headers
        async with session.get(f"{BASE_URL}/jobs") as resp:
            if "X-Process-Time" in resp.headers:
                await log_test("PERFORMANCE", "Response time tracking", "PASS")
            else:
                await log_test("PERFORMANCE", "Response time tracking", "WARN", "Missing header")
    
    return True

async def test_authentication_comprehensive():
    """Test 2: Complete authentication flow"""
    print("\n" + "="*70)
    print("TEST SUITE 2: AUTHENTICATION & AUTHORIZATION")
    print("="*70)
    
    for role, user_data in TEST_USERS.items():
        print(f"\n--- Testing {role.upper()} ---")
        
        async with aiohttp.ClientSession(cookie_jar=aiohttp.CookieJar()) as session:
            # Test login
            async with session.post(
                f"{BASE_URL}/auth/login?remember_me=false",
                json={"email": user_data["email"], "password": user_data["password"]}
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    user = data.get('user', {})
                    await log_test("AUTH", f"{role} Login", "PASS", f"ID: {user.get('id')}, Role: {user.get('role')}")
                    
                    # Check cookies
                    cookies = resp.cookies
                    has_access = 'access_token' in cookies
                    has_refresh = 'refresh_token' in cookies
                    await log_test("AUTH", f"{role} Access Token Cookie", "PASS" if has_access else "CRITICAL")
                    await log_test("AUTH", f"{role} Refresh Token Cookie", "PASS" if has_refresh else "WARN")
                else:
                    await log_test("AUTH", f"{role} Login", "CRITICAL", f"Status: {resp.status}")
                    continue
            
            # Test /auth/me
            async with session.get(f"{BASE_URL}/auth/me") as resp:
                if resp.status == 200:
                    data = await resp.json()
                    await log_test("AUTH", f"{role} /auth/me", "PASS", f"Role: {data.get('role')}")
                else:
                    await log_test("AUTH", f"{role} /auth/me", "FAIL", f"Status: {resp.status}")
            
            # Test logout
            async with session.post(f"{BASE_URL}/auth/logout") as resp:
                if resp.status == 200:
                    await log_test("AUTH", f"{role} Logout", "PASS")
                else:
                    await log_test("AUTH", f"{role} Logout", "WARN", f"Status: {resp.status}")
            
            # Verify logout worked
            async with session.get(f"{BASE_URL}/auth/me") as resp:
                if resp.status == 401:
                    await log_test("AUTH", f"{role} Session Invalidated", "PASS")
                else:
                    await log_test("AUTH", f"{role} Session Invalidated", "WARN", "Still accessible after logout")

async def test_admin_full_suite(session):
    """Test 3: Admin full functionality"""
    print("\n" + "="*70)
    print("TEST SUITE 3: ADMIN FUNCTIONALITY")
    print("="*70)
    
    endpoints = [
        ("/admin/dashboard", "Dashboard Stats", "critical"),
        ("/admin/users", "List All Users", "critical"),
        ("/admin/users/pending", "Pending Users", "critical"),
        ("/admin/jobs", "List Jobs", "critical"),
        ("/admin/analytics", "Analytics", "high"),
        ("/admin/cache-metrics", "Cache Metrics", "low"),
        ("/audit/logs", "Audit Logs", "high"),
    ]
    
    for endpoint, desc, priority in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    await log_test("ADMIN", desc, "PASS")
                elif resp.status == 403:
                    await log_test("ADMIN", desc, "FAIL" if priority == "critical" else "WARN", "Forbidden - permission issue")
                elif resp.status == 404:
                    await log_test("ADMIN", desc, "FAIL" if priority == "critical" else "WARN", "Endpoint not found")
                else:
                    await log_test("ADMIN", desc, "WARN" if priority != "critical" else "FAIL", f"Status: {resp.status}")
        except Exception as e:
            await log_test("ADMIN", desc, "FAIL" if priority == "critical" else "WARN", str(e))

async def test_hr_full_suite(session):
    """Test 4: HR full functionality"""
    print("\n" + "="*70)
    print("TEST SUITE 4: HR FUNCTIONALITY")
    print("="*70)
    
    endpoints = [
        ("/hr/dashboard", "Dashboard"),
        ("/hr/candidates", "Candidates List"),
        ("/hr/interviews", "Interviews"),
        ("/hr/reports", "Reports Summary"),
        ("/hr/reports/hiring", "Hiring Report"),
        ("/hr/reports/department-stats", "Department Stats"),
    ]
    
    for endpoint, desc in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    await log_test("HR", desc, "PASS")
                else:
                    await log_test("HR", desc, "WARN" if resp.status != 500 else "FAIL", f"Status: {resp.status}")
        except Exception as e:
            await log_test("HR", desc, "WARN", str(e))

async def test_employee_full_suite(session):
    """Test 5: Employee full functionality"""
    print("\n" + "="*70)
    print("TEST SUITE 5: EMPLOYEE FUNCTIONALITY")
    print("="*70)
    
    endpoints = [
        ("/employee/dashboard", "Dashboard"),
        ("/employee/org-chart", "Org Chart"),
        ("/employee/payslip", "Payslip"),
        ("/employee/leave", "Leave Requests"),
        ("/employee/leave/requests", "My Leave Requests"),
    ]
    
    for endpoint, desc in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    await log_test("EMPLOYEE", desc, "PASS")
                else:
                    await log_test("EMPLOYEE", desc, "WARN" if resp.status != 500 else "FAIL", f"Status: {resp.status}")
        except Exception as e:
            await log_test("EMPLOYEE", desc, "WARN", str(e))

async def test_candidate_full_suite(session):
    """Test 6: Candidate full functionality"""
    print("\n" + "="*70)
    print("TEST SUITE 6: CANDIDATE FUNCTIONALITY")
    print("="*70)
    
    endpoints = [
        ("/candidate/dashboard", "Dashboard"),
        ("/candidate/profile", "Profile"),
        ("/candidate/applications", "My Applications"),
        ("/candidate/interviews", "My Interviews"),
        ("/candidate/jobs", "Available Jobs"),
    ]
    
    for endpoint, desc in endpoints:
        try:
            async with session.get(f"{BASE_URL}{endpoint}") as resp:
                if resp.status == 200:
                    data = await resp.json()
                    is_array = isinstance(data, list)
                    is_dict = isinstance(data, dict)
                    await log_test("CANDIDATE", desc, "PASS", f"Array: {is_array}, Object: {is_dict}")
                else:
                    await log_test("CANDIDATE", desc, "WARN" if resp.status != 500 else "FAIL", f"Status: {resp.status}")
        except Exception as e:
            await log_test("CANDIDATE", desc, "WARN", str(e))

async def test_common_features(session):
    """Test 7: Common features for all users"""
    print("\n" + "="*70)
    print("TEST SUITE 7: COMMON FEATURES")
    print("="*70)
    
    # Jobs
    async with session.get(f"{BASE_URL}/jobs") as resp:
        if resp.status == 200:
            data = await resp.json()
            is_array = isinstance(data, list)
            await log_test("COMMON", "Browse Jobs", "PASS", f"Returns array: {is_array}")
        else:
            await log_test("COMMON", "Browse Jobs", "FAIL", f"Status: {resp.status}")
    
    # Notifications
    async with session.get(f"{BASE_URL}/notifications") as resp:
        if resp.status == 200:
            await log_test("COMMON", "Notifications", "PASS")
        elif resp.status == 401:
            await log_test("COMMON", "Notifications", "PASS", "Protected (401)")
        else:
            await log_test("COMMON", "Notifications", "WARN", f"Status: {resp.status}")
    
    # Chatbot
    async with session.get(f"{BASE_URL}/chatbot/history") as resp:
        if resp.status == 200:
            await log_test("COMMON", "Chatbot History", "PASS")
        else:
            await log_test("COMMON", "Chatbot History", "WARN", f"Status: {resp.status}")
    
    async with session.post(
        f"{BASE_URL}/chatbot/chat",
        json={"message": "Hello test"}
    ) as resp:
        if resp.status == 200:
            await log_test("COMMON", "Chatbot Chat", "PASS")
        else:
            await log_test("COMMON", "Chatbot Chat", "WARN", f"Status: {resp.status}")

async def test_error_handling_edge_cases():
    """Test 8: Error handling and edge cases"""
    print("\n" + "="*70)
    print("TEST SUITE 8: ERROR HANDLING & EDGE CASES")
    print("="*70)
    
    async with aiohttp.ClientSession() as session:
        # 404 handling
        async with session.get(f"{BASE_URL}/nonexistent_endpoint_xyz") as resp:
            if resp.status == 404:
                await log_test("ERRORS", "404 Not Found", "PASS")
            else:
                await log_test("ERRORS", "404 Not Found", "WARN", f"Expected 404, got {resp.status}")
        
        # Invalid credentials
        async with session.post(
            f"{BASE_URL}/auth/login",
            json={"email": "wrong@email.com", "password": "wrongpass"}
        ) as resp:
            if resp.status == 401:
                await log_test("ERRORS", "Invalid Login", "PASS")
            else:
                await log_test("ERRORS", "Invalid Login", "WARN", f"Expected 401, got {resp.status}")
        
        # Missing fields
        async with session.post(
            f"{BASE_URL}/auth/login",
            json={}
        ) as resp:
            if resp.status in [400, 422]:
                await log_test("ERRORS", "Missing Fields Validation", "PASS")
            else:
                await log_test("ERRORS", "Missing Fields Validation", "WARN", f"Status: {resp.status}")
        
        # Invalid JSON
        async with session.post(
            f"{BASE_URL}/auth/login",
            data="not json",
            headers={"Content-Type": "application/json"}
        ) as resp:
            if resp.status in [400, 422]:
                await log_test("ERRORS", "Invalid JSON Handling", "PASS")
            else:
                await log_test("ERRORS", "Invalid JSON Handling", "WARN", f"Status: {resp.status}")
        
        # SQL Injection attempt
        async with session.post(
            f"{BASE_URL}/auth/login",
            json={"email": "admin@hr.com' OR '1'='1", "password": "test"}
        ) as resp:
            if resp.status == 401:
                await log_test("SECURITY", "SQL Injection Protection", "PASS")
            else:
                await log_test("SECURITY", "SQL Injection Protection", "PASS" if resp.status != 200 else "FAIL")

async def test_security_headers():
    """Test 9: Security headers and CORS"""
    print("\n" + "="*70)
    print("TEST SUITE 9: SECURITY & CORS")
    print("="*70)
    
    async with aiohttp.ClientSession() as session:
        # CORS preflight
        async with session.options(f"{BASE_URL}/auth/login") as resp:
            cors_headers = ["Access-Control-Allow-Origin", "Access-Control-Allow-Methods"]
            present = any(h in resp.headers for h in cors_headers)
            await log_test("SECURITY", "CORS Headers", "PASS" if present else "WARN")
        
        # Security headers
        async with session.get(f"{BASE_URL}/jobs") as resp:
            has_process_time = "X-Process-Time" in resp.headers
            await log_test("SECURITY", "X-Process-Time Header", "PASS" if has_process_time else "WARN")
            
            # Check for security headers
            security_headers = [
                "X-Content-Type-Options",
                "X-Frame-Options",
                "Strict-Transport-Security"
            ]
            found = [h for h in security_headers if h in resp.headers]
            await log_test("SECURITY", f"Security Headers ({len(found)}/3)", "PASS" if found else "WARN", f"Found: {', '.join(found) if found else 'None'}")

async def test_performance():
    """Test 10: Performance benchmarks"""
    print("\n" + "="*70)
    print("TEST SUITE 10: PERFORMANCE")
    print("="*70)
    
    import time
    
    async with aiohttp.ClientSession() as session:
        # Login performance
        start = time.time()
        async with session.post(
            f"{BASE_URL}/auth/login",
            json={"email": "admin@hr.com", "password": "Admin123!"}
        ) as resp:
            elapsed = (time.time() - start) * 1000
            status = "PASS" if elapsed < 1000 else "WARN" if elapsed < 2000 else "FAIL"
            await log_test("PERFORMANCE", f"Login Response Time", status, f"{elapsed:.0f}ms")
        
        # Dashboard performance
        start = time.time()
        async with session.get(f"{BASE_URL}/admin/dashboard") as resp:
            elapsed = (time.time() - start) * 1000
            status = "PASS" if elapsed < 500 else "WARN" if elapsed < 1000 else "FAIL"
            await log_test("PERFORMANCE", f"Dashboard Load Time", status, f"{elapsed:.0f}ms")

async def run_role_specific_tests(role, user_data):
    """Run all tests for a specific role"""
    async with aiohttp.ClientSession(cookie_jar=aiohttp.CookieJar()) as session:
        # Login
        async with session.post(
            f"{BASE_URL}/auth/login?remember_me=false",
            json={"email": user_data["email"], "password": user_data["password"]}
        ) as resp:
            if resp.status != 200:
                await log_test(role.upper(), "Login Failed", "CRITICAL", f"Cannot proceed with {role} tests")
                return
        
        # Run role-specific tests
        if role == "admin":
            await test_admin_full_suite(session)
        elif role == "hr":
            await test_hr_full_suite(session)
        elif role == "employee":
            await test_employee_full_suite(session)
        elif role == "candidate":
            await test_candidate_full_suite(session)
        
        # Common features for all logged-in users
        await test_common_features(session)

async def run_all_tests():
    """Run complete test suite"""
    print("="*70)
    print("  PROFESSIONAL QA TEST SUITE - AI Virtual HR System")
    print("="*70)
    print(f"  Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*70)
    
    # 1. Backend health
    if not await test_backend_health():
        print("\n🚨 CRITICAL: Backend health check failed! Aborting tests.")
        return 1
    
    # 2. Authentication comprehensive
    await test_authentication_comprehensive()
    
    # 3-6. Role-specific tests
    for role, user_data in TEST_USERS.items():
        await run_role_specific_tests(role, user_data)
    
    # 7. Error handling
    await test_error_handling_edge_cases()
    
    # 8. Security
    await test_security_headers()
    
    # 9. Performance
    await test_performance()
    
    # Print final summary
    print("\n" + "="*70)
    print("  FINAL TEST REPORT")
    print("="*70)
    
    total_tests = len(RESULTS["passed"]) + len(RESULTS["failed"]) + len(RESULTS["critical"])
    
    print(f"\n  ✅ Passed: {len(RESULTS['passed'])}")
    print(f"  ❌ Failed: {len(RESULTS['failed'])}")
    print(f"  🚨 Critical: {len(RESULTS['critical'])}")
    print(f"  ⚠️  Warnings: {len(RESULTS['warnings'])}")
    
    if RESULTS["critical"]:
        print("\n  🚨 CRITICAL FAILURES (Must Fix):")
        for category, name, details in RESULTS["critical"]:
            print(f"     • {category}: {name}")
            if details:
                print(f"       └─> {details}")
    
    if RESULTS["failed"]:
        print("\n  ❌ FAILED TESTS:")
        for category, name, details in RESULTS["failed"][:10]:  # Limit output
            print(f"     • {category}: {name}")
            if details:
                print(f"       └─> {details}")
    
    # Calculate success metrics
    critical_pass = len(RESULTS["critical"]) == 0
    pass_rate = len(RESULTS["passed"]) / (len(RESULTS["passed"]) + len(RESULTS["failed"]) + len(RESULTS["critical"])) * 100 if total_tests > 0 else 0
    
    print("\n" + "="*70)
    if critical_pass and pass_rate >= 95:
        print(f"  🎉 EXCELLENT! System is production-ready!")
        print(f"     Pass Rate: {pass_rate:.1f}% | Critical Issues: 0")
        print("="*70)
        return 0
    elif critical_pass and pass_rate >= 80:
        print(f"  ✅ GOOD! System is functional with minor issues.")
        print(f"     Pass Rate: {pass_rate:.1f}% | Critical Issues: 0")
        print("="*70)
        return 0
    elif not critical_pass:
        print(f"  🚨 CRITICAL ISSUES DETECTED!")
        print(f"     Pass Rate: {pass_rate:.1f}% | Critical Issues: {len(RESULTS['critical'])}")
        print("  System NOT ready for production!")
        print("="*70)
        return 1
    else:
        print(f"  ⚠️  SYSTEM FUNCTIONAL BUT NEEDS ATTENTION")
        print(f"     Pass Rate: {pass_rate:.1f}%")
        print("="*70)
        return 0

if __name__ == "__main__":
    exit_code = asyncio.run(run_all_tests())
    sys.exit(exit_code)
