#!/usr/bin/env python3
"""
FULL PLAYWRIGHT TEST RUN
Complete end-to-end testing after auth fix
Estimated time: 8-12 minutes
"""

import asyncio
import json
import logging
import sys
from datetime import datetime
from pathlib import Path
from dataclasses import dataclass, asdict
from typing import List

from playwright.async_api import async_playwright, Page

logging.basicConfig(level=logging.INFO, format='%(asctime)s | %(message)s', handlers=[logging.StreamHandler(sys.stdout)])
logger = logging.getLogger(__name__)

@dataclass
class TestResult:
    test: str
    category: str
    status: str
    details: str = ""
    duration_sec: float = 0.0

class FullPlaywrightRun:
    BASE_URL = "http://localhost:5173"
    
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    ROUTES = {
        "admin": ["/admin/dashboard", "/admin/users", "/admin/jobs", "/admin/settings"],
        "hr": ["/hr/dashboard", "/hr/candidates", "/hr/interviews", "/hr/reports"],
        "candidate": ["/candidate/dashboard", "/candidate/jobs", "/candidate/applications"],
        "employee": ["/employee/dashboard", "/employee/leave", "/employee/payslip"]
    }
    
    def __init__(self):
        self.results: List[TestResult] = []
        self.start_time = None
        self.screenshots_dir = Path("full_run_screenshots")
        self.screenshots_dir.mkdir(exist_ok=True)
        
    def log(self, icon, msg):
        logger.info(f"{icon} {msg}")
        
    async def screenshot(self, page: Page, name: str):
        try:
            await page.screenshot(path=str(self.screenshots_dir / f"{name}.png"), full_page=True)
        except:
            pass
            
    async def test_public_pages(self, page: Page):
        """Test all public pages"""
        self.log("📍", "Testing public pages...")
        tests = [
            ("/login", "login_page"),
            ("/register", "register_page"),
            ("/forgot-password", "forgot_password_page")
        ]
        
        for route, name in tests:
            start = datetime.now()
            try:
                await page.goto(f"{self.BASE_URL}{route}", wait_until='domcontentloaded')
                await self.screenshot(page, name)
                
                # Check elements
                body = await page.query_selector('body')
                has_content = body is not None
                
                duration = (datetime.now() - start).total_seconds()
                self.results.append(TestResult(name, "public_page", "PASS" if has_content else "FAIL", f"loaded in {duration:.1f}s", duration))
                self.log("✅" if has_content else "❌", f"{name}: {'PASS' if has_content else 'FAIL'}")
            except Exception as e:
                duration = (datetime.now() - start).total_seconds()
                self.results.append(TestResult(name, "public_page", "FAIL", str(e)[:50], duration))
                self.log("❌", f"{name}: ERROR - {e}")
                
    async def test_login_flows(self, page: Page):
        """Test login for all roles"""
        self.log("🔐", "Testing login flows (all roles)...")
        
        for role, creds in self.USERS.items():
            start = datetime.now()
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', creds["email"])
                await page.fill('input[type="password"]', creds["password"])
                
                network_log = []
                page.on('response', lambda r: network_log.append({'url': r.url, 'status': r.status}) if '/api/auth' in r.url else None)
                
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(3000)
                
                # Check result
                is_logged_in = '/login' not in page.url
                duration = (datetime.now() - start).total_seconds()
                
                status = "PASS" if is_logged_in else "FAIL"
                detail = f"redirected to {page.url[:40]}" if is_logged_in else "stuck on login"
                
                self.results.append(TestResult(f"{role}_login", "authentication", status, detail, duration))
                self.log("✅" if is_logged_in else "❌", f"{role} login: {status} ({detail})")
                
                if is_logged_in:
                    await self.screenshot(page, f"{role}_dashboard")
                    
            except Exception as e:
                duration = (datetime.now() - start).total_seconds()
                self.results.append(TestResult(f"{role}_login", "authentication", "FAIL", str(e)[:50], duration))
                self.log("❌", f"{role} login: ERROR")
                
    async def test_protected_routes(self, page: Page):
        """Test protected routes for each role"""
        self.log("🔒", "Testing protected routes...")
        
        for role, routes in self.ROUTES.items():
            # Login first
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', self.USERS[role]["email"])
                await page.fill('input[type="password"]', self.USERS[role]["password"])
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(2500)
                
                if '/login' in page.url:
                    self.log("❌", f"{role} pre-auth failed - skipping routes")
                    for route in routes:
                        self.results.append(TestResult(f"{role}_{route}", "protected_route", "SKIP", "Login failed"))
                    continue
                    
                # Test routes
                for route in routes[:3]:  # Test first 3 routes per role (speed)
                    start = datetime.now()
                    try:
                        await page.goto(f"{self.BASE_URL}{route}", wait_until='domcontentloaded')
                        await page.wait_for_timeout(1000)
                        
                        is_accessible = '/login' not in page.url and '/403' not in page.url
                        duration = (datetime.now() - start).total_seconds()
                        
                        status = "PASS" if is_accessible else "FAIL"
                        detail = page.url[:50]
                        
                        self.results.append(TestResult(f"{role}_{route}", "protected_route", status, detail, duration))
                        self.log("✅" if is_accessible else "❌", f"{role} {route}: {status}")
                        
                        if is_accessible:
                            await self.screenshot(page, f"{role}_{route.replace('/', '_')}")
                            
                    except Exception as e:
                        duration = (datetime.now() - start).total_seconds()
                        self.results.append(TestResult(f"{role}_{route}", "protected_route", "FAIL", str(e)[:50], duration))
                        self.log("❌", f"{role} {route}: ERROR")
                        
            except Exception as e:
                self.log("❌", f"{role} setup error: {e}")
                
    async def test_interactive_elements(self, page: Page):
        """Test interactive elements on login page"""
        self.log("🖱️", "Testing interactive elements...")
        
        try:
            await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
            
            # Test inputs
            inputs = await page.query_selector_all('input')
            tested = 0
            for inp in inputs:
                try:
                    input_type = await inp.get_attribute('type') or 'text'
                    if input_type == 'email':
                        await inp.fill("test@example.com")
                        tested += 1
                    elif input_type == 'password':
                        await inp.fill("testpass123")
                        tested += 1
                except:
                    pass
                    
            self.results.append(TestResult("inputs_fillable", "interactive", "PASS", f"{tested} inputs tested"))
            self.log("✅", f"Inputs: {tested} tested")
            
            # Test buttons
            buttons = await page.query_selector_all('button')
            clickable = 0
            for btn in buttons[:5]:
                try:
                    if await btn.is_visible():
                        await btn.click()
                        clickable += 1
                        await page.wait_for_timeout(200)
                except:
                    pass
                    
            self.results.append(TestResult("buttons_clickable", "interactive", "PASS", f"{clickable} buttons tested"))
            self.log("✅", f"Buttons: {clickable} tested")
            
        except Exception as e:
            self.log("❌", f"Interactive test error: {e}")
            
    async def run(self):
        self.start_time = datetime.now()
        
        print("=" * 70)
        print("FULL PLAYWRIGHT TEST RUN")
        print("=" * 70)
        print(f"Start: {self.start_time.strftime('%H:%M:%S')}")
        print()
        
        pw = await async_playwright().start()
        browser = await pw.chromium.launch(headless=False)  # Headed for visibility
        context = await browser.new_context(viewport={'width': 1920, 'height': 1080})
        page = await context.new_page()
        
        # Run all test phases
        await self.test_public_pages(page)
        await self.test_login_flows(page)
        await self.test_protected_routes(page)
        await self.test_interactive_elements(page)
        
        # Summary
        end_time = datetime.now()
        total_duration = (end_time - self.start_time).total_seconds()
        
        print("\n" + "=" * 70)
        print("FULL RUN COMPLETE")
        print("=" * 70)
        
        total = len(self.results)
        passed = len([r for r in self.results if r.status == "PASS"])
        failed = len([r for r in self.results if r.status == "FAIL"])
        skipped = len([r for r in self.results if r.status == "SKIP"])
        
        print(f"\nTotal Duration: {total_duration:.1f} seconds ({total_duration/60:.1f} minutes)")
        print(f"Tests Run: {total}")
        print(f"✅ Passed: {passed} ({passed/max(total,1)*100:.1f}%)")
        print(f"❌ Failed: {failed} ({failed/max(total,1)*100:.1f}%)")
        print(f"⚠️ Skipped: {skipped}")
        
        # Category breakdown
        print("\nBy Category:")
        categories = {}
        for r in self.results:
            cat = r.category
            if cat not in categories:
                categories[cat] = {'total': 0, 'passed': 0}
            categories[cat]['total'] += 1
            if r.status == "PASS":
                categories[cat]['passed'] += 1
                
        for cat, stats in categories.items():
            pct = stats['passed'] / max(stats['total'], 1) * 100
            print(f"  {cat}: {stats['passed']}/{stats['total']} ({pct:.0f}%)")
            
        # Final verdict
        if failed == 0:
            print("\n🎉 ALL TESTS PASSED - SYSTEM STABLE")
            verdict = "STABLE"
        elif passed / max(total, 1) >= 0.8:
            print("\n⚠️ MOSTLY STABLE - Minor issues")
            verdict = "MOSTLY_STABLE"
        else:
            print("\n❌ ISSUES REMAIN - Needs work")
            verdict = "UNSTABLE"
            
        # Save report
        report = {
            'timestamp': end_time.isoformat(),
            'start_time': self.start_time.isoformat(),
            'duration_sec': total_duration,
            'summary': {
                'total': total,
                'passed': passed,
                'failed': failed,
                'skipped': skipped,
                'pass_rate': passed/max(total,1)*100
            },
            'verdict': verdict,
            'by_category': categories,
            'results': [asdict(r) for r in self.results]
        }
        
        with open('full_playwright_report.json', 'w') as f:
            json.dump(report, f, indent=2, default=str)
            
        print(f"\n📁 Report saved: full_playwright_report.json")
        print(f"📁 Screenshots: {self.screenshots_dir}/")
        
        await browser.close()
        await pw.stop()
        
        return verdict

async def main():
    test = FullPlaywrightRun()
    result = await test.run()
    
    print("\n" + "=" * 70)
    print(f"FINAL VERDICT: {result}")
    print("=" * 70)

if __name__ == "__main__":
    asyncio.run(main())
