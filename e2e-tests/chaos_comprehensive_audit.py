#!/usr/bin/env python3
"""
COMPREHENSIVE 15-PHASE CHAOS QA AUDIT
Real-world QA engineer approach - find ALL issues
"""

import asyncio
import json
import random
import logging
import sys
from datetime import datetime
from dataclasses import dataclass, field, asdict
from typing import List, Dict, Any, Optional
from playwright.async_api import async_playwright, Page, Browser, BrowserContext

logging.basicConfig(level=logging.INFO, format='%(asctime)s | %(levelname)-8s | %(message)s', handlers=[logging.StreamHandler(sys.stdout)])
logger = logging.getLogger(__name__)

@dataclass
class Issue:
    phase: str
    scenario: str
    steps: str
    expected: str
    actual: str
    risk: str  # Low, Medium, High
    root_cause: str
    suggested_fix: str

class ComprehensiveChaosAudit:
    BASE_URL = "http://localhost:5173"
    API_URL = "http://localhost:8000"
    
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def __init__(self):
        self.issues: List[Issue] = []
        self.discovered_routes: set = set()
        self.tested_elements: int = 0
        self.total_pages: int = 0
        self.total_actions: int = 0
        
    def log_issue(self, phase: str, scenario: str, steps: str, expected: str, actual: str, 
                  risk: str, root_cause: str, suggested_fix: str):
        issue = Issue(phase, scenario, steps, expected, actual, risk, root_cause, suggested_fix)
        self.issues.append(issue)
        icon = "🔴" if risk == "High" else "🟡" if risk == "Medium" else "🟢"
        logger.warning(f"{icon} [{phase}] {scenario}: {actual[:80]}")
        
    async def setup(self):
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=False)
        self.context = await self.browser.new_context(viewport={'width': 1920, 'height': 1080})
        
    # ========== PHASE 1: APPLICATION DISCOVERY ==========
    async def phase1_discovery(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 1: APPLICATION DISCOVERY")
        logger.info("=" * 70)
        
        # Discover public routes
        public_routes = ['/login', '/register', '/forgot-password', '/']
        for route in public_routes:
            try:
                await page.goto(f"{self.BASE_URL}{route}", wait_until='domcontentloaded')
                self.total_pages += 1
                logger.info(f"✅ Discovered: {route}")
                self.discovered_routes.add(route)
                
                # Count interactive elements
                buttons = await page.query_selector_all('button')
                links = await page.query_selector_all('a')
                inputs = await page.query_selector_all('input, select, textarea')
                
                self.tested_elements += len(buttons) + len(links) + len(inputs)
                logger.info(f"   Elements: {len(buttons)} buttons, {len(links)} links, {len(inputs)} inputs")
                
            except Exception as e:
                self.log_issue("Phase 1", f"Route discovery: {route}", 
                              f"Navigate to {route}", 
                              "Page loads", f"Error: {str(e)[:50]}",
                              "Medium", "Navigation/Frontend", "Check route configuration")
        
        # Discover protected routes after login
        for role in self.USERS.keys():
            try:
                await self.login(page, role)
                
                # Try common route patterns
                route_patterns = [
                    f'/{role}/dashboard', f'/{role}/profile', 
                    f'/{role}/settings', f'/{role}/jobs',
                    '/admin/users', '/admin/jobs', '/hr/candidates',
                    '/candidate/applications', '/employee/leave'
                ]
                
                for route in route_patterns:
                    try:
                        await page.goto(f"{self.BASE_URL}{route}", wait_until='domcontentloaded')
                        if '/login' not in page.url:
                            self.discovered_routes.add(route)
                            self.total_pages += 1
                            logger.info(f"✅ Discovered protected: {route} ({role})")
                    except:
                        pass
                        
            except Exception as e:
                logger.error(f"Discovery error for {role}: {e}")
                
    # ========== PHASE 2: AUTHENTICATION TESTING ==========
    async def phase2_authentication(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 2: AUTHENTICATION TESTING")
        logger.info("=" * 70)
        
        for role, creds in self.USERS.items():
            logger.info(f"\nTesting {role}...")
            
            # Test 1: Valid login
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', creds["email"])
                await page.fill('input[type="password"]', creds["password"])
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(3000)
                
                if '/login' in page.url:
                    self.log_issue("Phase 2", f"{role} valid login",
                                  f"Login with {creds['email']}/{creds['password']}",
                                  "Redirect to dashboard", "Still on login page",
                                  "High", "Authentication", "Check credentials/API")
                else:
                    logger.info(f"✅ {role} valid login: PASS")
                    
                    # Check session persistence after refresh
                    await page.reload()
                    await page.wait_for_timeout(2000)
                    
                    if '/login' in page.url:
                        self.log_issue("Phase 2", f"{role} session persistence",
                                      "Refresh page after login",
                                      "Stay on protected page", "Redirected to login",
                                      "High", "Session/State", "Fix session storage")
                    else:
                        logger.info(f"✅ {role} session persistence: PASS")
                        
            except Exception as e:
                self.log_issue("Phase 2", f"{role} login flow", "Complete login",
                              "Success", f"Exception: {str(e)[:50]}",
                              "High", "Frontend", "Fix login form handling")
            
            # Test 2: Invalid login
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', creds["email"])
                await page.fill('input[type="password"]', "wrongpassword123")
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(2000)
                
                if '/login' in page.url:
                    error_visible = await page.query_selector('.error, .alert, [role="alert"]') is not None
                    if error_visible:
                        logger.info(f"✅ {role} invalid login: Error shown correctly")
                    else:
                        self.log_issue("Phase 2", f"{role} invalid login error",
                                      "Login with wrong password",
                                      "Error message visible", "No error shown",
                                      "Medium", "UI/UX", "Add error message display")
                else:
                    self.log_issue("Phase 2", f"{role} invalid login handling",
                                  "Login with wrong password",
                                  "Stay on login with error", "Redirected (security issue)",
                                  "High", "Security", "Fix authentication validation")
                                  
            except Exception as e:
                logger.error(f"Invalid login test error: {e}")
                
    # ========== PHASE 3: FULL WORKFLOW EXECUTION ==========
    async def phase3_workflows(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 3: FULL WORKFLOW EXECUTION")
        logger.info("=" * 70)
        
        # Test complete login → navigate → logout workflow
        for role in ['admin', 'candidate']:
            try:
                logger.info(f"\nTesting {role} complete workflow...")
                
                # Login
                await self.login(page, role)
                
                # Navigate through pages
                routes = {
                    'admin': ['/admin/dashboard', '/admin/users', '/admin/jobs'],
                    'candidate': ['/candidate/dashboard', '/candidate/jobs']
                }.get(role, [f'/{role}/dashboard'])
                
                for route in routes:
                    await page.goto(f"{self.BASE_URL}{route}")
                    await page.wait_for_timeout(1000)
                    
                    if '/login' in page.url:
                        self.log_issue("Phase 3", f"{role} navigation to {route}",
                                      f"Navigate to {route} after login",
                                      "Page loads", "Redirected to login",
                                      "High", "Authorization", f"Fix access control for {route}")
                    else:
                        logger.info(f"✅ {role} → {route}: Accessible")
                        self.total_actions += 1
                        
            except Exception as e:
                logger.error(f"Workflow error: {e}")
                
    # ========== PHASE 4: BUTTON & ACTION VALIDATION ==========
    async def phase4_buttons(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 4: BUTTON & ACTION VALIDATION")
        logger.info("=" * 70)
        
        await self.login(page, 'admin')
        await page.goto(f"{self.BASE_URL}/admin/dashboard")
        
        buttons = await page.query_selector_all('button')
        logger.info(f"Found {len(buttons)} buttons to test")
        
        for i, btn in enumerate(buttons[:10]):  # Test first 10 buttons
            try:
                if await btn.is_visible():
                    btn_text = await btn.inner_text()
                    
                    # Monitor network during click
                    api_calls = []
                    page.on('response', lambda r: api_calls.append(r.url) if '/api/' in r.url else None)
                    
                    await btn.click()
                    await page.wait_for_timeout(500)
                    
                    self.total_actions += 1
                    
                    if api_calls:
                        logger.info(f"✅ Button '{btn_text[:30]}': API call made")
                    else:
                        # Check if UI changed
                        logger.info(f"ℹ️ Button '{btn_text[:30]}': No API call (may be UI-only)")
                        
            except Exception as e:
                self.log_issue("Phase 4", f"Button {i} interaction",
                              "Click button and observe",
                              "Action executes", f"Error: {str(e)[:50]}",
                              "Medium", "Frontend", "Fix button handler")
                              
    # ========== PHASE 5: FORM TESTING ==========
    async def phase5_forms(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 5: FORM TESTING")
        logger.info("=" * 70)
        
        # Test login form with various inputs
        form_tests = [
            ("empty", "", ""),
            ("invalid_email", "notanemail", "password123"),
            ("short_password", "test@test.com", "123"),
            ("sql_injection", "admin' OR '1'='1", "password"),
            ("xss_attempt", "<script>alert('xss')</script>", "password"),
            ("extreme_length", "a" * 1000 + "@test.com", "password"),
        ]
        
        for test_name, email, password in form_tests:
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                
                if email:
                    await page.fill('input[type="email"]', email)
                if password:
                    await page.fill('input[type="password"]', password)
                    
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(1000)
                
                # Should stay on login page with validation error
                if '/login' in page.url:
                    logger.info(f"✅ Form test '{test_name}': Properly rejected")
                else:
                    if test_name != "valid":
                        self.log_issue("Phase 5", f"Form validation: {test_name}",
                                      f"Submit form with {test_name} data",
                                      "Validation error shown", "Accepted invalid data",
                                      "High" if test_name in ["sql_injection", "xss_attempt"] else "Medium",
                                      "Validation", f"Add validation for {test_name}")
                                      
            except Exception as e:
                logger.error(f"Form test error: {e}")
                
    # ========== PHASE 6: EDGE CASE TESTING ==========
    async def phase6_edge_cases(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 6: EDGE CASE TESTING")
        logger.info("=" * 70)
        
        # Test unusual navigation patterns
        try:
            # Direct URL access without login
            await page.goto(f"{self.BASE_URL}/admin/settings")
            if '/login' not in page.url:
                self.log_issue("Phase 6", "Direct protected route access",
                              "Access /admin/settings without login",
                              "Redirect to login", "Page accessible",
                              "Critical", "Security", "Fix route protection")
            else:
                logger.info("✅ Direct access protection: Working")
                
        except Exception as e:
            logger.error(f"Edge case error: {e}")
            
    # ========== PHASE 7: STRESS & ABUSE TESTING ==========
    async def phase7_stress(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 7: STRESS & ABUSE TESTING")
        logger.info("=" * 70)
        
        # Rapid login attempts
        try:
            logger.info("Testing rapid login attempts...")
            
            for i in range(5):
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', "admin@hr.com")
                await page.fill('input[type="password"]', "admin123")
                await page.click('button[type="submit"]')
                
            await page.wait_for_timeout(3000)
            
            if '/login' not in page.url:
                logger.info("✅ Rapid login: Handled correctly")
            else:
                self.log_issue("Phase 7", "Rapid login stress",
                              "5 rapid login attempts",
                              "Successful login", "Rate limited or error",
                              "Medium", "Rate Limiting", "Check rate limit configuration")
                              
        except Exception as e:
            logger.error(f"Stress test error: {e}")
            
    # ========== PHASE 8: STATE & SESSION TESTING ==========
    async def phase8_state(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 8: STATE & SESSION TESTING")
        logger.info("=" * 70)
        
        try:
            # Login and remember URL
            await self.login(page, 'admin')
            initial_url = page.url
            
            # Refresh
            await page.reload()
            await page.wait_for_timeout(2000)
            
            if page.url != initial_url and '/login' not in page.url:
                logger.info("✅ Session persistence after refresh: PASS")
            elif '/login' in page.url:
                self.log_issue("Phase 8", "Session persistence",
                              "Refresh page after login",
                              "Stay on same page", "Redirected to login",
                              "High", "Session", "Fix session storage/persistence")
            else:
                logger.info("ℹ️ URL changed but still authenticated")
                
        except Exception as e:
            logger.error(f"State test error: {e}")
            
    # ========== PHASE 9: CROSS-ROLE & DATA CONSISTENCY ==========
    async def phase9_cross_role(self):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 9: CROSS-ROLE & DATA CONSISTENCY")
        logger.info("=" * 70)
        
        # This would require creating test data as one user
        # and verifying as another - simplified for now
        logger.info("Cross-role testing requires test data setup")
        logger.info("Skipping detailed cross-role validation")
        
    # ========== PHASE 10: ROLE ISOLATION & SECURITY ==========
    async def phase10_security(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 10: ROLE ISOLATION & SECURITY")
        logger.info("=" * 70)
        
        # Test HR accessing admin routes
        try:
            await self.login(page, 'hr')
            await page.goto(f"{self.BASE_URL}/admin/users")
            await page.wait_for_timeout(2000)
            
            if '/login' in page.url or '/403' in page.url or '/unauthorized' in page.url:
                logger.info("✅ Role isolation: HR blocked from admin routes")
            else:
                body_text = await page.inner_text('body')
                if 'unauthorized' in body_text.lower() or 'access denied' in body_text.lower():
                    logger.info("✅ Role isolation: HR sees access denied")
                else:
                    self.log_issue("Phase 10", "Role isolation breach",
                                  "HR user accesses /admin/users",
                                  "Access denied (403)", "Page accessible",
                                  "Critical", "Authorization", "Fix role-based access control")
                                  
        except Exception as e:
            logger.error(f"Security test error: {e}")
            
    # ========== PHASE 11: FAILURE SIMULATION ==========
    async def phase11_failures(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 11: FAILURE SIMULATION")
        logger.info("=" * 70)
        
        logger.info("Note: Network failure simulation requires advanced setup")
        logger.info("Manual testing recommended for offline scenarios")
        
    # ========== PHASE 12: TIMING & RACE CONDITIONS ==========
    async def phase12_race_conditions(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 12: TIMING & RACE CONDITIONS")
        logger.info("=" * 70)
        
        try:
            # Navigate before page fully loads
            await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
            
            # Try clicking submit immediately
            await page.click('button[type="submit"]')
            await page.wait_for_timeout(1000)
            
            # Should show validation error, not crash
            logger.info("✅ Rapid interaction: No crash")
            
        except Exception as e:
            self.log_issue("Phase 12", "Race condition",
                          "Click submit before form ready",
                          "Graceful handling", f"Error: {str(e)[:50]}",
                          "Medium", "Frontend", "Add input validation guards")
                          
    # ========== PHASE 13: CHAOS TESTING ==========
    async def phase13_chaos(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 13: CHAOS TESTING")
        logger.info("=" * 70)
        
        # Random navigation during login process
        try:
            await page.goto(f"{self.BASE_URL}/login")
            await page.fill('input[type="email"]', "admin@hr.com")
            
            # Navigate away mid-login
            await page.goto(f"{self.BASE_URL}/register")
            await page.wait_for_timeout(500)
            
            # Go back
            await page.goto(f"{self.BASE_URL}/login")
            
            # Check if form still works
            email_value = await page.input_value('input[type="email"]')
            logger.info(f"✅ Chaos navigation: Form state {'preserved' if email_value else 'reset'}")
            
        except Exception as e:
            logger.error(f"Chaos test error: {e}")
            
    # ========== PHASE 14: SILENT FAILURE DETECTION ==========
    async def phase14_silent_failures(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 14: SILENT FAILURE DETECTION")
        logger.info("=" * 70)
        
        # Check console for errors
        console_errors = []
        page.on('console', lambda msg: console_errors.append(msg.text) if msg.type == 'error' else None)
        
        await self.login(page, 'admin')
        await page.goto(f"{self.BASE_URL}/admin/dashboard")
        await page.wait_for_timeout(2000)
        
        if console_errors:
            for error in console_errors[:5]:
                self.log_issue("Phase 14", "Console error detected",
                              "Navigate to admin dashboard",
                              "No console errors", f"Error: {error[:80]}",
                              "Medium", "Frontend", "Fix JavaScript error")
        else:
            logger.info("✅ No console errors detected")
            
    # ========== PHASE 15: FINAL CONSISTENCY CHECK ==========
    async def phase15_final_check(self, page: Page):
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 15: FINAL CONSISTENCY CHECK")
        logger.info("=" * 70)
        
        # Re-run core tests after all stress/chaos
        try:
            for role in ['admin', 'candidate']:
                await self.login(page, role)
                
                if '/login' in page.url:
                    self.log_issue("Phase 15", f"Post-stress {role} login",
                                  f"Login as {role} after stress tests",
                                  "Successful login", "Login failed",
                                  "High", "State Degradation", "System unstable after stress")
                else:
                    logger.info(f"✅ Post-stress {role} login: PASS")
                    
        except Exception as e:
            logger.error(f"Final check error: {e}")
            
    # ========== HELPER METHODS ==========
    async def login(self, page: Page, role: str):
        creds = self.USERS[role]
        await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
        await page.fill('input[type="email"]', creds["email"])
        await page.fill('input[type="password"]', creds["password"])
        await page.click('button[type="submit"]')
        await page.wait_for_timeout(3000)
        
    async def generate_report(self):
        logger.info("\n" + "=" * 70)
        logger.info("COMPREHENSIVE CHAOS AUDIT REPORT")
        logger.info("=" * 70)
        
        # Categorize issues
        high_risk = [i for i in self.issues if i.risk == "High"]
        medium_risk = [i for i in self.issues if i.risk == "Medium"]
        low_risk = [i for i in self.issues if i.risk == "Low"]
        
        logger.info(f"\n📊 SUMMARY:")
        logger.info(f"  Total Pages Discovered: {len(self.discovered_routes)}")
        logger.info(f"  Total Elements Tested: {self.tested_elements}")
        logger.info(f"  Total Actions Performed: {self.total_actions}")
        logger.info(f"  Total Issues Found: {len(self.issues)}")
        logger.info(f"    🔴 High Risk: {len(high_risk)}")
        logger.info(f"    🟡 Medium Risk: {len(medium_risk)}")
        logger.info(f"    🟢 Low Risk: {len(low_risk)}")
        
        if high_risk:
            logger.info(f"\n🔴 HIGH RISK ISSUES ({len(high_risk)}):")
            for i, issue in enumerate(high_risk, 1):
                logger.info(f"\n  {i}. {issue.scenario}")
                logger.info(f"     Root Cause: {issue.root_cause}")
                logger.info(f"     Suggested Fix: {issue.suggested_fix}")
                
        if medium_risk:
            logger.info(f"\n🟡 MEDIUM RISK ISSUES ({len(medium_risk)}):")
            for i, issue in enumerate(medium_risk, 1):
                logger.info(f"\n  {i}. {issue.scenario}")
                
        # Final verdict
        if len(high_risk) == 0 and len(medium_risk) <= 2:
            verdict = "Fully Stable"
            color = "Green"
        elif len(high_risk) == 0:
            verdict = "Stable with Minor Risks"
            color = "Yellow"
        else:
            verdict = "Needs Improvement"
            color = "Red"
            
        logger.info(f"\n" + "=" * 70)
        logger.info(f"FINAL VERDICT: {verdict}")
        logger.info("=" * 70)
        
        # Save report
        report = {
            'timestamp': datetime.now().isoformat(),
            'summary': {
                'pages': len(self.discovered_routes),
                'elements': self.tested_elements,
                'actions': self.total_actions,
                'total_issues': len(self.issues),
                'high_risk': len(high_risk),
                'medium_risk': len(medium_risk),
                'low_risk': len(low_risk)
            },
            'verdict': verdict,
            'discovered_routes': list(self.discovered_routes),
            'issues': [asdict(i) for i in self.issues]
        }
        
        with open('comprehensive_chaos_report.json', 'w') as f:
            json.dump(report, f, indent=2)
            
        logger.info("\n📁 Report saved: comprehensive_chaos_report.json")
        
    async def run(self):
        await self.setup()
        
        page = await self.context.new_page()
        
        # Run all phases
        await self.phase1_discovery(page)
        await self.phase2_authentication(page)
        await self.phase3_workflows(page)
        await self.phase4_buttons(page)
        await self.phase5_forms(page)
        await self.phase6_edge_cases(page)
        await self.phase7_stress(page)
        await self.phase8_state(page)
        await self.phase9_cross_role()
        await self.phase10_security(page)
        await self.phase11_failures(page)
        await self.phase12_race_conditions(page)
        await self.phase13_chaos(page)
        await self.phase14_silent_failures(page)
        await self.phase15_final_check(page)
        
        await self.generate_report()
        
        await self.browser.close()
        await self.playwright.stop()
        
        logger.info("\n✅ Comprehensive chaos audit complete!")

async def main():
    audit = ComprehensiveChaosAudit()
    await audit.run()

if __name__ == "__main__":
    asyncio.run(main())
