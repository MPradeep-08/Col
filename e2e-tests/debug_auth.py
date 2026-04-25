#!/usr/bin/env python3
"""
Debug Authentication Issues
"""

import asyncio
import json
import logging
import sys
from playwright.async_api import async_playwright

logging.basicConfig(level=logging.INFO, format='%(asctime)s | %(levelname)-8s | %(message)s', handlers=[logging.StreamHandler(sys.stdout)])
logger = logging.getLogger(__name__)

async def debug_login():
    """Debug the login flow step by step"""
    
    playwright = await async_playwright().start()
    browser = await playwright.chromium.launch(headless=False)
    context = await browser.new_context()
    page = await context.new_page()
    
    network_log = []
    console_log = []
    
    page.on('response', lambda r: network_log.append({'url': r.url, 'status': r.status}))
    page.on('console', lambda c: console_log.append({'type': c.type, 'text': c.text}))
    
    try:
        logger.info("=" * 70)
        logger.info("DEBUGGING LOGIN FLOW")
        logger.info("=" * 70)
        
        # Step 1: Load login page
        logger.info("\n[STEP 1] Loading login page...")
        await page.goto("http://localhost:5173/login", wait_until='networkidle')
        logger.info(f"  Current URL: {page.url}")
        
        # Step 2: Find form elements
        logger.info("\n[STEP 2] Finding form elements...")
        email_input = await page.query_selector('input[type="email"]')
        password_input = await page.query_selector('input[type="password"]')
        submit_button = await page.query_selector('button[type="submit"]')
        
        logger.info(f"  Email input: {'Found' if email_input else 'NOT FOUND'}")
        logger.info(f"  Password input: {'Found' if password_input else 'NOT FOUND'}")
        logger.info(f"  Submit button: {'Found' if submit_button else 'NOT FOUND'}")
        
        if not all([email_input, password_input, submit_button]):
            logger.error("  ❌ Form elements missing!")
            return
            
        # Step 3: Fill credentials
        logger.info("\n[STEP 3] Filling credentials (admin@hr.com)...")
        await email_input.fill("admin@hr.com")
        await password_input.fill("admin123")
        logger.info("  ✓ Credentials filled")
        
        # Step 4: Check network before click
        network_log.clear()
        console_log.clear()
        
        # Step 5: Click submit
        logger.info("\n[STEP 5] Clicking submit button...")
        await submit_button.click()
        logger.info("  ✓ Clicked")
        
        # Step 6: Wait for response
        logger.info("\n[STEP 6] Waiting for response...")
        await page.wait_for_timeout(4000)
        
        logger.info(f"  Current URL: {page.url}")
        
        # Step 7: Analyze network calls
        logger.info("\n[STEP 7] Network calls made:")
        auth_calls = [n for n in network_log if '/api/' in n['url']]
        if auth_calls:
            for call in auth_calls:
                logger.info(f"  - {call['method'] if 'method' in call else 'GET'} {call['url']} -> {call['status']}")
        else:
            logger.warning("  ⚠️ No API calls detected!")
            
        # Step 8: Check console errors
        errors = [c for c in console_log if c['type'] == 'error']
        logger.info(f"\n[STEP 8] Console errors: {len(errors)}")
        for err in errors[:5]:
            logger.error(f"  - {err['text'][:100]}")
            
        # Step 9: Check page state
        logger.info("\n[STEP 9] Page state:")
        body_text = await page.inner_text('body')
        if 'error' in body_text.lower()[:500]:
            logger.error("  ❌ Error message found on page")
        else:
            logger.info("  ✓ No error messages visible")
            
        if '/login' in page.url:
            logger.error("  ❌ Still on login page - AUTH FAILED")
        else:
            logger.info(f"  ✓ Navigated to {page.url}")
            
    except Exception as e:
        logger.error(f"Debug error: {e}")
        logger.error(traceback.format_exc())
    finally:
        await browser.close()
        await playwright.stop()
        logger.info("\n✅ Debug complete")

import traceback
asyncio.run(debug_login())
