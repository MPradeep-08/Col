#!/usr/bin/env python3
"""
Debug Employee Login Issue
"""

import asyncio
import sys
from playwright.async_api import async_playwright

async def debug_employee():
    print("=" * 60)
    print("DEBUGGING EMPLOYEE LOGIN")
    print("=" * 60)
    
    pw = await async_playwright().start()
    browser = await pw.chromium.launch(headless=False)
    context = await browser.new_context()
    page = await context.new_page()
    
    # Monitor network and console
    network_log = []
    console_log = []
    
    page.on('response', lambda r: network_log.append({'url': r.url, 'status': r.status}) if '/api/' in r.url else None)
    page.on('console', lambda m: console_log.append({'type': m.type, 'text': m.text}))
    
    try:
        print("\n[STEP 1] Loading login page...")
        await page.goto("http://localhost:5173/login", wait_until='networkidle')
        print(f"  URL: {page.url}")
        
        print("\n[STEP 2] Filling credentials...")
        print("  Email: employee@company.com")
        print("  Password: employee123")
        
        await page.fill('input[type="email"]', "employee@company.com")
        await page.fill('input[type="password"]', "employee123")
        print("  ✓ Filled")
        
        print("\n[STEP 3] Submitting...")
        network_log.clear()
        await page.click('button[type="submit"]')
        await page.wait_for_timeout(4000)
        
        print(f"\n[STEP 4] Result:")
        print(f"  Current URL: {page.url}")
        
        # Check API calls
        auth_calls = [n for n in network_log if '/api/auth' in n['url']]
        print(f"\n  API Calls: {len(auth_calls)}")
        for call in auth_calls:
            print(f"    - {call['url'][:50]} -> {call['status']}")
        
        # Check console
        errors = [c for c in console_log if c['type'] == 'error']
        print(f"\n  Console Errors: {len(errors)}")
        for err in errors:
            print(f"    - {err['text'][:80]}")
        
        # Check page content
        if '/login' in page.url:
            print("\n  ❌ LOGIN FAILED - Still on login page")
            
            # Look for error message
            error_elem = await page.query_selector('.error, .alert, [role="alert"]')
            if error_elem:
                error_text = await error_elem.inner_text()
                print(f"  Error message: {error_text}")
        else:
            print(f"\n  ✅ LOGIN SUCCESS - Redirected to {page.url}")
        
    except Exception as e:
        print(f"\n  ❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        await browser.close()
        await pw.stop()
        print("\n" + "=" * 60)
        print("Debug complete")
        print("=" * 60)

asyncio.run(debug_employee())
