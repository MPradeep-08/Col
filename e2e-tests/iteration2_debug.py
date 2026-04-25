#!/usr/bin/env python3
"""
ITERATION 2: Deep Authentication Debugging
"""

import asyncio
import json
import logging
import sys
from datetime import datetime

from playwright.async_api import async_playwright

logging.basicConfig(level=logging.INFO, format='%(asctime)s | %(levelname)-8s | %(message)s', handlers=[logging.StreamHandler(sys.stdout)])
logger = logging.getLogger(__name__)

async def deep_debug():
    """Deep debug of authentication flow"""
    
    logger.info("=" * 70)
    logger.info("ITERATION 2: DEEP AUTHENTICATION DEBUG")
    logger.info("=" * 70)
    
    playwright = await async_playwright().start()
    browser = await playwright.chromium.launch(headless=False)
    context = await browser.new_context()
    page = await context.new_page()
    
    network_log = []
    console_log = []
    
    def log_response(response):
        network_log.append({
            'url': response.url,
            'status': response.status,
            'method': response.request.method,
            'timestamp': datetime.now().isoformat()
        })
    
    def log_console(msg):
        console_log.append({'type': msg.type, 'text': msg.text})
        if msg.type == 'error':
            logger.error(f"Console error: {msg.text[:100]}")
    
    page.on('response', log_response)
    page.on('console', log_console)
    
    try:
        # Step 1: Test API health
        logger.info("\n[TEST 1] Checking API health...")
        health_check = await page.evaluate("""
            async () => {
                try {
                    const res = await fetch('http://localhost:8000/health');
                    return { status: res.status, ok: res.ok, text: await res.text() };
                } catch (e) {
                    return { error: e.message };
                }
            }
        """)
        logger.info(f"  Health check: {health_check}")
        
        # Step 2: Test login API directly
        logger.info("\n[TEST 2] Testing /api/auth/login endpoint...")
        login_api = await page.evaluate("""
            async () => {
                try {
                    const res = await fetch('http://localhost:8000/api/auth/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: 'admin@hr.com', password: 'admin123' })
                    });
                    const text = await res.text();
                    return { status: res.status, ok: res.ok, text: text, headers: Object.fromEntries(res.headers) };
                } catch (e) {
                    return { error: e.message, stack: e.stack };
                }
            }
        """)
        logger.info(f"  Login API response: {json.dumps(login_api, indent=2)[:500]}")
        
        # Step 3: Load login page and capture network
        logger.info("\n[TEST 3] Loading login page...")
        network_log.clear()
        await page.goto("http://localhost:5173/login", wait_until='networkidle')
        logger.info(f"  Loaded: {page.url}")
        logger.info(f"  Network calls on load: {len(network_log)}")
        for call in network_log[-5:]:
            logger.info(f"    - {call['method']} {call['url'][:60]} -> {call['status']}")
        
        # Step 4: Fill and submit form
        logger.info("\n[TEST 4] Filling login form...")
        await page.fill('input[type="email"]', "admin@hr.com")
        await page.fill('input[type="password"]', "admin123")
        logger.info("  ✓ Form filled")
        
        # Step 5: Click submit and capture
        logger.info("\n[TEST 5] Submitting form...")
        network_log.clear()
        console_log.clear()
        
        await page.click('button[type="submit"]')
        await page.wait_for_timeout(5000)  # Wait longer for response
        
        logger.info(f"  Current URL after submit: {page.url}")
        logger.info(f"  Network calls during submit: {len(network_log)}")
        
        for call in network_log:
            if '/api/' in call['url']:
                logger.info(f"    - {call['method']} {call['url'][:60]} -> {call['status']}")
        
        # Step 6: Check for errors
        logger.info("\n[TEST 6] Error analysis...")
        errors = [c for c in console_log if c['type'] == 'error']
        logger.info(f"  Console errors: {len(errors)}")
        for err in errors:
            logger.error(f"    - {err['text'][:150]}")
        
        # Step 7: Check page content
        logger.info("\n[TEST 7] Page content analysis...")
        body_html = await page.content()
        if 'error' in body_html.lower()[:1000]:
            logger.error("  ❌ Error indicators found in HTML")
        else:
            logger.info("  ✓ No obvious error messages in HTML")
        
        # Step 8: Check if redirected
        if '/login' in page.url:
            logger.error("  ❌ Still on login page - authentication failed")
            
            # Check form state
            error_elem = await page.query_selector('.error, .alert-danger, [role="alert"]')
            if error_elem:
                error_text = await error_elem.inner_text()
                logger.error(f"  Error message: {error_text}")
        else:
            logger.info(f"  ✅ Redirected to: {page.url}")
        
        # Summary
        logger.info("\n" + "=" * 70)
        logger.info("DEBUG SUMMARY")
        logger.info("=" * 70)
        
        api_calls = [n for n in network_log if '/api/auth/login' in n['url']]
        if api_calls:
            last_call = api_calls[-1]
            if last_call['status'] == 200:
                logger.info("✅ Login API returned 200")
                if '/login' in page.url:
                    logger.error("❌ BUT still on login page - frontend not handling success")
            elif last_call['status'] == 401:
                logger.error("❌ Login API returned 401 - Invalid credentials")
            elif last_call['status'] == 500:
                logger.error("❌ Login API returned 500 - Server error")
            else:
                logger.error(f"❌ Login API returned {last_call['status']}")
        else:
            logger.error("❌ No login API call detected - form submission issue")
        
    except Exception as e:
        logger.error(f"Debug error: {e}")
        import traceback
        logger.error(traceback.format_exc())
    finally:
        await browser.close()
        await playwright.stop()
        logger.info("\n✅ Iteration 2 debug complete")

asyncio.run(deep_debug())
