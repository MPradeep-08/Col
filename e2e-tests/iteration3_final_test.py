#!/usr/bin/env python3
"""
ITERATION 3: Final Verification After Fix
"""

import asyncio
import json
import logging
import sys
from datetime import datetime
from pathlib import Path
from dataclasses import dataclass, field, asdict
from typing import List, Dict, Any, Optional

from playwright.async_api import async_playwright, Page, Browser, BrowserContext, Response, ConsoleMessage

logging.basicConfig(level=logging.INFO, format='%(asctime)s | %(levelname)-8s | %(message)s', handlers=[logging.StreamHandler(sys.stdout)])
logger = logging.getLogger(__name__)

@dataclass
class TestResult:
    name: str
    status: str
    details: str = ""

class Iteration3FinalTest:
    BASE_URL = "http://localhost:5173"
    
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def __init__(self):
        self.browser = None
        self.context = None
        self.page = None
        self.results = []
        
    async def setup(self):
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=False)
        self.context = await self.browser.new_context()
        self.page = await self.context.new_page()
        
    async def test_login(self, role):
        """Test login for a role"""
        creds = self.USERS[role]
        
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.fill('input[type="email"]', creds["email"])
            await self.page.fill('input[type="password"]', creds["password"])
            await self.page.click('button[type="submit"]')
            await self.page.wait_for_timeout(3000)
            
            if '/login' in self.page.url:
                return TestResult(f"{role}_login", "fail", "Still on login page")
            else:
                return TestResult(f"{role}_login", "pass", f"Redirected to {self.page.url}")
        except Exception as e:
            return TestResult(f"{role}_login", "fail", str(e))
            
    async def test_protected_route(self, role, route):
        """Test accessing a protected route"""
        try:
            # Login first
            login_result = await self.test_login(role)
            if login_result.status == "fail":
                return TestResult(f"{role}_{route}", "skip", "Login failed")
                
            # Navigate to route
            await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
            await self.page.wait_for_timeout(2000)
            
            if '/login' in self.page.url:
                return TestResult(f"{role}_{route}", "fail", "Redirected to login")
            else:
                return TestResult(f"{role}_{route}", "pass", f"Access granted: {self.page.url}")
        except Exception as e:
            return TestResult(f"{role}_{route}", "fail", str(e))
            
    async def run(self):
        logger.info("=" * 70)
        logger.info("ITERATION 3: FINAL VERIFICATION AFTER FIX")
        logger.info("=" * 70)
        
        await self.setup()
        
        # Test all logins
        logger.info("\n--- Testing All Logins ---")
        for role in self.USERS.keys():
            result = await self.test_login(role)
            self.results.append(result)
            icon = "✅" if result.status == "pass" else "❌"
            logger.info(f"{icon} {result.name}: {result.status} - {result.details[:60]}")
            
        # Test key protected routes for each role
        logger.info("\n--- Testing Protected Routes ---")
        
        routes_to_test = {
            "admin": ["/admin/dashboard", "/admin/users"],
            "hr": ["/hr/dashboard", "/hr/candidates"],
            "candidate": ["/candidate/dashboard", "/candidate/jobs"],
            "employee": ["/employee/dashboard", "/employee/leave"]
        }
        
        for role, routes in routes_to_test.items():
            for route in routes:
                result = await self.test_protected_route(role, route)
                self.results.append(result)
                icon = "✅" if result.status == "pass" else "❌" if result.status == "fail" else "⚠️"
                logger.info(f"{icon} {result.name}: {result.status} - {result.details[:60]}")
                
        # Summary
        logger.info("\n" + "=" * 70)
        logger.info("ITERATION 3 SUMMARY")
        logger.info("=" * 70)
        
        total = len(self.results)
        passed = len([r for r in self.results if r.status == "pass"])
        failed = len([r for r in self.results if r.status == "fail"])
        skipped = len([r for r in self.results if r.status == "skip"])
        
        logger.info(f"Total Tests: {total}")
        logger.info(f"✅ Passed: {passed}")
        logger.info(f"❌ Failed: {failed}")
        logger.info(f"⚠️ Skipped: {skipped}")
        logger.info(f"Success Rate: {passed/max(total,1)*100:.1f}%")
        
        if failed == 0:
            logger.info("\n🎉 ALL TESTS PASSED - SYSTEM STABLE")
            verdict = "STABLE"
        elif failed <= 2:
            logger.info("\n⚠️ MOSTLY STABLE - Minor issues remain")
            verdict = "MOSTLY_STABLE"
        else:
            logger.info("\n❌ ISSUES REMAIN - Needs more work")
            verdict = "UNSTABLE"
            
        # Save report
        report = {
            'timestamp': datetime.now().isoformat(),
            'iteration': 3,
            'summary': {'total': total, 'passed': passed, 'failed': failed, 'skipped': skipped},
            'verdict': verdict,
            'results': [asdict(r) for r in self.results]
        }
        
        with open('iteration3_report.json', 'w') as f:
            json.dump(report, f, indent=2)
            
        logger.info("\n📁 Report saved: iteration3_report.json")
        
        await self.cleanup()
        
        return verdict == "STABLE"
        
    async def cleanup(self):
        if self.context:
            await self.context.close()
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()

async def main():
    test = Iteration3FinalTest()
    stable = await test.run()
    
    if stable:
        logger.info("\n✅ QA LOOP COMPLETE - System is stable")
    else:
        logger.info("\n⚠️  QA LOOP INCOMPLETE - Issues remain")

if __name__ == "__main__":
    asyncio.run(main())
