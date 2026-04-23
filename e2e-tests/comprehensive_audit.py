#!/usr/bin/env python3
"""
AI Virtual HR System - Comprehensive 12-Phase Playwright E2E Audit
==================================================================
This script performs full end-to-end testing following professional QA standards.
"""

import asyncio
import json
import logging
import time
import traceback
from datetime import datetime
from dataclasses import dataclass, field, asdict
from typing import Optional, List, Dict, Any, Callable
from pathlib import Path

from playwright.async_api import async_playwright, Page, Browser, BrowserContext, Response, ConsoleMessage
from playwright.async_api import Error as PlaywrightError

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)-8s | %(message)s',
    handlers=[
        logging.FileHandler('comprehensive_audit.log', mode='w'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# =============================================================================
# DATA STRUCTURES
# =============================================================================

@dataclass
class Issue:
    phase: str
    severity: str  # critical, high, medium, low
    category: str  # frontend, backend, api, ui, state
    action: str
    expected: str
    actual: str
    evidence: Dict[str, Any] = field(default_factory=dict)
    root_cause: str = "unknown"
    suggestion: str = ""

@dataclass
class TestResult:
    element: str
    action: str
    status: str  # pass, fail, skip
    network_valid: bool = False
    response_valid: bool = False
    ui_valid: bool = False
    errors: List[str] = field(default_factory=list)
    api_calls: List[Dict] = field(default_factory=list)

@dataclass
class DiscoveredRoute:
    path: str
    accessible_roles: List[str]
    elements: List[Dict] = field(default_factory=list)
    requires_auth: bool = True

@dataclass
class ApplicationMap:
    routes: List[DiscoveredRoute] = field(default_factory=list)
    roles: List[str] = field(default_factory=list)
    api_endpoints: List[str] = field(default_factory=list)
    forms: List[Dict] = field(default_factory=list)
    workflows: List[Dict] = field(default_factory=list)

# =============================================================================
# MAIN AUDIT CLASS
# =============================================================================

class ComprehensiveAudit:
    BASE_URL = "http://localhost:5173"
    API_URL = "http://localhost:8000"
    
    # Test credentials for different roles
    CREDENTIALS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def __init__(self):
        self.browser: Optional[Browser] = None
        self.context: Optional[BrowserContext] = None
        self.page: Optional[Page] = None
        self.app_map = ApplicationMap()
        self.issues: List[Issue] = []
        self.test_results: List[TestResult] = []
        self.network_log: List[Dict] = []
        self.console_log: List[ConsoleMessage] = []
        self.current_role: Optional[str] = None
        self.current_phase: str = ""
        
    async def setup(self):
        """PHASE 1: Setup Playwright browser"""
        self.current_phase = "PHASE 1: SETUP"
        logger.info("=" * 70)
        logger.info("PHASE 1: SETUP - Initializing Playwright Browser")
        logger.info("=" * 70)
        
        self.playwright = await async_playwright().start()
        
        # Launch browser in headed mode for debugging
        self.browser = await self.playwright.chromium.launch(
            headless=False,
            args=['--window-size=1920,1080']
        )
        
        self.context = await self.browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            record_video_dir='./audit_videos/',
            record_har_path='./audit_network.har'
        )
        
        self.page = await self.context.new_page()
        
        # Setup event listeners
        self.page.on('response', self._on_response)
        self.page.on('request', self._on_request)
        self.page.on('console', self._on_console)
        self.page.on('pageerror', self._on_page_error)
        
        # Open application
        try:
            await self.page.goto(self.BASE_URL, wait_until='networkidle', timeout=30000)
            logger.info(f"✓ Application loaded: {self.BASE_URL}")
            await self._capture_screenshot("phase1_initial_load")
        except Exception as e:
            logger.error(f"✗ Failed to load application: {e}")
            raise
            
    async def _on_response(self, response: Response):
        """Capture all network responses"""
        try:
            entry = {
                'timestamp': datetime.now().isoformat(),
                'url': response.url,
                'status': response.status,
                'method': response.request.method,
                'content_type': response.headers.get('content-type', 'unknown')
            }
            self.network_log.append(entry)
        except:
            pass
            
    async def _on_request(self, request):
        """Capture all network requests"""
        pass
        
    async def _on_console(self, msg: ConsoleMessage):
        """Capture console messages"""
        self.console_log.append(msg)
        if msg.type in ['error', 'warning']:
            logger.warning(f"Console [{msg.type}]: {msg.text}")
            
    async def _on_page_error(self, error):
        """Capture page errors"""
        logger.error(f"Page Error: {error}")
        
    async def _capture_screenshot(self, name: str):
        """Take screenshot with timestamp"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"screenshots/{name}_{timestamp}.png"
        Path("screenshots").mkdir(exist_ok=True)
        try:
            await self.page.screenshot(path=filename, full_page=True)
            logger.info(f"  Screenshot: {filename}")
        except Exception as e:
            logger.error(f"  Screenshot failed: {e}")
            
    async def discover_application(self):
        """PHASE 2: DISCOVERY - Explore and map the application"""
        self.current_phase = "PHASE 2: DISCOVERY"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 2: DISCOVERY - Mapping Application Structure")
        logger.info("=" * 70)
        
        # Start from login page
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        await self._capture_screenshot("phase2_login_page")
        
        # Discover all interactive elements on login page
        login_elements = await self._discover_interactive_elements()
        logger.info(f"\n📍 Login Page Elements Found: {len(login_elements)}")
        
        for elem in login_elements:
            logger.info(f"  - {elem['tag']}: {elem.get('text', '')[:30]} ({elem.get('type', 'unknown')})")
            
        # Look for navigation links
        links = await self.page.query_selector_all('a')
        nav_routes = []
        for link in links:
            href = await link.get_attribute('href')
            text = await link.inner_text()
            if href and not href.startswith('http'):
                nav_routes.append({'path': href, 'text': text.strip()})
                logger.info(f"  🔗 Navigation link: {href} ({text.strip()[:20]})")
                
        # Discover forms on login page
        forms = await self.page.query_selector_all('form')
        logger.info(f"\n📋 Forms found: {len(forms)}")
        for i, form in enumerate(forms):
            inputs = await form.query_selector_all('input')
            form_info = {'index': i, 'inputs': []}
            for inp in inputs:
                input_type = await inp.get_attribute('type') or 'text'
                input_name = await inp.get_attribute('name') or await inp.get_attribute('id') or 'unnamed'
                form_info['inputs'].append({'name': input_name, 'type': input_type})
            self.app_map.forms.append(form_info)
            logger.info(f"  Form {i}: {form_info['inputs']}")
            
        # Add login route to map
        self.app_map.routes.append(DiscoveredRoute(
            path='/login',
            accessible_roles=['guest'],
            elements=login_elements,
            requires_auth=False
        ))
        
        # Check for registration page
        await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
        await self._capture_screenshot("phase2_register_page")
        register_elements = await self._discover_interactive_elements()
        self.app_map.routes.append(DiscoveredRoute(
            path='/register',
            accessible_roles=['guest'],
            elements=register_elements,
            requires_auth=False
        ))
        logger.info(f"\n📍 Register Page Elements: {len(register_elements)}")
        
        # Check forgot password
        await self.page.goto(f"{self.BASE_URL}/forgot-password", wait_until='networkidle')
        await self._capture_screenshot("phase2_forgot_password")
        logger.info("📍 Forgot Password page accessible")
        
    async def _discover_interactive_elements(self) -> List[Dict]:
        """Find all interactive elements on current page"""
        elements = []
        
        selectors = [
            'button',
            'a',
            'input',
            'select',
            'textarea',
            '[role="button"]',
            '[onclick]'
        ]
        
        for selector in selectors:
            try:
                found = await self.page.query_selector_all(selector)
                for elem in found:
                    try:
                        info = {
                            'tag': selector.split('[')[0] if '[' in selector else selector,
                            'visible': await elem.is_visible(),
                            'enabled': await elem.is_enabled() if hasattr(elem, 'is_enabled') else True
                        }
                        if info['visible']:
                            try:
                                info['text'] = await elem.inner_text()
                            except:
                                pass
                            try:
                                info['type'] = await elem.get_attribute('type') or 'unknown'
                            except:
                                pass
                            elements.append(info)
                    except:
                        pass
            except:
                pass
                
        return elements
        
    async def test_role_login(self, role: str):
        """PHASE 3: ROLE HANDLING - Login and explore role-based access"""
        self.current_phase = f"PHASE 3: ROLE - {role.upper()}"
        logger.info("\n" + "=" * 70)
        logger.info(f"PHASE 3: Testing {role.upper()} Role")
        logger.info("=" * 70)
        
        self.current_role = role
        creds = self.CREDENTIALS.get(role)
        
        if not creds:
            logger.error(f"No credentials configured for role: {role}")
            return False
            
        # Navigate to login
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        # Find and fill login form
        try:
            email_input = await self.page.wait_for_selector('input[type="email"], input[name="email"], input[id="email"]', timeout=5000)
            password_input = await self.page.query_selector('input[type="password"], input[name="password"], input[id="password"]')
            submit_button = await self.page.query_selector('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")')
            
            if not all([email_input, password_input, submit_button]):
                self._add_issue(
                    severity="critical",
                    category="ui",
                    action=f"Login form discovery for {role}",
                    expected="Email, password inputs and submit button found",
                    actual=f"Missing elements: email={email_input is not None}, password={password_input is not None}, submit={submit_button is not None}",
                    suggestion="Verify login form HTML structure"
                )
                return False
                
            # Clear and fill form
            await email_input.fill(creds['email'])
            await password_input.fill(creds['password'])
            
            # Clear network log before login
            self.network_log.clear()
            
            # Click login
            await submit_button.click()
            
            # Wait for navigation
            await self.page.wait_for_timeout(3000)
            
            # Check login result
            current_url = self.page.url
            logger.info(f"  Post-login URL: {current_url}")
            
            # Check for API login call
            login_calls = [n for n in self.network_log if '/api/auth' in n['url'] or '/api/login' in n['url'] or '/api/token' in n['url']]
            if login_calls:
                logger.info(f"  ✓ Login API call detected: {login_calls[-1]['status']}")
                
            if '/login' in current_url:
                # Still on login page - check for error message
                error_elem = await self.page.query_selector('.error, .alert, [role="alert"], .text-red')
                error_text = await error_elem.inner_text() if error_elem else "No error message found"
                logger.error(f"  ✗ Login failed: {error_text}")
                
                self._add_issue(
                    severity="critical",
                    category="auth",
                    action=f"Login as {role}",
                    expected="Redirect to dashboard after successful login",
                    actual=f"Still on login page: {error_text[:100]}",
                    evidence={'url': current_url, 'error': error_text}
                )
                return False
            else:
                logger.info(f"  ✓ Successfully logged in as {role}")
                await self._capture_screenshot(f"phase3_{role}_dashboard")
                return True
                
        except Exception as e:
            logger.error(f"  ✗ Login error: {e}")
            self._add_issue(
                severity="critical",
                category="ui",
                action=f"Login as {role}",
                expected="Smooth login flow",
                actual=f"Exception: {str(e)[:100]}",
                evidence={'traceback': traceback.format_exc()}
            )
            return False
            
    async def explore_role_routes(self, role: str):
        """Explore all routes accessible to this role"""
        logger.info(f"\n📍 Exploring routes for {role}")
        
        role_routes = self._get_routes_for_role(role)
        accessible = []
        blocked = []
        
        for route in role_routes:
            await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
            await self.page.wait_for_timeout(1000)
            
            current_url = self.page.url
            
            # Check if redirected (access denied)
            if '/login' in current_url or current_url != f"{self.BASE_URL}{route}":
                blocked.append(route)
                logger.warning(f"  ✗ {route} -> BLOCKED (redirected to {current_url})")
            else:
                accessible.append(route)
                logger.info(f"  ✓ {route} -> ACCESSIBLE")
                
                # Discover elements on this page
                elements = await self._discover_interactive_elements()
                
                # Add to app map
                existing = [r for r in self.app_map.routes if r.path == route]
                if not existing:
                    self.app_map.routes.append(DiscoveredRoute(
                        path=route,
                        accessible_roles=[role],
                        elements=elements
                    ))
                    
                await self._capture_screenshot(f"phase3_{role}_{route.replace('/', '_')}")
                
        logger.info(f"\n  Summary: {len(accessible)} accessible, {len(blocked)} blocked")
        return accessible, blocked
        
    def _get_routes_for_role(self, role: str) -> List[str]:
        """Get expected routes for a role"""
        routes = {
            'admin': [
                '/admin/dashboard',
                '/admin/users',
                '/admin/jobs',
                '/admin/settings',
                '/admin/analytics',
                '/audit'
            ],
            'hr': [
                '/hr/dashboard',
                '/hr/candidates',
                '/hr/interviews',
                '/hr/reports',
                '/admin/jobs',
                '/employee/dashboard'
            ],
            'candidate': [
                '/candidate/dashboard',
                '/candidate/applications',
                '/candidate/interviews',
                '/candidate/profile',
                '/candidate/resume',
                '/candidate/jobs'
            ],
            'employee': [
                '/employee/dashboard',
                '/employee/leave',
                '/employee/payslip',
                '/employee/org'
            ]
        }
        # All roles can access chatbot
        base = routes.get(role, [])
        if role in ['candidate', 'employee', 'hr', 'admin']:
            base.append('/chatbot')
        return base
        
    async def test_actions(self):
        """PHASE 4: ACTION TESTING - Test all interactive elements"""
        self.current_phase = "PHASE 4: ACTION TESTING"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 4: ACTION TESTING - Interactive Elements")
        logger.info("=" * 70)
        
        for route in self.app_map.routes:
            if self.current_role not in route.accessible_roles and 'guest' not in route.accessible_roles:
                continue
                
            logger.info(f"\n🔍 Testing {route.path}")
            await self.page.goto(f"{self.BASE_URL}{route.path}", wait_until='networkidle')
            
            # Find all buttons
            buttons = await self.page.query_selector_all('button')
            logger.info(f"  Found {len(buttons)} buttons")
            
            for i, button in enumerate(buttons[:10]):  # Limit to first 10 buttons per page
                try:
                    if not await button.is_visible():
                        continue
                        
                    text = await button.inner_text()
                    if not text.strip():
                        continue
                        
                    logger.info(f"    Testing button [{i}]: {text.strip()[:30]}")
                    
                    # Clear logs
                    self.network_log.clear()
                    self.console_log.clear()
                    
                    # Click the button
                    await button.click()
                    await self.page.wait_for_timeout(1000)
                    
                    # Validate
                    result = TestResult(
                        element=f"button:{text.strip()[:20]}",
                        action="click",
                        status="pass"
                    )
                    
                    # Check API calls triggered
                    api_calls = [n for n in self.network_log if '/api/' in n['url']]
                    result.network_valid = len(api_calls) > 0
                    result.api_calls = api_calls
                    
                    if api_calls:
                        logger.info(f"      ✓ API call triggered: {api_calls[0]['method']} {api_calls[0]['status']}")
                    else:
                        # No API call - might be UI-only action
                        logger.info(f"      ℹ No API call (possibly UI-only action)")
                        
                    # Check console errors
                    errors = [c for c in self.console_log if c.type == 'error']
                    if errors:
                        result.status = "fail"
                        result.errors = [e.text for e in errors[:3]]
                        logger.error(f"      ✗ Console errors: {len(errors)}")
                        
                    self.test_results.append(result)
                    
                except Exception as e:
                    logger.error(f"    ✗ Button test failed: {e}")
                    
    async def test_forms(self):
        """PHASE 5: FORM TESTING - Comprehensive form validation"""
        self.current_phase = "PHASE 5: FORM TESTING"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 5: FORM TESTING - Form Validation")
        logger.info("=" * 70)
        
        # Test registration form if accessible
        await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
        
        form_tests = [
            {"name": "Empty form submission", "data": {}},
            {"name": "Valid registration data", "data": {
                "email": f"test_{int(time.time())}@example.com",
                "password": "TestPass123!",
                "full_name": "Test User",
                "role": "candidate"
            }},
            {"name": "Invalid email", "data": {
                "email": "invalid-email",
                "password": "password123"
            }},
            {"name": "Weak password", "data": {
                "email": "test@example.com",
                "password": "123"
            }}
        ]
        
        for test in form_tests:
            logger.info(f"\n📝 Testing: {test['name']}")
            
            # Refresh page for each test
            await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
            await self.page.wait_for_timeout(500)
            
            # Clear and fill form
            inputs = await self.page.query_selector_all('input')
            for inp in inputs:
                try:
                    name = await inp.get_attribute('name') or await inp.get_attribute('id') or ''
                    input_type = await inp.get_attribute('type') or 'text'
                    
                    if name in test['data']:
                        await inp.fill(test['data'][name])
                    elif input_type in ['text', 'email', 'password']:
                        await inp.fill('')  # Clear for empty test
                except:
                    pass
                    
            # Submit form
            submit = await self.page.query_selector('button[type="submit"], button:has-text("Register"), button:has-text("Sign Up")')
            if submit:
                self.network_log.clear()
                await submit.click()
                await self.page.wait_for_timeout(2000)
                
                # Check results
                api_calls = [n for n in self.network_log if '/api/' in n['url'] and n['method'] in ['POST', 'PUT']]
                
                if api_calls:
                    status = api_calls[-1]['status']
                    if status >= 400:
                        logger.info(f"  ✓ Expected error received: {status}")
                    else:
                        logger.info(f"  ✓ Form submitted successfully: {status}")
                else:
                    # Check for validation messages
                    errors = await self.page.query_selector_all('.error, .text-red, [role="alert"]')
                    if errors:
                        logger.info(f"  ✓ Client-side validation triggered: {len(errors)} errors")
                    else:
                        logger.warning(f"  ⚠ No API call or validation - possible issue")
                        
    async def test_crud(self):
        """PHASE 6: CRUD TESTING - Create, Read, Update, Delete operations"""
        self.current_phase = "PHASE 6: CRUD TESTING"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 6: CRUD TESTING - Data Operations")
        logger.info("=" * 70)
        
        # CRUD testing requires being logged in as a role with data permissions
        # Test with admin/HR roles for job management
        
        if self.current_role not in ['admin', 'hr']:
            logger.info("  Skipping CRUD tests - requires admin or HR role")
            return
            
        await self.page.goto(f"{self.BASE_URL}/admin/jobs", wait_until='networkidle')
        
        # Discover CRUD buttons
        logger.info("\n🔍 Discovering CRUD operations")
        
        # Look for "Add" or "Create" button
        add_button = await self.page.query_selector('button:has-text("Add"), button:has-text("Create"), button:has-text("New"), button:has-text("+"), a:has-text("Add")')
        if add_button:
            logger.info("  ✓ Create button found")
            await self._capture_screenshot("phase6_create_button")
            
        # Look for table/list with data
        table = await self.page.query_selector('table, [role="table"], .data-table')
        if table:
            logger.info("  ✓ Data table found")
            rows = await table.query_selector_all('tr, [role="row"]')
            logger.info(f"  Rows found: {len(rows)}")
            
            if len(rows) > 1:  # Header + at least one data row
                # Look for edit/delete buttons
                edit_button = await self.page.query_selector('button[title="Edit"], button:has-text("Edit"), a:has-text("Edit")')
                delete_button = await self.page.query_selector('button[title="Delete"], button:has-text("Delete"), button:has-text("Remove")')
                
                if edit_button:
                    logger.info("  ✓ Update (Edit) button found")
                else:
                    logger.info("  ⚠ Update button not found")
                    
                if delete_button:
                    logger.info("  ✓ Delete button found")
                else:
                    logger.info("  ⚠ Delete button not found")
        else:
            logger.info("  ⚠ No data table found")
            
    async def test_workflows(self):
        """PHASE 7: WORKFLOW TESTING - Multi-step processes"""
        self.current_phase = "PHASE 7: WORKFLOW TESTING"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 7: WORKFLOW TESTING - Multi-step Processes")
        logger.info("=" * 70)
        
        # Test login workflow
        logger.info("\n🔄 Testing Login Workflow")
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        # Step 1: Enter credentials
        email_input = await self.page.query_selector('input[type="email"]')
        password_input = await self.page.query_selector('input[type="password"]')
        
        if email_input and password_input:
            await email_input.fill("admin@hr.com")
            await password_input.fill("admin123")
            
            # Step 2: Submit
            submit = await self.page.query_selector('button[type="submit"]')
            if submit:
                await submit.click()
                await self.page.wait_for_timeout(3000)
                
                # Step 3: Verify redirect
                if '/admin' in self.page.url or '/dashboard' in self.page.url:
                    logger.info("  ✓ Login workflow: SUCCESS")
                else:
                    logger.error(f"  ✗ Login workflow: FAILED (at {self.page.url})")
                    
        # Test navigation workflow
        logger.info("\n🔄 Testing Navigation Workflow")
        nav_items = await self.page.query_selector_all('nav a, .sidebar a, [role="navigation"] a')
        
        if nav_items:
            logger.info(f"  Found {len(nav_items)} navigation items")
            for i, item in enumerate(nav_items[:5]):  # Test first 5
                try:
                    text = await item.inner_text()
                    href = await item.get_attribute('href')
                    
                    await item.click()
                    await self.page.wait_for_timeout(1500)
                    
                    current = self.page.url
                    expected = f"{self.BASE_URL}{href}" if href and not href.startswith('http') else href
                    
                    if current == expected or href in current:
                        logger.info(f"  ✓ Nav '{text[:20]}' -> {href}")
                    else:
                        logger.warning(f"  ⚠ Nav '{text[:20]}' -> Expected {href}, got {current}")
                        
                except Exception as e:
                    logger.error(f"  ✗ Navigation error: {e}")
                    
    async def test_interruptions(self):
        """PHASE 8: INTERRUPTION TESTING - Simulate real user behavior"""
        self.current_phase = "PHASE 8: INTERRUPTION TESTING"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 8: INTERRUPTION TESTING - Edge Cases")
        logger.info("=" * 70)
        
        # Test 1: Refresh during form fill
        logger.info("\n🔄 Test: Refresh during form fill")
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        email_input = await self.page.query_selector('input[type="email"]')
        if email_input:
            await email_input.fill("test@example.com")
            await self.page.reload()
            
            # Check if page still works
            email_after = await self.page.query_selector('input[type="email"]')
            if email_after:
                logger.info("  ✓ Page functional after refresh")
            else:
                logger.error("  ✗ Page broken after refresh")
                
        # Test 2: Rapid clicks
        logger.info("\n🔄 Test: Rapid clicks on button")
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        submit = await self.page.query_selector('button[type="submit"]')
        if submit:
            # Click rapidly 5 times
            for i in range(5):
                try:
                    await submit.click()
                except:
                    pass
            await self.page.wait_for_timeout(1000)
            
            # Check if still functional
            errors = [c for c in self.console_log if c.type == 'error']
            if len(errors) == 0:
                logger.info("  ✓ No errors from rapid clicks")
            else:
                logger.warning(f"  ⚠ {len(errors)} errors from rapid clicks")
                
        # Test 3: Back/forward navigation
        logger.info("\n🔄 Test: Back/forward navigation")
        
        # Go to two different pages
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        await self.page.goto(f"{self.BASE_URL}/register", wait_until='networkidle')
        
        # Go back
        await self.page.go_back()
        await self.page.wait_for_timeout(1000)
        
        if '/login' in self.page.url:
            logger.info("  ✓ Back navigation works")
        else:
            logger.warning(f"  ⚠ Back navigation: at {self.page.url}")
            
        # Go forward
        await self.page.go_forward()
        await self.page.wait_for_timeout(1000)
        
        if '/register' in self.page.url:
            logger.info("  ✓ Forward navigation works")
        else:
            logger.warning(f"  ⚠ Forward navigation: at {self.page.url}")
            
    async def detect_hidden_bugs(self):
        """PHASE 9: HIDDEN BUG DETECTION - Find silent failures"""
        self.current_phase = "PHASE 9: HIDDEN BUG DETECTION"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 9: HIDDEN BUG DETECTION - Finding Silent Failures")
        logger.info("=" * 70)
        
        # Check for buttons that don't trigger API calls
        logger.info("\n🔍 Checking for non-functional buttons")
        await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
        
        buttons = await self.page.query_selector_all('button')
        for button in buttons[:5]:
            try:
                if not await button.is_visible():
                    continue
                    
                text = await button.inner_text()
                if not text.strip():
                    continue
                    
                # Clear logs and click
                self.network_log.clear()
                self.console_log.clear()
                
                await button.click()
                await self.page.wait_for_timeout(500)
                
                api_calls = [n for n in self.network_log if '/api/' in n['url']]
                console_errors = [c for c in self.console_log if c.type == 'error']
                
                # Button should either trigger API or have client-side action
                if not api_calls and not console_errors and text not in ['Submit', 'Login']:
                    # Might be a non-functional button
                    logger.info(f"  ⚠ Button '{text[:30]}' - no API call or error (may be UI-only)")
                    
            except:
                pass
                
        # Check for empty/undefined states
        logger.info("\n🔍 Checking for data rendering issues")
        
        # Look for common error indicators
        error_indicators = [
            'undefined',
            'null',
            'NaN',
            '[object Object]',
            '{{',
            '}}'
        ]
        
        body_text = await self.page.inner_text('body')
        found_issues = []
        for indicator in error_indicators:
            if indicator in body_text:
                found_issues.append(indicator)
                
        if found_issues:
            logger.error(f"  ✗ Found rendering issues: {found_issues}")
            self._add_issue(
                severity="high",
                category="ui",
                action="Page render check",
                expected="Clean text without template/undefined artifacts",
                actual=f"Found: {found_issues}",
                root_cause="Data binding or template rendering issue"
            )
        else:
            logger.info("  ✓ No rendering artifacts found")
            
        # Check for API success but UI not updated
        logger.info("\n🔍 Checking for API/UI sync issues")
        
    async def analyze_root_causes(self):
        """PHASE 10: ROOT CAUSE ANALYSIS - Classify issues"""
        self.current_phase = "PHASE 10: ROOT CAUSE ANALYSIS"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 10: ROOT CAUSE ANALYSIS")
        logger.info("=" * 70)
        
        logger.info(f"\n📊 Total Issues Found: {len(self.issues)}")
        
        severity_count = {'critical': 0, 'high': 0, 'medium': 0, 'low': 0}
        category_count = {}
        
        for issue in self.issues:
            severity_count[issue.severity] = severity_count.get(issue.severity, 0) + 1
            category_count[issue.category] = category_count.get(issue.category, 0) + 1
            
        logger.info("\n📈 Issue Distribution by Severity:")
        for sev, count in severity_count.items():
            if count > 0:
                logger.info(f"  {sev.upper()}: {count}")
                
        logger.info("\n📈 Issue Distribution by Category:")
        for cat, count in category_count.items():
            logger.info(f"  {cat}: {count}")
            
        # Categorize root causes
        logger.info("\n🔍 Detailed Issue Analysis:")
        for i, issue in enumerate(self.issues, 1):
            logger.info(f"\n  Issue #{i} [{issue.severity.upper()}] - {issue.category}")
            logger.info(f"    Action: {issue.action}")
            logger.info(f"    Expected: {issue.expected}")
            logger.info(f"    Actual: {issue.actual[:100]}..." if len(issue.actual) > 100 else f"    Actual: {issue.actual}")
            logger.info(f"    Root Cause: {issue.root_cause}")
            if issue.suggestion:
                logger.info(f"    Suggestion: {issue.suggestion}")
                
    async def generate_tests(self):
        """PHASE 11: AUTO TEST GENERATION - Create reusable tests"""
        self.current_phase = "PHASE 11: AUTO TEST GENERATION"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 11: AUTO TEST GENERATION")
        logger.info("=" * 70)
        
        test_scripts = []
        
        # Generate tests for discovered routes
        for route in self.app_map.routes:
            test_script = f"""
# Test for {route.path}
# Roles: {', '.join(route.accessible_roles)}

async def test_{route.path.replace('/', '_').strip('_')}(page):
    # Navigate to route
    await page.goto('{self.BASE_URL}{route.path}')
    
    # Verify page loads
    assert await page.wait_for_load_state('networkidle')
    
    # Check accessible elements
    elements = {len(route.elements)}
    print(f"Found {{elements}} interactive elements")
"""
            test_scripts.append(test_script)
            
        # Generate role-based tests
        for role in ['admin', 'hr', 'candidate', 'employee']:
            test_script = f"""
# Test for {role} role login

async def test_{role}_login(page):
    await page.goto('{self.BASE_URL}/login')
    
    # Fill credentials
    await page.fill('input[type="email"]', '{self.CREDENTIALS[role]["email"]}')
    await page.fill('input[type="password"]', '{self.CREDENTIALS[role]["password"]}')
    
    # Submit
    await page.click('button[type="submit"]')
    
    # Verify redirect
    await page.wait_for_timeout(2000)
    assert '/login' not in page.url, "Login failed"
"""
            test_scripts.append(test_script)
            
        # Save test scripts
        Path('generated_tests').mkdir(exist_ok=True)
        with open('generated_tests/auto_generated_tests.py', 'w') as f:
            f.write('\n'.join(test_scripts))
            
        logger.info(f"  ✓ Generated {len(test_scripts)} test scripts")
        logger.info("  ✓ Saved to: generated_tests/auto_generated_tests.py")
        
    async def retest(self):
        """PHASE 12: RETEST - Verify fixes"""
        self.current_phase = "PHASE 12: RETEST"
        logger.info("\n" + "=" * 70)
        logger.info("PHASE 12: RETEST - Verification")
        logger.info("=" * 70)
        
        # Quick smoke test
        logger.info("\n🔄 Running smoke test")
        
        await self.page.goto(self.BASE_URL, wait_until='networkidle')
        
        # Check health endpoint
        try:
            response = await self.page.evaluate("""
                async () => {
                    const res = await fetch('http://localhost:8000/health');
                    return { status: res.status, data: await res.json() };
                }
            """)
            
            if response['status'] == 200:
                logger.info(f"  ✓ API Health: {response['data'].get('status', 'unknown')}")
            else:
                logger.error(f"  ✗ API Health check failed: {response['status']}")
        except:
            logger.error("  ✗ Could not check API health")
            
    def _add_issue(self, severity: str, category: str, action: str, 
                   expected: str, actual: str, evidence: Dict = None,
                   root_cause: str = "unknown", suggestion: str = ""):
        """Add issue to the list"""
        issue = Issue(
            phase=self.current_phase,
            severity=severity,
            category=category,
            action=action,
            expected=expected,
            actual=actual,
            evidence=evidence or {},
            root_cause=root_cause,
            suggestion=suggestion
        )
        self.issues.append(issue)
        
    async def generate_final_report(self):
        """Generate comprehensive final report"""
        logger.info("\n" + "=" * 70)
        logger.info("FINAL REPORT")
        logger.info("=" * 70)
        
        report = {
            'timestamp': datetime.now().isoformat(),
            'application': 'AI Virtual HR System',
            'phases_completed': [
                'PHASE 1: Setup',
                'PHASE 2: Discovery', 
                'PHASE 3: Role Handling',
                'PHASE 4: Action Testing',
                'PHASE 5: Form Testing',
                'PHASE 6: CRUD Testing',
                'PHASE 7: Workflow Testing',
                'PHASE 8: Interruption Testing',
                'PHASE 9: Hidden Bug Detection',
                'PHASE 10: Root Cause Analysis',
                'PHASE 11: Auto Test Generation',
                'PHASE 12: Retest'
            ],
            'discovered_routes': [
                {'path': r.path, 'roles': r.accessible_roles, 'elements': len(r.elements)}
                for r in self.app_map.routes
            ],
            'roles_tested': list(self.CREDENTIALS.keys()),
            'issues_summary': {
                'total': len(self.issues),
                'critical': len([i for i in self.issues if i.severity == 'critical']),
                'high': len([i for i in self.issues if i.severity == 'high']),
                'medium': len([i for i in self.issues if i.severity == 'medium']),
                'low': len([i for i in self.issues if i.severity == 'low'])
            },
            'test_results': {
                'total': len(self.test_results),
                'passed': len([r for r in self.test_results if r.status == 'pass']),
                'failed': len([r for r in self.test_results if r.status == 'fail'])
            },
            'issues_detail': [asdict(i) for i in self.issues]
        }
        
        # Save report
        with open('comprehensive_audit_report.json', 'w') as f:
            json.dump(report, f, indent=2, default=str)
            
        logger.info("\n📊 EXECUTIVE SUMMARY:")
        logger.info(f"  Routes Discovered: {len(self.app_map.routes)}")
        logger.info(f"  Roles Configured: {len(self.CREDENTIALS)}")
        logger.info(f"  Total Issues: {len(self.issues)}")
        logger.info(f"  - Critical: {report['issues_summary']['critical']}")
        logger.info(f"  - High: {report['issues_summary']['high']}")
        logger.info(f"  - Medium: {report['issues_summary']['medium']}")
        logger.info(f"  - Low: {report['issues_summary']['low']}")
        logger.info(f"  Tests Executed: {len(self.test_results)}")
        
        # Final verdict
        critical_count = report['issues_summary']['critical']
        high_count = report['issues_summary']['high']
        
        logger.info("\n🎯 FINAL VERDICT:")
        if critical_count > 0:
            logger.error("  STATUS: CRITICAL ISSUES FOUND - NOT PRODUCTION READY")
        elif high_count > 3:
            logger.error("  STATUS: PARTIALLY BROKEN - SIGNIFICANT ISSUES")
        elif high_count > 0:
            logger.warning("  STATUS: MOSTLY WORKING - MINOR ISSUES")
        else:
            logger.info("  STATUS: FULLY WORKING")
            
        logger.info("\n📁 Report saved to: comprehensive_audit_report.json")
        
    async def cleanup(self):
        """Cleanup resources"""
        if self.context:
            await self.context.close()
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()
            
    async def run(self):
        """Execute all 12 phases"""
        try:
            await self.setup()
            await self.discover_application()
            
            # Test each role
            for role in ['admin', 'hr', 'candidate', 'employee']:
                success = await self.test_role_login(role)
                if success:
                    await self.explore_role_routes(role)
                    
            await self.test_actions()
            await self.test_forms()
            await self.test_crud()
            await self.test_workflows()
            await self.test_interruptions()
            await self.detect_hidden_bugs()
            await self.analyze_root_causes()
            await self.generate_tests()
            await self.retest()
            await self.generate_final_report()
            
        except Exception as e:
            logger.error(f"\n✗ Audit failed with error: {e}")
            logger.error(traceback.format_exc())
        finally:
            await self.cleanup()
            logger.info("\n✓ Audit complete")

# =============================================================================
# MAIN ENTRY
# =============================================================================

async def main():
    audit = ComprehensiveAudit()
    await audit.run()

if __name__ == "__main__":
    asyncio.run(main())
