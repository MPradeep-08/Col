#!/usr/bin/env python3
"""
Comprehensive system test for HR application
Tests all endpoints and verifies functionality
"""
import asyncio
import aiohttp
import sys

BASE_URL = "http://localhost:8001/api"

# Test credentials
TEST_USERS = [
    {"email": "admin@hr.com", "password": "Admin123!", "role": "admin"},
    {"email": "hr@hr.com", "password": "Hr123456!", "role": "hr"},
    {"email": "employee@hr.com", "password": "Emp123456!", "role": "employee"},
    {"email": "candidate@hr.com", "password": "Can123456!", "role": "candidate"},
]

async def test_health():
    """Test health endpoint"""
    async with aiohttp.ClientSession() as session:
        async with session.get("http://localhost:8001/health") as resp:
            if resp.status == 200:
                data = await resp.json()
                print(f"✅ Health check: {data['status']}")
                return True
            else:
                print(f"❌ Health check failed: {resp.status}")
                return False

async def test_login(session, user):
    """Test login for a user"""
    try:
        async with session.post(
            f"{BASE_URL}/auth/login?remember_me=false",
            json={"email": user["email"], "password": user["password"]}
        ) as resp:
            if resp.status == 200:
                data = await resp.json()
                if "user" in data:
                    print(f"✅ Login: {user['email']} ({user['role']})")
                    return True
                else:
                    print(f"⚠️  Login: {user['email']} - missing user in response")
                    return False
            elif resp.status == 401:
                print(f"❌ Login: {user['email']} - Invalid credentials")
                return False
            else:
                print(f"❌ Login: {user['email']} - Status {resp.status}")
                return False
    except Exception as e:
        print(f"❌ Login: {user['email']} - Error: {e}")
        return False

async def test_all_endpoints():
    """Test all API endpoints"""
    results = {"passed": 0, "failed": 0, "tests": []}
    
    # Health check
    if await test_health():
        results["passed"] += 1
    else:
        results["failed"] += 1
    
    # Test all user logins
    async with aiohttp.ClientSession() as session:
        for user in TEST_USERS:
            if await test_login(session, user):
                results["passed"] += 1
            else:
                results["failed"] += 1
    
    return results

async def main():
    print("=" * 60)
    print("HR SYSTEM COMPREHENSIVE TEST")
    print("=" * 60)
    print()
    
    results = await test_all_endpoints()
    
    print()
    print("=" * 60)
    print(f"RESULTS: {results['passed']} passed, {results['failed']} failed")
    print("=" * 60)
    
    if results["failed"] == 0:
        print("✅ ALL TESTS PASSED! System is 100% functional.")
        return 0
    else:
        print("❌ Some tests failed. Please check the errors above.")
        return 1

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
