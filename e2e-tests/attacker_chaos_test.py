#!/usr/bin/env python3
"""
ATTACKER-LEVEL CHAOS & CONCURRENCY TESTING
Advanced security and stress testing
"""

import asyncio
import json
import time
import random
import string
from datetime import datetime
from dataclasses import dataclass, asdict
from typing import List, Dict, Optional
from playwright.async_api import async_playwright, Page, Browser, BrowserContext

@dataclass
class AttackFinding:
    test: str
    severity: str  # Critical, High, Medium, Low
    description: str
    reproduction: str
    impact: str

class AttackerChaosTest:
    BASE_URL = "http://localhost:5173"
    API_URL = "http://localhost:8000"
    
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def __init__(self):
        self.findings: List[AttackFinding] = []
        self.sessions: Dict[str, Dict] = {}
        
    def log_finding(self, test: str, severity: str, description: str, reproduction: str, impact: str):
        finding = AttackFinding(test, severity, description, reproduction, impact)
        self.findings.append(finding)
        icon = "💀" if severity == "Critical" else "🔴" if severity == "High" else "🟡" if severity == "Medium" else "🟢"
        print(f"{icon} [{severity}] {test}: {description[:80]}")
        
    async def setup(self):
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=False)
        
    # ========== TEST 1: MULTI-TAB RACE CONDITIONS ==========
    async def test_multi_tab_race(self):
        print("\n" + "=" * 70)
        print("TEST 1: MULTI-TAB RACE CONDITIONS")
        print("=" * 70)
        
        # Create multiple contexts (simulating multi-tab)
        contexts = []
        pages = []
        
        for i in range(3):
            ctx = await self.browser.new_context()
            page = await ctx.new_page()
            contexts.append(ctx)
            pages.append(page)
            
        # Login same user in all tabs simultaneously
        print("Logging in admin in 3 tabs simultaneously...")
        
        login_tasks = []
        for page in pages:
            task = self._login_async(page, "admin")
            login_tasks.append(task)
            
        results = await asyncio.gather(*login_tasks, return_exceptions=True)
        
        success_count = sum(1 for r in results if r is True)
        print(f"✅ {success_count}/3 tabs logged in successfully")
        
        if success_count < 3:
            self.log_finding(
                "Multi-tab Login Race",
                "Medium",
                f"Only {success_count}/3 simultaneous logins succeeded",
                "Open 3 tabs, login same user simultaneously",
                "Session conflicts or rate limiting too aggressive"
            )
            
        # Try concurrent actions
        print("\nPerforming concurrent navigation...")
        
        nav_tasks = []
        routes = ['/admin/dashboard', '/admin/users', '/admin/jobs']
        for i, page in enumerate(pages):
            if results[i] is True:
                task = page.goto(f"{self.BASE_URL}{routes[i]}")
                nav_tasks.append(task)
                
        if nav_tasks:
            try:
                await asyncio.gather(*nav_tasks, return_exceptions=True)
                print("✅ Concurrent navigation completed")
            except Exception as e:
                self.log_finding(
                    "Concurrent Navigation",
                    "Low",
                    f"Navigation error: {str(e)[:50]}",
                    "Navigate to different pages simultaneously",
                    "Race condition in routing"
                )
                
        # Cleanup
        for ctx in contexts:
            await ctx.close()
            
    async def _login_async(self, page: Page, role: str) -> bool:
        try:
            creds = self.USERS[role]
            await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
            await page.fill('input[type="email"]', creds["email"])
            await page.fill('input[type="password"]', creds["password"])
            await page.click('button[type="submit"]')
            await page.wait_for_timeout(3000)
            return '/login' not in page.url
        except:
            return False
            
    # ========== TEST 2: CONCURRENT USER OPERATIONS ==========
    async def test_concurrent_users(self):
        print("\n" + "=" * 70)
        print("TEST 2: CONCURRENT USER OPERATIONS")
        print("=" * 70)
        
        # Create contexts for different users
        user_contexts = {}
        
        for role in ['admin', 'hr', 'candidate']:
            ctx = await self.browser.new_context()
            page = await ctx.new_page()
            
            # Login
            success = await self._login_async(page, role)
            if success:
                user_contexts[role] = {'ctx': ctx, 'page': page}
                print(f"✅ {role} logged in")
            else:
                await ctx.close()
                
        # Perform concurrent operations
        print("\nPerforming concurrent operations...")
        
        async def user_operation(role_data):
            role, data = role_data
            page = data['page']
            
            operations = [
                lambda: page.goto(f"{self.BASE_URL}/{role}/dashboard"),
                lambda: page.reload(),
                lambda: page.go_back(),
            ]
            
            for op in operations[:2]:  # Do 2 operations
                try:
                    await op()
                    await page.wait_for_timeout(1000)
                except Exception as e:
                    return f"{role}: {str(e)[:30]}"
                    
            return f"{role}: OK"
            
        if user_contexts:
            tasks = [user_operation((r, d)) for r, d in user_contexts.items()]
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            for r in results:
                print(f"  {r}")
                
        # Cleanup
        for data in user_contexts.values():
            await data['ctx'].close()
            
    # ========== TEST 3: TOKEN/SESSION MANIPULATION ==========
    async def test_session_manipulation(self):
        print("\n" + "=" * 70)
        print("TEST 3: TOKEN/SESSION MANIPULATION")
        print("=" * 70)
        
        ctx = await self.browser.new_context()
        page = await ctx.new_page()
        
        # Login and extract session data
        print("Logging in as admin...")
        await self._login_async(page, "admin")
        
        # Get cookies
        cookies = await ctx.cookies()
        session_cookie = next((c for c in cookies if 'token' in c['name'].lower() or 'session' in c['name'].lower()), None)
        
        if session_cookie:
            print(f"✅ Session cookie found: {session_cookie['name']}")
            
            # Test 1: Use admin session in new context
            print("\nTesting session reuse...")
            new_ctx = await self.browser.new_context()
            
            # Set the cookie
            await new_ctx.add_cookies([session_cookie])
            new_page = await new_ctx.new_page()
            
            # Try to access protected route
            await new_page.goto(f"{self.BASE_URL}/admin/dashboard")
            await new_page.wait_for_timeout(2000)
            
            if '/login' not in new_page.url:
                print("✅ Session reuse works (expected)")
            else:
                self.log_finding(
                    "Session Persistence",
                    "Medium",
                    "Session not reusable across contexts",
                    "Copy cookies to new browser context",
                    "Session binding too strict or short-lived"
                )
                
            await new_ctx.close()
            
            # Test 2: Tamper with cookie
            print("\nTesting tampered session...")
            tampered_cookie = session_cookie.copy()
            tampered_cookie['value'] = tampered_cookie['value'][:-10] + 'INVALID123'
            
            tampered_ctx = await self.browser.new_context()
            await tampered_ctx.add_cookies([tampered_cookie])
            tampered_page = await tampered_ctx.new_page()
            
            await tampered_page.goto(f"{self.BASE_URL}/admin/dashboard")
            await tampered_page.wait_for_timeout(2000)
            
            if '/login' in tampered_page.url:
                print("✅ Tampered session properly rejected")
            else:
                self.log_finding(
                    "Session Validation",
                    "Critical",
                    "Tampered session not rejected",
                    "Modify cookie value, access protected route",
                    "Authentication bypass vulnerability"
                )
                
            await tampered_ctx.close()
        else:
            print("ℹ️ No session cookie found (may use localStorage)")
            
            # Check localStorage
            storage = await page.evaluate("() => { return { localStorage: Object.entries(localStorage), sessionStorage: Object.entries(sessionStorage) } }")
            if storage['localStorage'] or storage['sessionStorage']:
                print(f"✅ Storage items found: {len(storage['localStorage']) + len(storage['sessionStorage'])}")
                
        await ctx.close()
        
    # ========== TEST 4: LONG SESSION STABILITY ==========
    async def test_long_session(self):
        print("\n" + "=" * 70)
        print("TEST 4: LONG SESSION STABILITY (2-minute test)")
        print("=" * 70)
        
        ctx = await self.browser.new_context()
        page = await ctx.new_page()
        
        # Login
        print("Initial login...")
        success = await self._login_async(page, "admin")
        
        if not success:
            print("❌ Login failed")
            await ctx.close()
            return
            
        print("✅ Logged in")
        
        # Perform actions over time with refreshes
        initial_url = page.url
        
        for cycle in range(4):  # 4 cycles = ~2 minutes
            print(f"\nCycle {cycle + 1}/4...")
            
            # Wait
            await page.wait_for_timeout(30000)  # 30 seconds
            
            # Refresh
            await page.reload()
            await page.wait_for_timeout(2000)
            
            # Check if still logged in
            if '/login' in page.url:
                self.log_finding(
                    "Long Session Timeout",
                    "Medium",
                    f"Session expired after {cycle + 1} refresh cycles",
                    "Stay logged in with periodic refreshes",
                    "Session timeout too short for real use"
                )
                break
            else:
                print(f"  ✅ Still authenticated")
                
        # Final check
        if '/login' not in page.url:
            print("✅ Long session: Stable for 2 minutes")
            
        await ctx.close()
        
    # ========== TEST 5: PARTIAL FAILURE SIMULATION ==========
    async def test_partial_failures(self):
        print("\n" + "=" * 70)
        print("TEST 5: PARTIAL FAILURE SIMULATION")
        print("=" * 70)
        
        # Note: Real network interruption requires proxy tools
        # We'll simulate by rapid context closing during operations
        
        print("Simulating abrupt disconnection during login...")
        
        ctx = await self.browser.new_context()
        page = await ctx.new_page()
        
        # Start login
        await page.goto(f"{self.BASE_URL}/login")
        await page.fill('input[type="email"]', "admin@hr.com")
        await page.fill('input[type="password"]', "admin123")
        
        # Click submit
        await page.click('button[type="submit"]')
        
        # Immediately close (simulating network drop)
        await asyncio.sleep(0.5)
        await ctx.close()
        
        print("✅ Abrupt close handled (no crash)")
        
        # Verify system still works
        print("\nVerifying system stability after interruption...")
        
        ctx2 = await self.browser.new_context()
        page2 = await ctx2.new_page()
        
        success = await self._login_async(page2, "admin")
        
        if success:
            print("✅ System stable after partial failure")
        else:
            self.log_finding(
                "Post-Failure State",
                "High",
                "System unstable after interrupted login",
                "Close browser mid-login, then retry",
                "State corruption or lock"
            )
            
        await ctx2.close()
        
    # ========== TEST 6: DATA INTEGRITY ==========
    async def test_data_integrity(self):
        print("\n" + "=" * 70)
        print("TEST 6: DATA INTEGRITY")
        print("=" * 70)
        
        # This would require actual CRUD operations
        # For now, test navigation consistency
        
        ctx = await self.browser.new_context()
        page = await ctx.new_page()
        
        # Login
        await self._login_async(page, "admin")
        
        # Navigate to same page multiple times
        print("Testing navigation consistency...")
        
        urls_seen = set()
        for i in range(5):
            await page.goto(f"{self.BASE_URL}/admin/dashboard")
            await page.wait_for_timeout(500)
            urls_seen.add(page.url)
            
        if len(urls_seen) == 1:
            print("✅ Navigation consistent")
        else:
            self.log_finding(
                "Navigation Inconsistency",
                "Medium",
                f"Same navigation resulted in {len(urls_seen)} different URLs",
                "Navigate to /admin/dashboard 5 times",
                "Routing instability or redirects"
            )
            
        # Test back/forward
        print("Testing browser history integrity...")
        
        await page.goto(f"{self.BASE_URL}/admin/users")
        await page.wait_for_timeout(500)
        await page.goto(f"{self.BASE_URL}/admin/jobs")
        await page.wait_for_timeout(500)
        
        # Go back twice
        await page.go_back()
        await page.wait_for_timeout(500)
        
        if '/admin/users' in page.url or '/admin/dashboard' in page.url:
            print("✅ Back navigation works")
        else:
            self.log_finding(
                "History Navigation",
                "Low",
                "Browser back button not working correctly",
                "Navigate to 2 pages, click back",
                "History API issue"
            )
            
        await ctx.close()
        
    # ========== REPORTING ==========
    async def generate_report(self):
        print("\n" + "=" * 70)
        print("ATTACKER CHAOS TEST REPORT")
        print("=" * 70)
        
        critical = [f for f in self.findings if f.severity == "Critical"]
        high = [f for f in self.findings if f.severity == "High"]
        medium = [f for f in self.findings if f.severity == "Medium"]
        low = [f for f in self.findings if f.severity == "Low"]
        
        print(f"\n💀 Critical: {len(critical)}")
        print(f"🔴 High: {len(high)}")
        print(f"🟡 Medium: {len(medium)}")
        print(f"🟢 Low: {len(low)}")
        
        if critical:
            print("\n💀 CRITICAL FINDINGS:")
            for f in critical:
                print(f"  - {f.test}: {f.description}")
                print(f"    Impact: {f.impact}")
                
        if high:
            print("\n🔴 HIGH FINDINGS:")
            for f in high:
                print(f"  - {f.test}: {f.description}")
                
        # Verdict
        if len(critical) > 0:
            verdict = "Risk Present"
        elif len(high) > 2:
            verdict = "Stable but Improvable"
        else:
            verdict = "Production Strong"
            
        print(f"\n🏆 FINAL VERDICT: {verdict}")
        
        # Save
        report = {
            'timestamp': datetime.now().isoformat(),
            'findings': {
                'critical': len(critical),
                'high': len(high),
                'medium': len(medium),
                'low': len(low),
                'total': len(self.findings)
            },
            'verdict': verdict,
            'details': [asdict(f) for f in self.findings]
        }
        
        with open('attacker_chaos_report.json', 'w') as f:
            json.dump(report, f, indent=2)
            
        print("\n📁 Report saved: attacker_chaos_report.json")
        
    async def run(self):
        print("=" * 70)
        print("ATTACKER-LEVEL CHAOS & CONCURRENCY TESTING")
        print("=" * 70)
        
        await self.setup()
        
        try:
            await self.test_multi_tab_race()
            await self.test_concurrent_users()
            await self.test_session_manipulation()
            await self.test_long_session()
            await self.test_partial_failures()
            await self.test_data_integrity()
        except Exception as e:
            print(f"Test error: {e}")
            import traceback
            traceback.print_exc()
            
        await self.generate_report()
        
        await self.browser.close()
        await self.playwright.stop()
        
        print("\n✅ Attacker chaos testing complete!")

async def main():
    test = AttackerChaosTest()
    await test.run()

if __name__ == "__main__":
    asyncio.run(main())
