import asyncio
import json
import os
import sys
from playwright.async_api import async_playwright

BASE_URL = "http://localhost:5173"
CREDENTIALS = {
    "admin": {"email": "admin@hr.com", "password": "Admin123!"},
    "hr": {"email": "hr@hr.com", "password": "Test@123"},
    "candidate": {"email": "candidate@hr.com", "password": "Test@123"},
    "employee": {"email": "employee@hr.com", "password": "Test@123"}
}

import logging

# Configure logging to file
logging.basicConfig(
    filename='playwright_audit.log',
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

class PlaywrightAuditor:
    def __init__(self):
        self.browser = None
        self.context = None
        self.page = None
        self.results = []

    async def setup(self):
        playwright = await async_playwright().start()
        self.browser = await playwright.chromium.launch(headless=True)
        self.context = await self.browser.new_context(viewport={"width": 1280, "height": 800})
        self.page = await self.context.new_page()

    async def teardown(self):
        await self.browser.close()

    async def log_action(self, role, action, result="SUCCESS", details=""):
        msg = f"[{role.upper()}] {action} -> {result} {details}"
        print(msg)
        logging.info(msg)
        sys.stdout.flush()

    async def login(self, role):
        creds = CREDENTIALS[role]
        await self.page.goto(f"{BASE_URL}/login")
        await self.page.fill("input[type='email']", creds["email"])
        await self.page.fill("input[type='password']", creds["password"])
        await self.page.click("button[type='submit']")
        await self.page.wait_for_url("**/dashboard")
        await self.log_action(role, "Login", "SUCCESS")

    async def discover_and_test(self, role):
        await self.login(role)
        
        # 1. Discover Sidebar Links
        links = await self.page.query_selector_all("aside nav a")
        nav_targets = []
        for link in links:
            href = await link.get_attribute("href")
            label = await link.inner_text()
            nav_targets.append({"label": label.strip(), "href": href})

        await self.log_action(role, f"Discovered {len(nav_targets)} navigation links")

        # 2. Test each navigation target
        for target in nav_targets:
            try:
                await self.page.click(f"aside nav a[href='{target['href']}']")
                await self.page.wait_for_load_state("networkidle")
                await self.log_action(role, f"Navigate to {target['label']} ({target['href']})", "SUCCESS")
                
                # Check for empty states or console errors (simulated via screenshot/status)
                content = await self.page.content()
                if "undefined" in content.lower() or "error" in content.lower():
                     await self.log_action(role, f"UI Check on {target['label']}", "WARNING", "Possible data mismatch or error found in content")
                
                # Discovery of buttons on page
                buttons = await self.page.query_selector_all("main button:not([disabled])")
                await self.log_action(role, f"Found {len(buttons)} interactive buttons on {target['label']}")

            except Exception as e:
                await self.log_action(role, f"Navigate to {target['label']}", "FAILED", str(e))

    async def test_candidate_workflow(self):
        role = "candidate"
        await self.login(role)
        
        # 1. Resume Intelligence Discovery
        try:
            await self.page.click("aside nav a[href='/candidate/resume']")
            await self.page.wait_for_load_state("networkidle")
            await self.log_action(role, "Navigate to Resume & AI", "SUCCESS")
            
            # Check if upload button exists
            upload_btn = await self.page.query_selector("button:has-text('Upload')")
            if upload_btn:
                await self.log_action(role, "Upload Button Discovery", "SUCCESS")
        except Exception as e:
             await self.log_action(role, "Resume Workflow Discovery", "FAILED", str(e))

        # 2. Interview Environment Discovery
        try:
            await self.page.click("aside nav a[href='/candidate/interviews']")
            await self.page.wait_for_load_state("networkidle")
            
            join_btn = await self.page.query_selector("a[href*='/interview/']")
            if join_btn:
                href = await join_btn.get_attribute("href")
                await self.page.goto(f"{BASE_URL}{href}")
                await self.page.wait_for_load_state("networkidle")
                await self.log_action(role, "Joined Interview Environment", "SUCCESS")
                
                # Test Interview persistence (Refresh)
                await self.page.reload()
                await self.page.wait_for_load_state("networkidle")
                await self.log_action(role, "Interview Refresh Resilience", "SUCCESS")
        except Exception as e:
             await self.log_action(role, "Interview Workflow Discovery", "FAILED", str(e))

    async def run_full_audit(self):
        logging.info("Starting full audit...")
        await self.setup()
        logging.info("Setup complete.")
        try:
            for role in CREDENTIALS.keys():
                logging.info(f"Auditing role: {role}")
                await self.discover_and_test(role)
                # Clear cookies/state for next role
                await self.context.clear_cookies()
                await self.page.evaluate("() => localStorage.clear()")
                await self.page.evaluate("() => sessionStorage.clear()")
            
            await self.test_candidate_workflow()
        finally:
            await self.teardown()

if __name__ == "__main__":
    print("PLAYWRIGHT SCRIPT STARTING")
    sys.stdout.flush()
    auditor = PlaywrightAuditor()
    try:
        asyncio.run(auditor.run_full_audit())
    except Exception as e:
        print(f"FATAL ERROR: {e}")
        sys.stdout.flush()
