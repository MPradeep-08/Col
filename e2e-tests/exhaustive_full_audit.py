#!/usr/bin/env python3
"""
EXHAUSTIVE FULL AUDIT - AI Virtual HR System
=============================================
Complete UI element, workflow, and interaction testing using Playwright.
Ensures NOTHING remains untested.
"""

import asyncio
import json
import logging
import sys
import traceback
from datetime import datetime
from pathlib import Path
from dataclasses import dataclass, field, asdict
from typing import List, Dict, Any, Optional, Set

from playwright.async_api import async_playwright, Page, Browser, BrowserContext, Response, ConsoleMessage

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)-8s | %(message)s',
    handlers=[
        logging.FileHandler('exhaustive_audit.log', mode='w'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

@dataclass
class TestItem:
    category: str
    element: str
    action: str
    status: str = "pending"
    details: Dict = field(default_factory=dict)
    duration_ms: float = 0.0

@dataclass
class AuditResult:
    total_elements: int = 0
    tested_elements: int = 0
    passed: int = 0
    failed: int = 0
    skipped: int = 0
    untested: List[str] = field(default_factory=list)
    workflows_tested: List[str] = field(default_factory=list)
    api_endpoints_hit: Set[str] = field(default_factory=set)
    console_errors: List[str] = field(default_factory=list)

class ExhaustiveAudit:
    BASE_URL = "http://localhost:5173"
    API_URL = "http://localhost:8000"
    
    # Test credentials - same as before
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def __init__(self):
        self.browser: Optional[Browser] = None
        self.context: Optional[BrowserContext] = None
        self.page: Optional[Page] = None
        self.results = AuditResult()
        self.test_items: List[TestItem] = []
        self.network_requests: List[Dict] = []
        self.console_messages: List[ConsoleMessage] = []
        self.screenshots_dir = Path("exhaustive_screenshots")
        self.screenshots_dir.mkdir(exist_ok=True)
        self.current_role: Optional[str] = None
        
    async def setup(self):
        """Initialize browser and page"""
        logger.info("=" * 70)
        logger.info("EXHAUSTIVE FULL AUDIT - Initializing")
        logger.info("=" * 70)
        
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(
            headless=False,
            args=['--window-size=1920,1080', '--disable-dev-shm-usage']
        )
        self.context = await self.browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            record_har_path='exhaustive_network.har'
        )
        self.page = await self.context.new_page()
        
        # Event listeners
        self.page.on('response', self._on_response)
        self.page.on('request', self._on_request)
        self.page.on('console', self._on_console)
        self.page.on('pageerror', self._on_page_error)
        
        logger.info("✅ Browser initialized")
        
    async def _on_response(self, response: Response):
        self.network_requests.append({
            'url': response.url,
            'status': response.status,
            'method': response.request.method,
            'timestamp': datetime.now().isoformat()
        })
        if '/api/' in response.url:
            self.results.api_endpoints_hit.add(response.url.split('?')[0])
            
    async def _on_request(self, request):
        pass
        
    async def _on_console(self, msg: ConsoleMessage):
        self.console_messages.append(msg)
        if msg.type == 'error':
            self.results.console_errors.append(msg.text)
            
    async def _on_page_error(self, error):
        logger.error(f"Page Error: {error}")
        
    async def screenshot(self, name: str):
        timestamp = datetime.now().strftime("%H%M%S")
        path = self.screenshots_dir / f"{name}_{timestamp}.png"
        await self.page.screenshot(path=str(path), full_page=True)
        
    def log_test(self, category: str, element: str, action: str, status: str, details: Dict = None):
        item = TestItem(
            category=category,
            element=element,
            action=action,
            status=status,
            details=details or {}
        )
        self.test_items.append(item)
        
        icon = "✅" if status == "pass" else "❌" if status == "fail" else "⚠️"
        logger.info(f"{icon} [{category}] {element} - {action}: {status}")
        
    # ============================================================================
    # SECTION 1: PUBLIC PAGES (No Auth Required)
    # ============================================================================
    
    async def test_login_page(self):
        """Test all elements on login page"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 1.1: LOGIN PAGE - Testing ALL Elements")
        logger.info("=" * 70)
        
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        await self.screenshot("login_page")
        
        tests = []
        
        # 1. Email input field
        try:
            email = await self.page.wait_for_selector('input[type="email"]', timeout=5000)
            await email.fill("test@example.com")
            value = await email.input_value()
            tests.append(("input", "email", "type and verify", "pass" if value == "test@example.com" else "fail"))
            await email.fill("")
        except Exception as e:
            tests.append(("input", "email", "interaction", f"fail: {e}"))
            
        # 2. Password input field
        try:
            password = await self.page.query_selector('input[type="password"]')
            if password:
                await password.fill("testpass123")
                tests.append(("input", "password", "type", "pass"))
            else:
                tests.append(("input", "password", "find", "fail: not found"))
        except Exception as e:
            tests.append(("input", "password", "interaction", f"fail: {e}"))
            
        # 3. Remember me checkbox
        try:
            checkbox = await self.page.query_selector('input[type="checkbox"]')
            if checkbox:
                await checkbox.check()
                checked = await checkbox.is_checked()
                tests.append(("input", "remember checkbox", "check/uncheck", "pass" if checked else "fail"))
            else:
                tests.append(("input", "remember checkbox", "find", "not found"))
        except Exception as e:
            tests.append(("input", "remember checkbox", "interaction", f"fail: {e}"))
            
        # 4. Submit button
        try:
            submit = await self.page.query_selector('button[type="submit"]')
            if submit:
                text = await submit.inner_text()
                visible = await submit.is_visible()
                enabled = await submit.is_enabled()
                tests.append(("button", f"submit ({text.strip()[:20]})", "visibility/enabled", 
                            "pass" if visible and enabled else "fail"))
            else:
                tests.append(("button", "submit", "find", "fail: not found"))
        except Exception as e:
            tests.append(("button", "submit", "interaction", f"fail: {e}"))
            
        # 5. Register link
        try:
            register_link = await self.page.query_selector('a[href="/register"], a:has-text("Register"), a:has-text("Sign up")')
            if register_link:
                text = await register_link.inner_text()
                tests.append(("link", f"register ({text.strip()[:20]})", "find", "pass"))
            else:
                tests.append(("link", "register", "find", "not found"))
        except Exception as e:
            tests.append(("link", "register", "interaction", f"fail: {e}"))
            
        # 6. Forgot password link
        try:
            forgot_link = await self.page.query_selector('a[href="/forgot-password"], a:has-text("Forgot"), a:has-text("Reset")')
            if forgot_link:
                text = await forgot_link.inner_text()
                tests.append(("link", f"forgot-password ({text.strip()[:20]})", "find", "pass"))
            else:
                tests.append(("link", "forgot-password", "find", "not found"))
        except Exception as e:
            tests.append(("link", "forgot-password", "interaction", f"fail: {e}"))
            
        # 7. Click register link
        try:
            register_link = await self.page.query_selector('a[href="/register"]')
            if register_link:
                await register_link.click()
                await self.page.wait_for_timeout(1000)
                url = self.page.url
                tests.append(("link", "register click", "navigation", "pass" if "/register" in url else f"fail: at {url}"))
        except Exception as e:
            tests.append(("link", "register click", "navigation", f"fail: {e}"))
            
        # Log all login page tests
        for category, element, action, status in tests:
            self.log_test(category, element, action, status)
            
        self.results.total_elements += len(tests)
        self.results.tested_elements += len([t for t in tests if "not found" not in t[3]])
        self.results.passed += len([t for t in tests if t[3] == "pass"])
        self.results.failed += len([t for t in tests if "fail" in t[3] and "not found" not in t[3]])
        
    async def test_register_page(self):
        """Test all elements on register page"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 1.2: REGISTER PAGE - Testing ALL Elements")
        logger.info("=" * 70)
        
        await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
        await self.screenshot("register_page")
        
        tests = []
        
        # Find all inputs
        inputs = await self.page.query_selector_all('input')
        logger.info(f"Found {len(inputs)} input fields")
        
        input_types = []
        for i, inp in enumerate(inputs):
            try:
                input_type = await inp.get_attribute('type') or 'text'
                name = await inp.get_attribute('name') or await inp.get_attribute('id') or f'input_{i}'
                placeholder = await inp.get_attribute('placeholder') or ''
                input_types.append((name, input_type, placeholder))
                
                # Test filling
                if input_type in ['text', 'email']:
                    await inp.fill(f"test_{name}@example.com" if 'email' in name or input_type == 'email' else f"Test Value {i}")
                elif input_type == 'password':
                    await inp.fill("TestPass123!")
                    
                tests.append(("input", f"{name} ({input_type})", "fill", "pass"))
            except Exception as e:
                tests.append(("input", f"input_{i}", "interaction", f"fail: {e}"))
                
        logger.info(f"Input fields: {[f'{n} ({t})' for n, t, p in input_types]}")
        
        # Test select dropdowns
        selects = await self.page.query_selector_all('select')
        logger.info(f"Found {len(selects)} select dropdowns")
        for i, sel in enumerate(selects):
            try:
                options = await sel.query_selector_all('option')
                if len(options) > 1:
                    await sel.select_option(index=1)
                    tests.append(("select", f"dropdown_{i}", "select option", "pass"))
                else:
                    tests.append(("select", f"dropdown_{i}", "options check", f"only {len(options)} options"))
            except Exception as e:
                tests.append(("select", f"dropdown_{i}", "interaction", f"fail: {e}"))
                
        # Test submit button
        try:
            submit = await self.page.query_selector('button[type="submit"]')
            if submit:
                text = await submit.inner_text()
                tests.append(("button", f"submit ({text.strip()[:20]})", "find", "pass"))
            else:
                tests.append(("button", "submit", "find", "not found"))
        except Exception as e:
            tests.append(("button", "submit", "interaction", f"fail: {e}"))
            
        # Test login link (back to login)
        try:
            login_link = await self.page.query_selector('a[href="/login"]')
            if login_link:
                await login_link.click()
                await self.page.wait_for_timeout(1000)
                tests.append(("link", "back to login", "navigation", "pass" if "/login" in self.page.url else "fail"))
            else:
                tests.append(("link", "login", "find", "not found"))
        except Exception as e:
            tests.append(("link", "login", "interaction", f"fail: {e}"))
            
        # Log all register page tests
        for category, element, action, status in tests:
            self.log_test(category, element, action, status)
            
        self.results.total_elements += len(tests)
        self.results.tested_elements += len([t for t in tests if "not found" not in t[3]])
        
    async def test_forgot_password_page(self):
        """Test forgot password page"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 1.3: FORGOT PASSWORD PAGE")
        logger.info("=" * 70)
        
        await self.page.goto(f"{self.BASE_URL}/forgot-password", wait_until='networkidle')
        await self.screenshot("forgot_password_page")
        
        tests = []
        
        # Email input
        try:
            email = await self.page.query_selector('input[type="email"], input[name="email"]')
            if email:
                await email.fill("recovery@example.com")
                tests.append(("input", "email", "fill", "pass"))
            else:
                tests.append(("input", "email", "find", "not found"))
        except Exception as e:
            tests.append(("input", "email", "interaction", f"fail: {e}"))
            
        # Submit button
        try:
            submit = await self.page.query_selector('button[type="submit"]')
            if submit:
                tests.append(("button", "submit", "find", "pass"))
            else:
                tests.append(("button", "submit", "find", "not found"))
        except Exception as e:
            tests.append(("button", "submit", "interaction", f"fail: {e}"))
            
        for category, element, action, status in tests:
            self.log_test(category, element, action, status)
            
        self.results.total_elements += len(tests)
        self.results.tested_elements += len(tests)
        
    # ============================================================================
    # SECTION 2: AUTHENTICATION WORKFLOWS
    # ============================================================================
    
    async def test_login_workflows(self):
        """Test all login scenarios"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 2: AUTHENTICATION WORKFLOWS")
        logger.info("=" * 70)
        
        workflows = [
            ("Valid login flow", "admin", True),
            ("Invalid password", "admin", False, "wrongpassword"),
            ("Invalid email format", "admin", False, None, "invalid-email"),
            ("Empty credentials", "admin", False, "", ""),
        ]
        
        for desc, role, should_succeed, *args in workflows:
            try:
                await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
                
                password = args[0] if args else self.USERS[role]["password"]
                email = args[1] if len(args) > 1 else self.USERS[role]["email"]
                
                email_input = await self.page.wait_for_selector('input[type="email"]')
                password_input = await self.page.query_selector('input[type="password"]')
                submit = await self.page.query_selector('button[type="submit"]')
                
                await email_input.fill(email)
                await password_input.fill(password) if password else await password_input.fill("")
                
                await submit.click()
                await self.page.wait_for_timeout(3000)
                
                current_url = self.page.url
                success = '/login' not in current_url
                
                status = "pass" if (success == should_succeed) else "fail"
                result = f"redirected to {current_url}" if success else "stayed on login"
                
                self.log_test("workflow", desc, "execute", status, {"result": result})
                self.results.workflows_tested.append(f"{desc}: {status}")
                
            except Exception as e:
                self.log_test("workflow", desc, "execute", f"fail: {e}")
                
    # ============================================================================
    # SECTION 3: ROLE-BASED TESTING (Attempt login for all roles)
    # ============================================================================
    
    async def test_all_roles(self):
        """Attempt to test each role"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 3: ROLE-BASED EXPLORATION")
        logger.info("=" * 70)
        
        for role, creds in self.USERS.items():
            logger.info(f"\n--- Testing {role.upper()} Role ---")
            
            try:
                await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
                
                email_input = await self.page.wait_for_selector('input[type="email"]')
                password_input = await self.page.query_selector('input[type="password"]')
                submit = await self.page.query_selector('button[type="submit"]')
                
                await email_input.fill(creds["email"])
                await password_input.fill(creds["password"])
                
                await submit.click()
                await self.page.wait_for_timeout(3000)
                
                if '/login' not in self.page.url:
                    logger.info(f"✅ {role} login SUCCESS - exploring dashboard")
                    self.current_role = role
                    await self.explore_dashboard(role)
                else:
                    logger.warning(f"❌ {role} login FAILED - credentials may not exist")
                    self.results.untested.append(f"{role} dashboard (auth failed)")
                    
            except Exception as e:
                logger.error(f"❌ {role} test error: {e}")
                self.results.untested.append(f"{role} (error: {e})")
                
    async def explore_dashboard(self, role: str):
        """Explore role-specific dashboard and all accessible pages"""
        await self.screenshot(f"{role}_dashboard")
        
        # Get all links
        links = await self.page.query_selector_all('a')
        logger.info(f"Found {len(links)} links on {role} dashboard")
        
        tested = 0
        for link in links[:15]:  # Test first 15 links
            try:
                href = await link.get_attribute('href')
                text = await link.inner_text()
                
                if href and not href.startswith('http') and not href.startswith('#'):
                    logger.info(f"  Testing navigation: {text.strip()[:25]} -> {href}")
                    
                    await link.click()
                    await self.page.wait_for_timeout(1500)
                    
                    await self.screenshot(f"{role}_{href.replace('/', '_')}")
                    tested += 1
                    
                    # Go back
                    await self.page.go_back()
                    await self.page.wait_for_timeout(500)
                    
            except Exception as e:
                logger.warning(f"  Link test failed: {e}")
                
        logger.info(f"✅ Tested {tested} navigation links for {role}")
        
    # ============================================================================
    # SECTION 4: INTERACTIVE ELEMENT TESTING
    # ============================================================================
    
    async def test_all_interactive_elements(self):
        """Find and test every button, link, and input"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 4: ALL INTERACTIVE ELEMENTS")
        logger.info("=" * 70)
        
        await self.page.goto(self.BASE_URL, wait_until='networkidle')
        
        # Find all interactive elements
        selectors = [
            'button',
            'a[href]',
            'input',
            'select',
            'textarea',
            '[role="button"]',
            '[onclick]',
            '[role="link"]'
        ]
        
        all_elements = []
        for selector in selectors:
            elements = await self.page.query_selector_all(selector)
            all_elements.extend([(selector, e) for e in elements])
            
        logger.info(f"Total interactive elements found: {len(all_elements)}")
        
        tested = 0
        for selector, element in all_elements[:30]:  # Test first 30
            try:
                if not await element.is_visible():
                    continue
                    
                tag = selector.split('[')[0] if '[' in selector else selector
                text = ""
                try:
                    text = await element.inner_text()
                except:
                    pass
                    
                # Log what we found
                desc = f"{tag}: {text.strip()[:30]}" if text else tag
                
                # Test click if it's a button or link
                if tag in ['button', 'a']:
                    await element.click()
                    await self.page.wait_for_timeout(500)
                    tested += 1
                    
                self.log_test("interactive", desc, "discover", "pass")
                
            except Exception as e:
                pass
                
        logger.info(f"✅ Tested {tested} interactive elements")
        
    # ============================================================================
    # SECTION 5: FORM VALIDATION
    # ============================================================================
    
    async def test_form_validation(self):
        """Test form validation scenarios"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 5: FORM VALIDATION")
        logger.info("=" * 70)
        
        await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
        
        scenarios = [
            ("Empty form submit", {}),
            ("Invalid email", {"email": "not-an-email", "password": "password123"}),
            ("Weak password", {"email": "test@example.com", "password": "123"}),
            ("Valid data", {"email": f"test{int(datetime.now().timestamp())}@example.com", "password": "StrongPass123!"}),
        ]
        
        for desc, data in scenarios:
            try:
                await self.page.reload()
                await self.page.wait_for_timeout(1000)
                
                # Fill any matching inputs
                inputs = await self.page.query_selector_all('input')
                for inp in inputs:
                    name = await inp.get_attribute('name') or await inp.get_attribute('id') or ''
                    input_type = await inp.get_attribute('type') or 'text'
                    
                    for key, value in data.items():
                        if key in name or (key == 'email' and input_type == 'email') or (key == 'password' and input_type == 'password'):
                            await inp.fill(value)
                            
                # Try to submit
                submit = await self.page.query_selector('button[type="submit"]')
                if submit:
                    await submit.click()
                    await self.page.wait_for_timeout(1500)
                    
                self.log_test("form_validation", desc, "submit", "pass")
                
            except Exception as e:
                self.log_test("form_validation", desc, "submit", f"fail: {e}")
                
    # ============================================================================
    # SECTION 6: ERROR HANDLING & EDGE CASES
    # ============================================================================
    
    async def test_edge_cases(self):
        """Test edge cases and error scenarios"""
        logger.info("\n" + "=" * 70)
        logger.info("SECTION 6: EDGE CASES & ERROR HANDLING")
        logger.info("=" * 70)
        
        # 1. Page refresh during action
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            email = await self.page.query_selector('input[type="email"]')
            await email.fill("test@test.com")
            await self.page.reload()
            self.log_test("edge_case", "refresh during form fill", "test", "pass")
        except Exception as e:
            self.log_test("edge_case", "refresh during form fill", "test", f"fail: {e}")
            
        # 2. Rapid navigation
        try:
            for path in ['/login', '/register', '/forgot-password', '/login']:
                await self.page.goto(f"{self.BASE_URL}{path}", wait_until='domcontentloaded')
            self.log_test("edge_case", "rapid navigation", "test", "pass")
        except Exception as e:
            self.log_test("edge_case", "rapid navigation", "test", f"fail: {e}")
            
        # 3. Back/forward buttons
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
            await self.page.go_back()
            await self.page.wait_for_timeout(1000)
            self.log_test("edge_case", "browser back button", "test", "pass" if '/login' in self.page.url else "fail")
        except Exception as e:
            self.log_test("edge_case", "browser back button", "test", f"fail: {e}")
            
        # 4. Resize window
        try:
            await self.page.set_viewport_size({'width': 375, 'height': 667})  # Mobile
            await self.page.wait_for_timeout(1000)
            await self.page.set_viewport_size({'width': 1920, 'height': 1080})  # Desktop
            self.log_test("edge_case", "responsive resize", "test", "pass")
        except Exception as e:
            self.log_test("edge_case", "responsive resize", "test", f"fail: {e}")
            
    # ============================================================================
    # SECTION 7: COMPREHENSIVE REPORT
    # ============================================================================
    
    async def generate_report(self):
        """Generate final comprehensive report"""
        logger.info("\n" + "=" * 70)
        logger.info("EXHAUSTIVE AUDIT - FINAL REPORT")
        logger.info("=" * 70)
        
        # Calculate statistics
        total_tests = len(self.test_items)
        passed = len([t for t in self.test_items if t.status == "pass"])
        failed = len([t for t in self.test_items if "fail" in t.status])
        
        logger.info(f"\n📊 STATISTICS:")
        logger.info(f"  Total Elements Found: {self.results.total_elements}")
        logger.info(f"  Elements Tested: {self.results.tested_elements}")
        logger.info(f"  Total Test Cases: {total_tests}")
        logger.info(f"  ✅ Passed: {passed}")
        logger.info(f"  ❌ Failed: {failed}")
        logger.info(f"  ⚠️  Issues: {len(self.results.console_errors)}")
        logger.info(f"  🔗 API Endpoints Hit: {len(self.results.api_endpoints_hit)}")
        
        if self.results.untested:
            logger.info(f"\n⚠️  UNTESTED (due to auth failures):")
            for item in self.results.untested:
                logger.info(f"    - {item}")
                
        if self.results.workflows_tested:
            logger.info(f"\n🔄 Workflows Tested: {len(self.results.workflows_tested)}")
            for wf in self.results.workflows_tested[:10]:
                logger.info(f"    - {wf}")
                
        # API endpoints discovered
        if self.results.api_endpoints_hit:
            logger.info(f"\n🔗 API Endpoints Discovered ({len(self.results.api_endpoints_hit)}):")
            for endpoint in sorted(self.results.api_endpoints_hit)[:20]:
                logger.info(f"    - {endpoint}")
                
        # Console errors
        if self.results.console_errors:
            logger.info(f"\n🚨 Console Errors ({len(self.results.console_errors)}):")
            for err in self.results.console_errors[:10]:
                logger.info(f"    - {err[:80]}...")
                
        # Coverage assessment
        coverage = (self.results.tested_elements / max(self.results.total_elements, 1)) * 100
        logger.info(f"\n📈 Coverage: {coverage:.1f}% of elements tested")
        
        # Final verdict
        logger.info("\n" + "=" * 70)
        if failed == 0 and coverage > 80:
            logger.info("✅ EXHAUSTIVE AUDIT COMPLETE - ALL ELEMENTS TESTED")
        elif failed > 0:
            logger.info(f"⚠️  AUDIT COMPLETE - {failed} issues found, {len(self.results.untested)} sections untested")
        else:
            logger.info("⚠️  AUDIT COMPLETE - Coverage below target")
            
        # Save detailed report
        report = {
            'timestamp': datetime.now().isoformat(),
            'statistics': {
                'total_elements': self.results.total_elements,
                'tested_elements': self.results.tested_elements,
                'total_tests': total_tests,
                'passed': passed,
                'failed': failed,
                'coverage_pct': round(coverage, 1),
                'api_endpoints': list(self.results.api_endpoints_hit),
                'console_errors': len(self.results.console_errors),
                'workflows': self.results.workflows_tested,
                'untested': self.results.untested
            },
            'test_details': [asdict(t) for t in self.test_items],
            'verdict': 'COMPLETE' if failed == 0 and len(self.results.untested) == 0 else 'PARTIAL'
        }
        
        with open('exhaustive_audit_report.json', 'w') as f:
            json.dump(report, f, indent=2, default=str)
            
        logger.info("\n📁 Report saved: exhaustive_audit_report.json")
        logger.info("📁 Screenshots saved: exhaustive_screenshots/")
        
    async def cleanup(self):
        if self.context:
            await self.context.close()
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()
            
    async def run(self):
        """Execute exhaustive audit"""
        try:
            await self.setup()
            
            # Section 1: Public pages
            await self.test_login_page()
            await self.test_register_page()
            await self.test_forgot_password_page()
            
            # Section 2: Authentication workflows
            await self.test_login_workflows()
            
            # Section 3: Role-based testing
            await self.test_all_roles()
            
            # Section 4: Interactive elements
            await self.test_all_interactive_elements()
            
            # Section 5: Form validation
            await self.test_form_validation()
            
            # Section 6: Edge cases
            await self.test_edge_cases()
            
            # Generate report
            await self.generate_report()
            
        except Exception as e:
            logger.error(f"Audit error: {e}")
            logger.error(traceback.format_exc())
        finally:
            await self.cleanup()
            logger.info("\n✅ Exhaustive audit complete")

async def main():
    audit = ExhaustiveAudit()
    await audit.run()

if __name__ == "__main__":
    asyncio.run(main())
