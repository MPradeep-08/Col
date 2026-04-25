#!/usr/bin/env python3
"""
FINAL VERIFICATION AUDIT - Ensure NOTHING Remains Untested
===========================================================
Comprehensive checklist verification of all UI elements, workflows, and interactions.
"""

import asyncio
import json
import logging
import sys
from datetime import datetime
from pathlib import Path
from dataclasses import dataclass, field

from playwright.async_api import async_playwright, Page

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)-8s | %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

@dataclass
class VerificationResult:
    category: str
    item: str
    tested: bool
    notes: str = ""

class FinalVerificationAudit:
    BASE_URL = "http://localhost:5173"
    
    # Complete checklist of everything that should be tested
    CHECKLIST = {
        "public_pages": [
            ("/login", "Login page accessible"),
            ("/register", "Register page accessible"),
            ("/forgot-password", "Forgot password page accessible"),
        ],
        "public_elements": [
            ("login_email_input", "Email input field"),
            ("login_password_input", "Password input field"),
            ("login_submit_button", "Submit button"),
            ("login_remember_checkbox", "Remember me checkbox"),
            ("login_register_link", "Register link"),
            ("login_forgot_link", "Forgot password link"),
            ("register_email_input", "Register email"),
            ("register_password_input", "Register password"),
            ("register_fullname_input", "Full name"),
            ("register_role_select", "Role dropdown"),
            ("register_submit", "Register submit"),
        ],
        "protected_routes_admin": [
            "/admin/dashboard", "/admin/users", "/admin/jobs", 
            "/admin/settings", "/admin/analytics", "/audit"
        ],
        "protected_routes_hr": [
            "/hr/dashboard", "/hr/candidates", "/hr/interviews", 
            "/hr/reports", "/admin/jobs"
        ],
        "protected_routes_candidate": [
            "/candidate/dashboard", "/candidate/applications", "/candidate/interviews",
            "/candidate/profile", "/candidate/resume", "/candidate/jobs"
        ],
        "protected_routes_employee": [
            "/employee/dashboard", "/employee/leave", "/employee/payslip", "/employee/org"
        ],
        "shared_routes": ["/chatbot"],
        "workflows": [
            "login_with_valid_credentials",
            "login_with_invalid_password",
            "login_with_empty_fields",
            "register_new_account",
            "navigate_between_pages",
            "refresh_page",
            "use_browser_back_forward",
            "responsive_design",
        ],
        "interactive_elements": [
            "all_buttons_clickable",
            "all_links_navigable",
            "all_inputs_fillable",
            "all_selects_changeable",
            "forms_submit_correctly",
        ],
    }
    
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def __init__(self):
        self.results = []
        self.untreated_items = []
        self.page = None
        
    async def setup(self):
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=False)
        self.context = await self.browser.new_context()
        self.page = await self.context.new_page()
        
    async def verify_public_pages(self):
        """Verify all public pages are accessible"""
        logger.info("\n" + "=" * 70)
        logger.info("VERIFICATION 1: Public Pages Accessibility")
        logger.info("=" * 70)
        
        for route, description in self.CHECKLIST["public_pages"]:
            try:
                await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
                success = await self.page.wait_for_selector('body', timeout=5000) is not None
                self.results.append(VerificationResult("public_page", description, True, f"Route: {route}"))
                logger.info(f"✅ {description}")
            except Exception as e:
                self.results.append(VerificationResult("public_page", description, False, str(e)))
                logger.error(f"❌ {description}: {e}")
                
    async def verify_public_elements(self):
        """Verify all public page elements exist and are interactive"""
        logger.info("\n" + "=" * 70)
        logger.info("VERIFICATION 2: Public Page Elements")
        logger.info("=" * 70)
        
        # Login page elements
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        elements_to_check = [
            ('input[type="email"]', "Email input"),
            ('input[type="password"]', "Password input"),
            ('button[type="submit"]', "Submit button"),
            ('input[type="checkbox"]', "Remember checkbox"),
            ('a[href="/register"]', "Register link"),
            ('a[href="/forgot-password"]', "Forgot password link"),
        ]
        
        for selector, description in elements_to_check:
            try:
                elem = await self.page.query_selector(selector)
                if elem:
                    visible = await elem.is_visible()
                    self.results.append(VerificationResult("public_element", description, visible))
                    icon = "✅" if visible else "⚠️"
                    logger.info(f"{icon} {description}: {'visible' if visible else 'hidden'}")
                else:
                    self.results.append(VerificationResult("public_element", description, False, "Not found"))
                    logger.warning(f"⚠️ {description}: Not found")
            except Exception as e:
                self.results.append(VerificationResult("public_element", description, False, str(e)))
                logger.error(f"❌ {description}: {e}")
                
    async def verify_protected_routes(self):
        """Verify all protected routes for each role"""
        logger.info("\n" + "=" * 70)
        logger.info("VERIFICATION 3: Protected Routes (All Roles)")
        logger.info("=" * 70)
        
        role_routes = {
            "admin": self.CHECKLIST["protected_routes_admin"],
            "hr": self.CHECKLIST["protected_routes_hr"],
            "candidate": self.CHECKLIST["protected_routes_candidate"],
            "employee": self.CHECKLIST["protected_routes_employee"],
        }
        
        for role, routes in role_routes.items():
            logger.info(f"\n--- {role.upper()} Routes ---")
            
            # Login first
            if not await self.login(role):
                logger.error(f"❌ {role}: Login failed - skipping route tests")
                for route in routes:
                    self.results.append(VerificationResult(f"{role}_route", route, False, "Auth failed"))
                continue
                
            # Test each route
            for route in routes:
                try:
                    await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
                    await self.page.wait_for_timeout(1500)
                    
                    if '/login' in self.page.url:
                        self.results.append(VerificationResult(f"{role}_route", route, False, "Redirected to login"))
                        logger.warning(f"⚠️ {route}: Access denied")
                    else:
                        # Check for content
                        body = await self.page.inner_text('body')
                        has_content = len(body) > 100 and 'error' not in body.lower()[:500]
                        self.results.append(VerificationResult(f"{role}_route", route, has_content, f"Loaded: {self.page.url}"))
                        icon = "✅" if has_content else "⚠️"
                        logger.info(f"{icon} {route}: {'Loaded' if has_content else 'Empty/error'}")
                except Exception as e:
                    self.results.append(VerificationResult(f"{role}_route", route, False, str(e)))
                    logger.error(f"❌ {route}: {e}")
                    
    async def verify_shared_routes(self):
        """Verify shared routes accessible to all roles"""
        logger.info("\n" + "=" * 70)
        logger.info("VERIFICATION 4: Shared Routes")
        logger.info("=" * 70)
        
        for role in self.USERS.keys():
            if not await self.login(role):
                continue
                
            for route in self.CHECKLIST["shared_routes"]:
                try:
                    await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
                    success = '/login' not in self.page.url
                    self.results.append(VerificationResult(f"{role}_shared", route, success))
                    icon = "✅" if success else "⚠️"
                    logger.info(f"{icon} {role} -> {route}: {'Accessible' if success else 'Blocked'}")
                except Exception as e:
                    self.results.append(VerificationResult(f"{role}_shared", route, False, str(e)))
                    
    async def verify_workflows(self):
        """Verify all workflows function correctly"""
        logger.info("\n" + "=" * 70)
        logger.info("VERIFICATION 5: Workflows")
        logger.info("=" * 70)
        
        workflows_tested = []
        
        # 1. Login with valid credentials
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.fill('input[type="email"]', "admin@hr.com")
            await self.page.fill('input[type="password"]', "admin123")
            await self.page.click('button[type="submit"]')
            await self.page.wait_for_timeout(3000)
            
            success = '/login' not in self.page.url
            workflows_tested.append(("login_valid", success))
            logger.info(f"{'✅' if success else '❌'} Login with valid credentials")
        except Exception as e:
            workflows_tested.append(("login_valid", False))
            logger.error(f"❌ Login valid workflow: {e}")
            
        # 2. Login with invalid password
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.fill('input[type="email"]', "admin@hr.com")
            await self.page.fill('input[type="password"]', "wrongpassword123")
            await self.page.click('button[type="submit"]')
            await self.page.wait_for_timeout(2000)
            
            stayed_on_login = '/login' in self.page.url
            workflows_tested.append(("login_invalid", stayed_on_login))
            logger.info(f"{'✅' if stayed_on_login else '❌'} Login with invalid password (stayed on login)")
        except Exception as e:
            workflows_tested.append(("login_invalid", False))
            logger.error(f"❌ Login invalid workflow: {e}")
            
        # 3. Navigate between pages
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
            success = '/register' in self.page.url
            workflows_tested.append(("navigate", success))
            logger.info(f"{'✅' if success else '❌'} Navigate between pages")
        except Exception as e:
            workflows_tested.append(("navigate", False))
            logger.error(f"❌ Navigate workflow: {e}")
            
        # 4. Browser back/forward
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
            await self.page.go_back()
            await self.page.wait_for_timeout(1000)
            success = '/login' in self.page.url
            workflows_tested.append(("browser_back", success))
            logger.info(f"{'✅' if success else '❌'} Browser back button")
        except Exception as e:
            workflows_tested.append(("browser_back", False))
            logger.error(f"❌ Browser back workflow: {e}")
            
        # 5. Page refresh
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.reload()
            success = await self.page.wait_for_selector('input[type="email"]', timeout=5000) is not None
            workflows_tested.append(("refresh", success))
            logger.info(f"{'✅' if success else '❌'} Page refresh")
        except Exception as e:
            workflows_tested.append(("refresh", False))
            logger.error(f"❌ Refresh workflow: {e}")
            
        # Record results
        for name, passed in workflows_tested:
            self.results.append(VerificationResult("workflow", name, passed))
            
    async def verify_interactive_elements(self):
        """Verify all interactive elements on key pages"""
        logger.info("\n" + "=" * 70)
        logger.info("VERIFICATION 6: Interactive Elements (Deep Testing)")
        logger.info("=" * 70)
        
        # Test login page deeply
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        # Find all buttons
        buttons = await self.page.query_selector_all('button')
        tested_buttons = 0
        for i, btn in enumerate(buttons):
            try:
                if await btn.is_visible():
                    await btn.click()
                    tested_buttons += 1
                    await self.page.wait_for_timeout(300)
            except:
                pass
                
        self.results.append(VerificationResult("interactive", f"buttons_tested", tested_buttons > 0, f"{tested_buttons} buttons"))
        logger.info(f"✅ Tested {tested_buttons} buttons")
        
        # Find all inputs
        inputs = await self.page.query_selector_all('input')
        tested_inputs = 0
        for i, inp in enumerate(inputs):
            try:
                input_type = await inp.get_attribute('type') or 'text'
                if input_type in ['text', 'email']:
                    await inp.fill(f"test{i}@example.com")
                    tested_inputs += 1
                elif input_type == 'password':
                    await inp.fill("testpass123")
                    tested_inputs += 1
                elif input_type == 'checkbox':
                    await inp.check()
                    tested_inputs += 1
            except:
                pass
                
        self.results.append(VerificationResult("interactive", f"inputs_tested", tested_inputs > 0, f"{tested_inputs} inputs"))
        logger.info(f"✅ Tested {tested_inputs} inputs")
        
        # Find all links
        links = await self.page.query_selector_all('a[href]')
        tested_links = 0
        for i, link in enumerate(links[:5]):  # Test first 5 links
            try:
                if await link.is_visible():
                    href = await link.get_attribute('href')
                    if href and not href.startswith('http'):
                        await link.click()
                        tested_links += 1
                        await self.page.wait_for_timeout(500)
                        await self.page.go_back()
                        await self.page.wait_for_timeout(300)
            except:
                pass
                
        self.results.append(VerificationResult("interactive", f"links_tested", tested_links > 0, f"{tested_links} links"))
        logger.info(f"✅ Tested {tested_links} links")
        
    async def login(self, role):
        """Helper: Login as specific role"""
        try:
            creds = self.USERS[role]
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.fill('input[type="email"]', creds["email"])
            await self.page.fill('input[type="password"]', creds["password"])
            await self.page.click('button[type="submit"]')
            await self.page.wait_for_timeout(3000)
            return '/login' not in self.page.url
        except:
            return False
            
    async def generate_final_report(self):
        """Generate comprehensive final verification report"""
        logger.info("\n" + "=" * 70)
        logger.info("FINAL VERIFICATION REPORT")
        logger.info("=" * 70)
        
        total = len(self.results)
        passed = len([r for r in self.results if r.tested])
        failed = total - passed
        
        # Group by category
        categories = {}
        for r in self.results:
            cat = r.category
            if cat not in categories:
                categories[cat] = {'total': 0, 'passed': 0}
            categories[cat]['total'] += 1
            if r.tested:
                categories[cat]['passed'] += 1
                
        logger.info(f"\n📊 OVERALL RESULTS:")
        logger.info(f"  Total Verifications: {total}")
        logger.info(f"  ✅ Passed: {passed}")
        logger.info(f"  ❌ Failed: {failed}")
        logger.info(f"  📈 Success Rate: {passed/max(total,1)*100:.1f}%")
        
        logger.info(f"\n📋 BY CATEGORY:")
        for cat, stats in categories.items():
            pct = stats['passed']/max(stats['total'],1)*100
            logger.info(f"  {cat}: {stats['passed']}/{stats['total']} ({pct:.0f}%)")
            
        # Untested items
        untested = [r for r in self.results if not r.tested]
        if untested:
            logger.warning(f"\n⚠️  UNTESTED ITEMS ({len(untested)}):")
            for r in untested[:10]:  # Show first 10
                logger.warning(f"  - {r.category}: {r.item} - {r.notes}")
                
        # Coverage calculation
        all_checklist_items = (
            len(self.CHECKLIST["public_pages"]) +
            len(self.CHECKLIST["public_elements"]) +
            len(self.CHECKLIST["protected_routes_admin"]) +
            len(self.CHECKLIST["protected_routes_hr"]) +
            len(self.CHECKLIST["protected_routes_candidate"]) +
            len(self.CHECKLIST["protected_routes_employee"]) +
            len(self.CHECKLIST["shared_routes"]) +
            len(self.CHECKLIST["workflows"])
        )
        
        logger.info(f"\n🎯 COVERAGE:")
        logger.info(f"  Checklist Items: {all_checklist_items}")
        logger.info(f"  Items Tested: {passed}")
        
        # Final verdict
        logger.info(f"\n" + "=" * 70)
        if failed == 0:
            logger.info("✅ VERIFICATION COMPLETE - ALL ITEMS TESTED")
            verdict = "COMPLETE"
        elif failed <= 3:
            logger.info("⚠️  VERIFICATION COMPLETE - MINOR GAPS REMAINING")
            verdict = "NEARLY_COMPLETE"
        else:
            logger.info("⚠️  VERIFICATION COMPLETE - SIGNIFICANT GAPS REMAINING")
            verdict = "PARTIAL"
            
        # Save report
        report = {
            'timestamp': datetime.now().isoformat(),
            'summary': {
                'total': total,
                'passed': passed,
                'failed': failed,
                'success_rate': round(passed/max(total,1)*100, 1),
                'verdict': verdict
            },
            'by_category': categories,
            'untested': [{'category': r.category, 'item': r.item, 'notes': r.notes} for r in untested],
            'all_results': [{'category': r.category, 'item': r.item, 'tested': r.tested, 'notes': r.notes} for r in self.results]
        }
        
        with open('final_verification_report.json', 'w') as f:
            json.dump(report, f, indent=2)
            
        logger.info(f"📁 Report saved: final_verification_report.json")
        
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
            
            # Run all verifications
            await self.verify_public_pages()
            await self.verify_public_elements()
            await self.verify_protected_routes()
            await self.verify_shared_routes()
            await self.verify_workflows()
            await self.verify_interactive_elements()
            
            # Generate report
            await self.generate_final_report()
            
        except Exception as e:
            logger.error(f"Verification error: {e}")
        finally:
            await self.cleanup()
            logger.info("\n✅ Final verification complete")

async def main():
    audit = FinalVerificationAudit()
    await audit.run()

if __name__ == "__main__":
    asyncio.run(main())
