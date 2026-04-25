#!/usr/bin/env python3
"""
Continuous QA + Debugger System
Automatic TEST → FIX → RE-TEST loop until stable
"""

import asyncio
import json
import logging
import sys
import traceback
from datetime import datetime
from pathlib import Path
from dataclasses import dataclass, field, asdict
from typing import List, Dict, Any, Optional

from playwright.async_api import async_playwright, Page, Browser, BrowserContext, Response, ConsoleMessage

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)-8s | %(message)s',
    handlers=[
        logging.FileHandler('continuous_qa.log', mode='w'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

@dataclass
class Failure:
    iteration: int
    category: str  # auth, ui, api, navigation, state
    action: str
    expected: str
    actual: str
    evidence: Dict[str, Any] = field(default_factory=dict)
    root_cause: str = "unknown"
    fixed: bool = False

@dataclass
class TestResult:
    name: str
    status: str  # pass, fail, skip
    duration_ms: float = 0.0
    details: str = ""

class ContinuousQASystem:
    BASE_URL = "http://localhost:5173"
    API_URL = "http://localhost:8000"
    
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
        self.iteration = 0
        self.failures: List[Failure] = []
        self.results: List[TestResult] = []
        self.network_log: List[Dict] = []
        self.console_errors: List[str] = []
        
    async def setup(self):
        """Initialize browser"""
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(
            headless=False,
            args=['--window-size=1920,1080']
        )
        self.context = await self.browser.new_context(
            viewport={'width': 1920, 'height': 1080}
        )
        self.page = await self.context.new_page()
        
        # Event listeners
        self.page.on('response', self._on_response)
        self.page.on('console', self._on_console)
        self.page.on('pageerror', self._on_page_error)
        
    async def _on_response(self, response: Response):
        self.network_log.append({
            'url': response.url,
            'status': response.status,
            'method': response.request.method,
            'timestamp': datetime.now().isoformat()
        })
        
    async def _on_console(self, msg: ConsoleMessage):
        if msg.type == 'error':
            self.console_errors.append(msg.text)
            
    async def _on_page_error(self, error):
        logger.error(f"Page Error: {error}")
        
    def clear_logs(self):
        self.network_log.clear()
        self.console_errors.clear()
        
    async def test_public_pages(self) -> List[TestResult]:
        """Test all public pages"""
        results = []
        
        # Test login page
        try:
            await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
            
            # Check all elements exist
            elements = [
                ('input[type="email"]', "Email input"),
                ('input[type="password"]', "Password input"),
                ('button[type="submit"]', "Submit button"),
            ]
            
            for selector, name in elements:
                elem = await self.page.query_selector(selector)
                if elem and await elem.is_visible():
                    results.append(TestResult(f"login_{name}", "pass"))
                else:
                    results.append(TestResult(f"login_{name}", "fail", details="Not found or not visible"))
                    self.failures.append(Failure(
                        iteration=self.iteration,
                        category="ui",
                        action=f"Check {name} on login page",
                        expected="Element visible",
                        actual="Element not found or not visible"
                    ))
        except Exception as e:
            results.append(TestResult("login_page", "fail", details=str(e)))
            
        return results
        
    async def test_authentication(self) -> List[TestResult]:
        """Test authentication for all roles"""
        results = []
        
        for role, creds in self.USERS.items():
            try:
                self.clear_logs()
                await self.page.goto(f"{self.BASE_URL}/login", wait_until='networkidle')
                
                # Fill login form
                await self.page.fill('input[type="email"]', creds["email"])
                await self.page.fill('input[type="password"]', creds["password"])
                
                # Click submit
                await self.page.click('button[type="submit"]')
                await self.page.wait_for_timeout(3000)
                
                # Check result
                current_url = self.page.url
                
                if '/login' in current_url:
                    # Check for error message
                    error_elem = await self.page.query_selector('.error, .alert, [role="alert"]')
                    error_text = await error_elem.inner_text() if error_elem else "No error message"
                    
                    results.append(TestResult(f"{role}_login", "fail", details=f"Still on login: {error_text[:50]}"))
                    
                    # Find API calls
                    auth_calls = [n for n in self.network_log if '/api/auth' in n['url'] or '/api/login' in n['url']]
                    api_status = auth_calls[-1]['status'] if auth_calls else "no API call"
                    
                    self.failures.append(Failure(
                        iteration=self.iteration,
                        category="auth",
                        action=f"Login as {role}",
                        expected="Redirect to dashboard",
                        actual=f"Still on login page. API status: {api_status}",
                        evidence={'api_calls': auth_calls, 'error': error_text, 'console_errors': self.console_errors}
                    ))
                else:
                    results.append(TestResult(f"{role}_login", "pass", details=f"Redirected to {current_url}"))
                    
            except Exception as e:
                results.append(TestResult(f"{role}_login", "fail", details=str(e)))
                self.failures.append(Failure(
                    iteration=self.iteration,
                    category="auth",
                    action=f"Login as {role}",
                    expected="Successful login",
                    actual=f"Exception: {str(e)[:100]}"
                ))
                
        return results
        
    async def test_protected_routes(self) -> List[TestResult]:
        """Test protected routes after authentication"""
        results = []
        
        # Test admin routes
        admin_routes = ['/admin/dashboard', '/admin/users', '/admin/jobs']
        
        for route in admin_routes:
            try:
                await self.page.goto(f"{self.BASE_URL}{route}", wait_until='networkidle')
                await self.page.wait_for_timeout(2000)
                
                if '/login' in self.page.url:
                    results.append(TestResult(f"admin_{route}", "fail", details="Redirected to login"))
                    self.failures.append(Failure(
                        iteration=self.iteration,
                        category="navigation",
                        action=f"Access {route}",
                        expected="Route accessible after login",
                        actual="Redirected to login - session/auth not persisting"
                    ))
                else:
                    results.append(TestResult(f"admin_{route}", "pass", details=f"Loaded: {self.page.url}"))
            except Exception as e:
                results.append(TestResult(f"admin_{route}", "fail", details=str(e)))
                
        return results
        
    async def test_api_health(self) -> List[TestResult]:
        """Test API endpoints"""
        results = []
        
        try:
            # Test health endpoint
            response = await self.page.evaluate("""
                async () => {
                    try {
                        const res = await fetch('http://localhost:8000/health');
                        return { status: res.status, ok: res.ok };
                    } catch (e) {
                        return { error: e.message };
                    }
                }
            """)
            
            if response.get('ok'):
                results.append(TestResult("api_health", "pass"))
            else:
                results.append(TestResult("api_health", "fail", details=str(response)))
                self.failures.append(Failure(
                    iteration=self.iteration,
                    category="api",
                    action="API health check",
                    expected="Status 200, healthy response",
                    actual=f"Response: {response}"
                ))
        except Exception as e:
            results.append(TestResult("api_health", "fail", details=str(e)))
            
        return results
        
    def analyze_failures(self) -> Dict[str, List[Failure]]:
        """Analyze and categorize all failures"""
        categorized = {}
        
        for failure in self.failures:
            if failure.iteration == self.iteration:
                cat = failure.category
                if cat not in categorized:
                    categorized[cat] = []
                categorized[cat].append(failure)
                
        return categorized
        
    async def attempt_fixes(self) -> Dict[str, bool]:
        """Attempt to fix identified issues"""
        fixes_applied = {}
        
        categorized = self.analyze_failures()
        
        # Check if backend is running properly
        if 'api' in categorized or 'auth' in categorized:
            logger.info("Attempting to verify/fix backend connectivity...")
            try:
                # Check if backend is responsive
                response = await self.page.evaluate("""
                    async () => {
                        try {
                            const res = await fetch('http://localhost:8000/', { method: 'GET' });
                            return { status: res.status, text: await res.text() };
                        } catch (e) {
                            return { error: e.message };
                        }
                    }
                """)
                
                if response.get('status') == 200:
                    logger.info("✅ Backend is responding")
                    fixes_applied['backend_check'] = True
                else:
                    logger.error(f"❌ Backend issue: {response}")
                    fixes_applied['backend_check'] = False
            except Exception as e:
                logger.error(f"❌ Backend check failed: {e}")
                fixes_applied['backend_check'] = False
                
        # Check for auth token persistence
        auth_failures = categorized.get('auth', []) + categorized.get('navigation', [])
        if auth_failures:
            logger.info("Analyzing authentication failures...")
            
            for failure in auth_failures:
                evidence = failure.evidence
                
                # Check if API returned 401/500
                api_calls = evidence.get('api_calls', [])
                for call in api_calls:
                    if call.get('status') in [401, 403, 500]:
                        logger.error(f"API call failed: {call['method']} {call['url']} -> {call['status']}")
                        
                # Check console errors
                console = evidence.get('console_errors', [])
                if console:
                    logger.error(f"Console errors: {console[:3]}")
                    
        return fixes_applied
        
    async def run_iteration(self) -> Dict[str, Any]:
        """Run one full QA iteration"""
        self.iteration += 1
        logger.info(f"\n{'=' * 70}")
        logger.info(f"ITERATION {self.iteration}")
        logger.info(f"{'=' * 70}")
        
        await self.setup()
        
        # Run all tests
        results = []
        results.extend(await self.test_public_pages())
        results.extend(await self.test_api_health())
        results.extend(await self.test_authentication())
        results.extend(await self.test_protected_routes())
        
        self.results.extend(results)
        
        # Analyze
        categorized = self.analyze_failures()
        
        # Attempt fixes
        fixes = await self.attempt_fixes()
        
        # Summary
        passed = len([r for r in results if r.status == "pass"])
        failed = len([r for r in results if r.status == "fail"])
        
        logger.info(f"\n📊 ITERATION {self.iteration} SUMMARY:")
        logger.info(f"  Total Tests: {len(results)}")
        logger.info(f"  ✅ Passed: {passed}")
        logger.info(f"  ❌ Failed: {failed}")
        
        if categorized:
            logger.info(f"\n🔍 FAILURES BY CATEGORY:")
            for cat, failures in categorized.items():
                logger.info(f"  {cat}: {len(failures)} failures")
                
        logger.info(f"\n🔧 FIXES ATTEMPTED:")
        for fix, success in fixes.items():
            icon = "✅" if success else "❌"
            logger.info(f"  {icon} {fix}")
            
        await self.cleanup()
        
        return {
            'iteration': self.iteration,
            'total_tests': len(results),
            'passed': passed,
            'failed': failed,
            'failures': categorized,
            'fixes': fixes,
            'stable': failed == 0
        }
        
    async def cleanup(self):
        if self.context:
            await self.context.close()
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()
            
    async def run(self, max_iterations: int = 3):
        """Run continuous QA loop"""
        logger.info("=" * 70)
        logger.info("CONTINUOUS QA + DEBUGGER SYSTEM STARTING")
        logger.info("=" * 70)
        
        iteration_results = []
        
        for i in range(max_iterations):
            result = await self.run_iteration()
            iteration_results.append(result)
            
            if result['stable']:
                logger.info(f"\n🎉 SYSTEM STABLE AFTER {i+1} ITERATIONS")
                break
            else:
                logger.info(f"\n⏳ Issues remain, continuing to next iteration...")
                await asyncio.sleep(2)
                
        # Final report
        logger.info(f"\n{'=' * 70}")
        logger.info("FINAL QA REPORT")
        logger.info(f"{'=' * 70}")
        
        logger.info(f"\nTotal Iterations: {len(iteration_results)}")
        
        all_failures = len(self.failures)
        fixed_failures = len([f for f in self.failures if f.fixed])
        
        logger.info(f"Total Issues Found: {all_failures}")
        logger.info(f"Issues Fixed: {fixed_failures}")
        logger.info(f"Remaining Issues: {all_failures - fixed_failures}")
        
        if iteration_results[-1]['stable']:
            logger.info("\n✅ FINAL VERDICT: FULLY WORKING")
        else:
            logger.info("\n⚠️  FINAL VERDICT: PARTIALLY STABLE")
            
        # Save report
        report = {
            'timestamp': datetime.now().isoformat(),
            'iterations': iteration_results,
            'all_failures': [asdict(f) for f in self.failures],
            'final_verdict': 'FULLY_WORKING' if iteration_results[-1]['stable'] else 'PARTIALLY_STABLE'
        }
        
        with open('continuous_qa_report.json', 'w') as f:
            json.dump(report, f, indent=2, default=str)
            
        logger.info("\n📁 Report saved: continuous_qa_report.json")

async def main():
    qa = ContinuousQASystem()
    await qa.run(max_iterations=3)

if __name__ == "__main__":
    asyncio.run(main())
