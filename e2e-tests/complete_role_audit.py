#!/usr/bin/env python3
"""
COMPLETE ROLE-BASED AUDIT
Tests ALL authenticated routes and workflows for each role
"""

import asyncio
import json
import logging
import sys
from datetime import datetime
from pathlib import Path
from dataclasses import dataclass, field, asdict

from playwright.async_api import async_playwright, Page, Browser, BrowserContext

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)-8s | %(message)s',
    handlers=[
        logging.FileHandler('complete_role_audit.log', mode='w'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

@dataclass
class TestResult:
    role: str
    route: str
    test_type: str
    status: str
    details: str = ""

class CompleteRoleAudit:
    BASE_URL = "http://localhost:5173"
    
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    ROUTES = {
        "admin": [
            "/admin/dashboard", "/admin/users", "/admin/jobs", "/admin/settings", 
            "/admin/analytics", "/audit"
        ],
        "hr": [
            "/hr/dashboard", "/hr/candidates", "/hr/interviews", "/hr/reports",
            "/admin/jobs"
        ],
        "candidate": [
            "/candidate/dashboard", "/candidate/applications", "/candidate/interviews",
            "/candidate/profile", "/candidate/resume", "/candidate/jobs"
        ],
        "employee": [
            "/employee/dashboard", "/employee/leave", "/employee/payslip", "/employee/org"
        ]
    }
    
    SHARED = ["/chatbot"]
    
    def __init__(self):
        self.browser = None
        self.context = None
        self.page = None
        self.results = []
        self.screenshots_dir = Path("role_audit_screenshots")
        self.screenshots_dir.mkdir(exist_ok=True)
        
    async def setup(self):
        logger.info("=" * 70)
        logger.info("COMPLETE ROLE AUDIT - Starting")
        logger.info("=" * 70)
        
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=False)
        self.context = await self.browser.new_context(viewport={'width': 1920, 'height': 1080})
        self.page = await self.context.new_page()
        
    async def screenshot(self, name):
        await self.page.screenshot(path=str(self.screenshots_dir / f"{name}.png"), full_page=True)
        
    async def login(self, role):
        """Login as specific role"""
        creds = self.USERS[role]
        
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        try:
            await self.page.fill('input[type="email"]', creds["email"])
            await self.page.fill('input[type="password"]', creds["password"])
            await self.page.click('button[type="submit"]')
            await self.page.wait_for_timeout(3000)
            
            return '/login' not in self.page.url
        except Exception as e:
            logger.error(f"Login error for {role}: {e}")
            return False
            
    async def test_route(self, role, route):
        """Test a specific route for a role"""
        try:
            await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
            await self.page.wait_for_timeout(2000)
            
            current = self.page.url
            
            if '/login' in current:
                return TestResult(role, route, "access", "blocked", "Redirected to login")
            elif '/403' in current or '/unauthorized' in current:
                return TestResult(role, route, "access", "denied", "Access forbidden")
            else:
                # Discover elements on page
                buttons = await self.page.query_selector_all('button')
                links = await self.page.query_selector_all('a')
                inputs = await self.page.query_selector_all('input')
                
                await self.screenshot(f"{role}_{route.replace('/', '_')}")
                
                return TestResult(role, route, "access", "success", 
                                f"Found {len(buttons)} buttons, {len(links)} links, {len(inputs)} inputs")
        except Exception as e:
            return TestResult(role, route, "access", "error", str(e))
            
    async def test_role(self, role):
        """Test all routes for a role"""
        logger.info(f"\n{'=' * 70}")
        logger.info(f"Testing {role.upper()} Role")
        logger.info(f"{'=' * 70}")
        
        # Login
        if not await self.login(role):
            logger.error(f"❌ {role} login failed")
            self.results.append(TestResult(role, "login", "auth", "failed", "Could not authenticate"))
            return
            
        logger.info(f"✅ {role} logged in successfully")
        
        # Test role routes
        routes = self.ROUTES.get(role, [])
        for route in routes:
            result = await self.test_route(role, route)
            self.results.append(result)
            
            icon = "✅" if result.status == "success" else "⚠️" if result.status == "blocked" else "❌"
            logger.info(f"  {icon} {route}: {result.status} - {result.details[:60]}")
            
        # Test shared routes
        for route in self.SHARED:
            result = await self.test_route(role, route)
            self.results.append(result)
            icon = "✅" if result.status == "success" else "⚠️"
            logger.info(f"  {icon} {route} (shared): {result.status}")
            
    async def interactive_test(self, role):
        """Test interactive elements on main dashboard"""
        logger.info(f"\n  Interactive testing for {role}...")
        
        dashboard_routes = {
            "admin": "/admin/dashboard",
            "hr": "/hr/dashboard", 
            "candidate": "/candidate/dashboard",
            "employee": "/employee/dashboard"
        }
        
        route = dashboard_routes.get(role)
        if not route:
            return
            
        await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
        
        # Find and test all buttons
        buttons = await self.page.query_selector_all('button')
        tested = 0
        
        for i, btn in enumerate(buttons[:10]):  # Test first 10 buttons
            try:
                if not await btn.is_visible():
                    continue
                    
                text = await btn.inner_text()
                await btn.click()
                await self.page.wait_for_timeout(500)
                
                self.results.append(TestResult(role, f"button_{i}", "click", "success", text.strip()[:30]))
                tested += 1
            except:
                pass
                
        logger.info(f"    Tested {tested} buttons")
        
    async def generate_report(self):
        logger.info(f"\n{'=' * 70}")
        logger.info("FINAL REPORT")
        logger.info(f"{'=' * 70}")
        
        total = len(self.results)
        success = len([r for r in self.results if r.status == "success"])
        failed = len([r for r in self.results if r.status == "failed"])
        blocked = len([r for r in self.results if r.status == "blocked"])
        
        logger.info(f"\n📊 RESULTS:")
        logger.info(f"  Total Tests: {total}")
        logger.info(f"  ✅ Success: {success}")
        logger.info(f"  ❌ Failed: {failed}")
        logger.info(f"  ⚠️  Blocked: {blocked}")
        
        # By role
        for role in self.USERS.keys():
            role_results = [r for r in self.results if r.role == role]
            role_success = len([r for r in role_results if r.status == "success"])
            logger.info(f"  {role}: {role_success}/{len(role_results)} passed")
            
        # Save report
        report = {
            'timestamp': datetime.now().isoformat(),
            'summary': {'total': total, 'success': success, 'failed': failed, 'blocked': blocked},
            'details': [asdict(r) for r in self.results]
        }
        
        with open('complete_role_audit_report.json', 'w') as f:
            json.dump(report, f, indent=2)
            
        logger.info("\n📁 Report saved: complete_role_audit_report.json")
        
    async def cleanup(self):
        if self.context:
            await self.context.close()
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()
            
    async def run(self):
        try:
            await self.setup()
            
            for role in self.USERS.keys():
                await self.test_role(role)
                await self.interactive_test(role)
                
            await self.generate_report()
            
        except Exception as e:
            logger.error(f"Audit error: {e}")
        finally:
            await self.cleanup()
            logger.info("\n✅ Complete role audit finished")

async def main():
    audit = CompleteRoleAudit()
    await audit.run()

if __name__ == "__main__":
    asyncio.run(main())
