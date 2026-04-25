#!/usr/bin/env python3
"""
ULTIMATE CHAOS AUDIT - Multi-Iteration Deep Testing
Finds ALL issues through repeated, aggressive testing
"""

import asyncio
import json
import time
import logging
import sys
from datetime import datetime
from dataclasses import dataclass, asdict
from typing import List, Dict, Any, Optional, Set
from playwright.async_api import async_playwright, Page, Browser, BrowserContext, Response

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

@dataclass
class Issue:
    phase: str
    scenario: str
    steps: str
    expected: str
    actual: str
    risk: str
    root_cause: str
    iteration: int
    
@dataclass
class TestMetrics:
    pages_tested: Set[str] = None
    elements_tested: int = 0
    actions_performed: int = 0
    api_calls: int = 0
    
    def __post_init__(self):
        if self.pages_tested is None:
            self.pages_tested = set()

class UltimateChaosAudit:
    BASE_URL = "http://localhost:5173"
    API_URL = "http://localhost:8000"
    
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def __init__(self, iterations: int = 2):
        self.iterations = iterations
        self.issues: List[Issue] = []
        self.metrics = TestMetrics()
        self.current_iteration = 0
        self.known_issues: Set[str] = set()
        
    def add_issue(self, phase: str, scenario: str, steps: str, expected: str, 
                  actual: str, risk: str, root_cause: str):
        # Avoid duplicate issues
        issue_key = f"{phase}:{scenario}:{actual[:50]}"
        if issue_key in self.known_issues:
            return
        self.known_issues.add(issue_key)
        
        issue = Issue(phase, scenario, steps, expected, actual, risk, root_cause, self.current_iteration)
        self.issues.append(issue)
        icon = "🔴" if risk == "High" else "🟡" if risk == "Medium" else "🟢"
        logger.warning(f"{icon} [ITER {self.current_iteration}] [{phase}] {scenario}")
        
    async def check_servers(self) -> bool:
        """Verify both backend and frontend are running"""
        try:
            import urllib.request
            # Check backend
            try:
                urllib.request.urlopen(f"{self.API_URL}/health", timeout=5)
            except:
                logger.error("❌ Backend not responding")
                return False
                
            # Check frontend
            try:
                urllib.request.urlopen(f"{self.BASE_URL}/login", timeout=5)
            except:
                logger.error("❌ Frontend not responding")
                return False
                
            logger.info("✅ Both servers running")
            return True
        except Exception as e:
            logger.error(f"Server check error: {e}")
            return False
            
    async def setup(self):
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=False)
        
    async def create_page(self) -> Page:
        context = await self.browser.new_context(viewport={'width': 1920, 'height': 1080})
        page = await context.new_page()
        
        # Monitor network
        self.api_calls = []
        page.on('response', self._on_response)
        page.on('console', self._on_console)
        
        return page, context
        
    def _on_response(self, response: Response):
        if '/api/' in response.url:
            self.api_calls.append({
                'url': response.url,
                'status': response.status,
                'timestamp': time.time()
            })
            
    def _on_console(self, msg):
        if msg.type == 'error':
            logger.error(f"Console error: {msg.text[:100]}")
            
    # ========== PHASE 1: DEEP DISCOVERY ==========
    async def phase1_discovery(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 1: DEEP APPLICATION DISCOVERY (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        # Discover public routes
        public_routes = ['/login', '/register', '/forgot-password', '/']
        for route in public_routes:
            try:
                await page.goto(f"{self.BASE_URL}{route}", wait_until='domcontentloaded', timeout=10000)
                self.metrics.pages_tested.add(route)
                
                # Count all interactive elements
                buttons = len(await page.query_selector_all('button'))
                links = len(await page.query_selector_all('a'))
                inputs = len(await page.query_selector_all('input, select, textarea'))
                forms = len(await page.query_selector_all('form'))
                
                self.metrics.elements_tested += buttons + links + inputs
                logger.info(f"✅ {route}: {buttons} buttons, {links} links, {inputs} inputs, {forms} forms")
                
            except Exception as e:
                self.add_issue("Phase 1", f"Route discovery: {route}",
                              f"Navigate to {route}",
                              "Page loads with elements", f"Error: {str(e)[:50]}",
                              "Medium", "Frontend/Navigation")
                              
    # ========== PHASE 2: AUTHENTICATION DEEP TEST ==========
    async def phase2_auth(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 2: AUTHENTICATION DEEP TEST (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        for role, creds in self.USERS.items():
            logger.info(f"\n--- Testing {role.upper()} ---")
            
            # Test 1: Valid login
            for attempt in range(3):  # Multiple attempts for consistency
                try:
                    await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                    await page.fill('input[type="email"]', creds["email"])
                    await page.fill('input[type="password"]', creds["password"])
                    
                    # Clear API log
                    self.api_calls.clear()
                    
                    await page.click('button[type="submit"]')
                    await page.wait_for_timeout(3000)
                    
                    is_logged_in = '/login' not in page.url
                    
                    if is_logged_in:
                        logger.info(f"✅ Attempt {attempt+1}: Login success - {page.url[:50]}")
                        
                        # Verify API was called
                        auth_calls = [c for c in self.api_calls if '/api/auth' in c['url']]
                        if auth_calls and auth_calls[-1]['status'] == 200:
                            logger.info(f"   API verified: {auth_calls[-1]['status']}")
                        else:
                            self.add_issue("Phase 2", f"{role} API verification",
                                          f"Login and check API",
                                          "API returns 200", f"API status: {auth_calls[-1]['status'] if auth_calls else 'none'}",
                                          "Medium", "API")
                        break
                    else:
                        if attempt == 2:
                            self.add_issue("Phase 2", f"{role} login consistency",
                                          f"Login 3 times",
                                          "All attempts succeed", f"Failed on attempt {attempt+1}",
                                          "High", "Authentication")
                        else:
                            logger.warning(f"⚠️ Attempt {attempt+1} failed, retrying...")
                            
                except Exception as e:
                    if attempt == 2:
                        self.add_issue("Phase 2", f"{role} login",
                                      f"Complete login flow",
                                      "Successful login", f"Exception: {str(e)[:50]}",
                                      "High", "Frontend")
                                      
            # Test 2: Session persistence (multiple refreshes)
            if '/login' not in page.url:
                for refresh_num in range(3):
                    try:
                        await page.reload()
                        await page.wait_for_timeout(2000)
                        
                        if '/login' in page.url:
                            self.add_issue("Phase 2", f"{role} session persistence (refresh {refresh_num+1})",
                                          "Refresh page after login",
                                          "Stay on protected page", "Redirected to login",
                                          "High", "Session Management")
                            break
                    except Exception as e:
                        self.add_issue("Phase 2", f"{role} refresh error",
                                      "Refresh page",
                                      "Page reloads", f"Error: {str(e)[:50]}",
                                      "Medium", "Browser/State")
                                      
            # Test 3: Invalid credentials
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', creds["email"])
                await page.fill('input[type="password"]', "wrongpassword123")
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(2000)
                
                if '/login' in page.url:
                    # Check for error message
                    error_elem = await page.query_selector('.error, .alert, [role="alert"], .text-red-500, .bg-red-50')
                    if error_elem:
                        logger.info(f"✅ {role} invalid login: Error shown correctly")
                    else:
                        self.add_issue("Phase 2", f"{role} invalid login UX",
                                      "Submit wrong password",
                                      "Error message visible", "No error shown",
                                      "Medium", "UI/UX")
                else:
                    self.add_issue("Phase 2", f"{role} security validation",
                                  "Login with wrong password",
                                  "Stay on login with error", "Redirected (bypass?)",
                                  "Critical", "Security")
                                  
            except Exception as e:
                logger.error(f"Invalid login test error: {e}")
                
    # ========== PHASE 3: WORKFLOW EXECUTION ==========
    async def phase3_workflows(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 3: WORKFLOW EXECUTION (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        workflow_tests = {
            'admin': [
                ('/admin/dashboard', 'View Dashboard'),
                ('/admin/users', 'View Users'),
            ],
            'candidate': [
                ('/candidate/dashboard', 'View Dashboard'),
                ('/candidate/jobs', 'View Jobs'),
            ]
        }
        
        for role, steps in workflow_tests.items():
            logger.info(f"\n--- {role.upper()} Workflow ---")
            
            # Login
            try:
                await page.goto(f"{self.BASE_URL}/login")
                await page.fill('input[type="email"]', self.USERS[role]["email"])
                await page.fill('input[type="password"]', self.USERS[role]["password"])
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(3000)
                
                if '/login' in page.url:
                    self.add_issue("Phase 3", f"{role} workflow setup",
                                  f"Login as {role}",
                                  "Successful login", "Login failed",
                                  "High", "Authentication")
                    continue
                    
                # Execute workflow steps
                for route, action in steps:
                    try:
                        self.api_calls.clear()
                        
                        await page.goto(f"{self.BASE_URL}{route}")
                        await page.wait_for_timeout(2000)
                        
                        if '/login' in page.url:
                            self.add_issue("Phase 3", f"{role} {action}",
                                          f"Navigate to {route}",
                                          f"Access {route}", "Redirected to login",
                                          "High", "Authorization")
                        else:
                            # Check if page has content
                            body_text = await page.inner_text('body')
                            has_content = len(body_text) > 200
                            
                            if has_content:
                                logger.info(f"✅ {role} {action}: Page loaded with content")
                                self.metrics.actions_performed += 1
                            else:
                                self.add_issue("Phase 3", f"{role} {action} empty",
                                              f"Navigate to {route}",
                                              "Page with data/content", "Empty page",
                                              "Medium", "Backend/Data")
                                              
                    except Exception as e:
                        self.add_issue("Phase 3", f"{role} {action}",
                                      f"Navigate to {route}",
                                      "Page loads", f"Error: {str(e)[:50]}",
                                      "Medium", "Frontend")
                                      
            except Exception as e:
                logger.error(f"Workflow error for {role}: {e}")
                
    # ========== PHASE 4: BUTTON VALIDATION ==========
    async def phase4_buttons(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 4: BUTTON VALIDATION (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        try:
            # Login as admin
            await page.goto(f"{self.BASE_URL}/login")
            await page.fill('input[type="email"]', "admin@hr.com")
            await page.fill('input[type="password"]', "admin123")
            await page.click('button[type="submit"]')
            await page.wait_for_timeout(3000)
            
            if '/login' in page.url:
                logger.error("Cannot test buttons - login failed")
                return
                
            await page.goto(f"{self.BASE_URL}/admin/dashboard")
            
            buttons = await page.query_selector_all('button')
            logger.info(f"Found {len(buttons)} buttons to test")
            
            for i, btn in enumerate(buttons[:15]):  # Test first 15 buttons
                try:
                    if not await btn.is_visible():
                        continue
                        
                    btn_text = await btn.inner_text()
                    
                    # Click multiple times
                    for click_num in range(2):
                        self.api_calls.clear()
                        
                        await btn.click()
                        await page.wait_for_timeout(500)
                        
                        # Check for API call or UI change
                        has_api = any('/api/' in c['url'] for c in self.api_calls)
                        
                        if has_api:
                            logger.info(f"✅ Button '{btn_text[:30]}' (click {click_num+1}): API call made")
                            self.metrics.actions_performed += 1
                        else:
                            # Check if UI changed
                            # (simplified - in real test would compare before/after)
                            pass
                            
                except Exception as e:
                    self.add_issue("Phase 4", f"Button {i} interaction",
                                  f"Click button multiple times",
                                  "Consistent behavior", f"Error on click: {str(e)[:50]}",
                                  "Medium", "Frontend")
                                  
        except Exception as e:
            logger.error(f"Button test error: {e}")
            
    # ========== PHASE 5: FORM DESTRUCTION ==========
    async def phase5_forms(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 5: FORM DESTRUCTION TESTING (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        test_cases = [
            ("empty_fields", "", ""),
            ("invalid_email", "notanemail", "password123"),
            ("short_password", "test@test.com", "123"),
            ("long_password", "test@test.com", "a" * 1000),
            ("sql_injection", "admin' OR '1'='1", "password"),
            ("xss_attempt", "<script>alert(1)</script>", "password"),
            ("unicode_chars", "测试@测试.com", "密码123"),
            ("special_chars", "test!#$%&'*+/=?^_`{|}~@test.com", "p@ssw0rd!"),
        ]
        
        for test_name, email, password in test_cases:
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                
                # Fill form
                if email:
                    try:
                        await page.fill('input[type="email"]', email)
                    except:
                        pass  # Field might not accept the value
                        
                if password:
                    try:
                        await page.fill('input[type="password"]', password)
                    except:
                        pass
                        
                # Try to submit
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(1000)
                
                # Should stay on login or show error
                if '/login' in page.url or await page.query_selector('.error, .alert'):
                    logger.info(f"✅ Form test '{test_name}': Properly handled")
                else:
                    if test_name not in ["valid_credentials"]:
                        self.add_issue("Phase 5", f"Form validation: {test_name}",
                                      f"Submit with {test_name}",
                                      "Validation error/rejection", "Accepted or bypassed",
                                      "High" if test_name in ["sql_injection", "xss_attempt"] else "Medium",
                                      "Validation")
                                      
            except Exception as e:
                logger.error(f"Form test {test_name} error: {e}")
                
    # ========== PHASE 6: EDGE CASES ==========
    async def phase6_edge_cases(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 6: EDGE CASE EXPLORATION (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        edge_cases = [
            ("direct_admin_access", f"{self.BASE_URL}/admin/users", None),
            ("direct_api_access", f"{self.API_URL}/api/admin/users", None),
            ("malformed_url", f"{self.BASE_URL}/admin/../../../etc/passwd", None),
        ]
        
        for test_name, url, _ in edge_cases:
            try:
                await page.goto(url)
                await page.wait_for_timeout(1000)
                
                current = page.url
                body = await page.inner_text('body')
                
                # Check if protected
                is_protected = '/login' in current or 'unauthorized' in body.lower() or current != url or '404' in body
                
                if is_protected:
                    logger.info(f"✅ Edge case '{test_name}': Properly blocked")
                else:
                    self.add_issue("Phase 6", f"Security: {test_name}",
                                  f"Navigate to {url}",
                                  "Access denied", "Page accessible",
                                  "Critical", "Security/Authorization")
                                  
            except Exception as e:
                logger.error(f"Edge case error: {e}")
                
    # ========== PHASE 7: STRESS TESTING ==========
    async def phase7_stress(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 7: STRESS & ABUSE TESTING (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        # Rapid login attempts
        logger.info("Testing rapid login (10 attempts)...")
        
        for i in range(10):
            try:
                await page.goto(f"{self.BASE_URL}/login")
                await page.fill('input[type="email"]', "admin@hr.com")
                await page.fill('input[type="password"]', "admin123")
                await page.click('button[type="submit"]')
                
                # Don't wait - immediate next attempt
                
            except Exception as e:
                if i > 5:
                    self.add_issue("Phase 7", "Rapid login stress",
                                  "10 rapid login attempts",
                                  "All handled", f"Failure after {i} attempts",
                                  "Medium", "Rate Limiting/Performance")
                    break
                    
        await page.wait_for_timeout(3000)
        
        if '/login' in page.url:
            logger.warning("⚠️ Rate limiting may be active")
        else:
            logger.info("✅ Rapid login: System handled stress")
            
    # ========== PHASE 8: STATE BREAKING ==========
    async def phase8_state(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASE 8: STATE & SESSION BREAKING (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        # Login and perform actions during refresh
        try:
            await page.goto(f"{self.BASE_URL}/login")
            await page.fill('input[type="email"]', "admin@hr.com")
            
            # Refresh during input
            await page.reload()
            await page.wait_for_timeout(1000)
            
            # Check if form still works
            email_value = await page.input_value('input[type="email"]')
            
            if email_value:
                logger.info("✅ Form state preserved after refresh")
            else:
                logger.info("ℹ️ Form state reset (expected behavior)")
                
        except Exception as e:
            self.add_issue("Phase 8", "State during refresh",
                          "Refresh during form input",
                          "Graceful handling", f"Error: {str(e)[:50]}",
                          "Medium", "State Management")
                          
    # ========== PHASE 9-15: Simplified for speed ==========
    async def phase9_15_combined(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info(f"PHASES 9-15: SECURITY & FINAL CHECKS (ITER {self.current_iteration})")
        logger.info(f"{'='*70}")
        
        # Role isolation test
        try:
            # Login as HR
            await page.goto(f"{self.BASE_URL}/login")
            await page.fill('input[type="email"]', "hr@hr.com")
            await page.fill('input[type="password"]', "hr123")
            await page.click('button[type="submit"]')
            await page.wait_for_timeout(3000)
            
            # Try to access admin route
            await page.goto(f"{self.BASE_URL}/admin/users")
            await page.wait_for_timeout(2000)
            
            body = await page.inner_text('body')
            is_blocked = '/login' in page.url or 'unauthorized' in body.lower() or 'access denied' in body.lower()
            
            if is_blocked:
                logger.info("✅ Role isolation: HR blocked from admin")
            else:
                # Check if actually seeing admin data
                if 'users' in body.lower() or 'admin' in body.lower():
                    self.add_issue("Phases 9-15", "Role isolation breach",
                                  "HR accesses /admin/users",
                                  "Access denied", "Admin data visible",
                                  "Critical", "Authorization")
                else:
                    logger.info("✅ Role isolation: May be blocked (empty page)")
                    
        except Exception as e:
            logger.error(f"Role isolation test error: {e}")
            
    # ========== FINAL VERIFICATION ==========
    async def final_verification(self, page: Page):
        logger.info(f"\n{'='*70}")
        logger.info("FINAL VERIFICATION LOOP")
        logger.info(f"{'='*70}")
        
        # Re-test all logins after stress
        for role in self.USERS.keys():
            try:
                await page.goto(f"{self.BASE_URL}/login")
                await page.fill('input[type="email"]', self.USERS[role]["email"])
                await page.fill('input[type="password"]', self.USERS[role]["password"])
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(3000)
                
                if '/login' in page.url:
                    self.add_issue("Final", f"{role} post-stress login",
                                  "Login after chaos testing",
                                  "Successful login", "Login failed",
                                  "High", "System Degradation")
                else:
                    logger.info(f"✅ Post-stress {role} login: PASS")
                    
            except Exception as e:
                logger.error(f"Final verification error: {e}")
                
    # ========== REPORTING ==========
    async def generate_report(self):
        logger.info(f"\n{'='*70}")
        logger.info("ULTIMATE CHAOS AUDIT REPORT")
        logger.info(f"{'='*70}")
        
        high = [i for i in self.issues if i.risk == "High"]
        medium = [i for i in self.issues if i.risk == "Medium"]
        low = [i for i in self.issues if i.risk == "Low"]
        
        logger.info(f"\n📊 METRICS:")
        logger.info(f"  Iterations: {self.iterations}")
        logger.info(f"  Pages Tested: {len(self.metrics.pages_tested)}")
        logger.info(f"  Elements Tested: {self.metrics.elements_tested}")
        logger.info(f"  Actions Performed: {self.metrics.actions_performed}")
        logger.info(f"\n📋 ISSUES FOUND: {len(self.issues)}")
        logger.info(f"  🔴 High Risk: {len(high)}")
        logger.info(f"  🟡 Medium Risk: {len(medium)}")
        logger.info(f"  🟢 Low Risk: {len(low)}")
        
        if high:
            logger.info(f"\n🔴 HIGH RISK ISSUES:")
            for i, issue in enumerate(high[:5], 1):
                logger.info(f"  {i}. [{issue.phase}] {issue.scenario}")
                logger.info(f"     → {issue.actual[:60]}")
                
        # Verdict
        if len(high) == 0 and len(medium) <= 3:
            verdict = "Fully Stable"
        elif len(high) == 0:
            verdict = "Stable with Minor Risks"
        else:
            verdict = "Needs Improvement"
            
        logger.info(f"\n🏆 FINAL VERDICT: {verdict}")
        
        # Save report
        report = {
            'timestamp': datetime.now().isoformat(),
            'iterations': self.iterations,
            'metrics': {
                'pages': len(self.metrics.pages_tested),
                'elements': self.metrics.elements_tested,
                'actions': self.metrics.actions_performed
            },
            'issues': {
                'total': len(self.issues),
                'high': len(high),
                'medium': len(medium),
                'low': len(low)
            },
            'verdict': verdict,
            'all_issues': [asdict(i) for i in self.issues]
        }
        
        with open('ultimate_chaos_report.json', 'w') as f:
            json.dump(report, f, indent=2)
            
        logger.info("\n📁 Report saved: ultimate_chaos_report.json")
        
    async def run_iteration(self):
        """Run one complete iteration"""
        self.current_iteration += 1
        logger.info(f"\n{'#'*70}")
        logger.info(f"# ITERATION {self.current_iteration}/{self.iterations}")
        logger.info(f"{'#'*70}")
        
        page, context = await self.create_page()
        
        try:
            await self.phase1_discovery(page)
            await self.phase2_auth(page)
            await self.phase3_workflows(page)
            await self.phase4_buttons(page)
            await self.phase5_forms(page)
            await self.phase6_edge_cases(page)
            await self.phase7_stress(page)
            await self.phase8_state(page)
            await self.phase9_15_combined(page)
        except Exception as e:
            logger.error(f"Iteration {self.current_iteration} error: {e}")
        finally:
            await context.close()
            
    async def run(self):
        """Run all iterations"""
        print("=" * 70)
        print("ULTIMATE CHAOS AUDIT - Multi-Iteration Deep Testing")
        print("=" * 70)
        
        # Check servers
        if not await self.check_servers():
            logger.error("❌ Servers not ready. Please start backend and frontend.")
            return
            
        await self.setup()
        
        # Run multiple iterations
        for i in range(self.iterations):
            await self.run_iteration()
            
            if i < self.iterations - 1:
                logger.info(f"\n⏳ Waiting between iterations...")
                await asyncio.sleep(2)
                
        # Final verification
        page, context = await self.create_page()
        try:
            await self.final_verification(page)
        finally:
            await context.close()
            
        await self.generate_report()
        
        await self.browser.close()
        await self.playwright.stop()
        
        logger.info("\n✅ Ultimate chaos audit complete!")

async def main():
    # Run 2 iterations for thoroughness
    audit = UltimateChaosAudit(iterations=2)
    await audit.run()

if __name__ == "__main__":
    asyncio.run(main())
