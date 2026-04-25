#!/usr/bin/env python3
"""
FAST FINAL VERIFICATION - Iteration 3
Quick validation that auth fix works across all roles
"""

import asyncio
import json
import sys
from datetime import datetime
from dataclasses import dataclass, asdict
from playwright.async_api import async_playwright

@dataclass
class Result:
    test: str
    status: str  # PASS, FAIL, SKIP
    detail: str = ""

class FastFinalTest:
    BASE_URL = "http://localhost:5173"
    USERS = {
        "admin": {"email": "admin@hr.com", "password": "admin123"},
        "hr": {"email": "hr@hr.com", "password": "hr123"},
        "candidate": {"email": "candidate@test.com", "password": "candidate123"},
        "employee": {"email": "employee@company.com", "password": "employee123"}
    }
    
    def log(self, icon, msg):
        print(f"{icon} {msg}")
        
    async def run(self):
        print("=" * 60)
        print("FAST FINAL VERIFICATION - ITERATION 3")
        print("=" * 60)
        
        pw = await async_playwright().start()
        browser = await pw.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()
        
        results = []
        
        # Test 1: API Login (fastest)
        print("\n[1] Testing API Login...")
        for role, creds in self.USERS.items():
            try:
                resp = await page.evaluate(f"""
                    async () => {{
                        const r = await fetch('http://localhost:8000/api/auth/login', {{
                            method: 'POST',
                            headers: {{'Content-Type': 'application/json'}},
                            body: JSON.stringify({{email: '{creds['email']}', password: '{creds['password']}'}})
                        }});
                        return {{status: r.status}};
                    }}
                """)
                status = "PASS" if resp.get('status') == 200 else "FAIL"
                results.append(Result(f"api_{role}", status, f"HTTP {resp.get('status')}"))
                self.log("✅" if status == "PASS" else "❌", f"API {role}: {status}")
            except Exception as e:
                results.append(Result(f"api_{role}", "FAIL", str(e)))
                self.log("❌", f"API {role}: ERROR - {e}")
                
        # Test 2: UI Login Flow
        print("\n[2] Testing UI Login Flow...")
        for role, creds in self.USERS.items():
            try:
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', creds["email"])
                await page.fill('input[type="password"]', creds["password"])
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(2000)
                
                if '/login' in page.url:
                    results.append(Result(f"ui_{role}", "FAIL", "Still on login"))
                    self.log("❌", f"UI {role}: FAIL - Stuck on login")
                else:
                    results.append(Result(f"ui_{role}", "PASS", f"Redirected"))
                    self.log("✅", f"UI {role}: PASS")
            except Exception as e:
                results.append(Result(f"ui_{role}", "FAIL", str(e)))
                self.log("❌", f"UI {role}: ERROR")
                
        # Test 3: Key Protected Routes
        print("\n[3] Testing Protected Routes...")
        key_routes = [
            ("admin", "/admin/dashboard"),
            ("hr", "/hr/dashboard"),
            ("candidate", "/candidate/dashboard"),
            ("employee", "/employee/dashboard"),
        ]
        
        for role, route in key_routes:
            try:
                # Re-login
                await page.goto(f"{self.BASE_URL}/login", wait_until='domcontentloaded')
                await page.fill('input[type="email"]', self.USERS[role]["email"])
                await page.fill('input[type="password"]', self.USERS[role]["password"])
                await page.click('button[type="submit"]')
                await page.wait_for_timeout(1500)
                
                # Try route
                await page.goto(f"{self.BASE_URL}{route}", wait_until='domcontentloaded')
                await page.wait_for_timeout(1000)
                
                if '/login' in page.url:
                    results.append(Result(f"route_{role}", "FAIL", "Blocked"))
                    self.log("❌", f"Route {route}: BLOCKED")
                else:
                    results.append(Result(f"route_{role}", "PASS", "Accessible"))
                    self.log("✅", f"Route {route}: PASS")
            except Exception as e:
                results.append(Result(f"route_{role}", "FAIL", str(e)))
                self.log("❌", f"Route {route}: ERROR")
                
        # Summary
        print("\n" + "=" * 60)
        print("FINAL RESULTS")
        print("=" * 60)
        
        total = len(results)
        passed = len([r for r in results if r.status == "PASS"])
        failed = total - passed
        
        print(f"\nTotal: {total} | ✅ PASS: {passed} | ❌ FAIL: {failed}")
        print(f"Success Rate: {passed/max(total,1)*100:.1f}%")
        
        if failed == 0:
            print("\n🎉 SYSTEM STABLE - ALL TESTS PASSED")
            verdict = "STABLE"
        elif failed <= 2:
            print("\n⚠️ MOSTLY STABLE - Minor issues")
            verdict = "MOSTLY_STABLE"
        else:
            print("\n❌ UNSTABLE - Issues remain")
            verdict = "UNSTABLE"
            
        # Save
        report = {
            'timestamp': datetime.now().isoformat(),
            'iteration': 3,
            'summary': {'total': total, 'passed': passed, 'failed': failed, 'rate': passed/max(total,1)*100},
            'verdict': verdict,
            'results': [asdict(r) for r in results]
        }
        
        with open('fast_final_report.json', 'w') as f:
            json.dump(report, f, indent=2)
        print("\n📁 fast_final_report.json saved")
        
        await browser.close()
        await pw.stop()
        
        return verdict

async def main():
    test = FastFinalTest()
    result = await test.run()
    print(f"\n{'=' * 60}")
    print(f"VERDICT: {result}")
    print("=" * 60)
    
if __name__ == "__main__":
    asyncio.run(main())
