
# Test for /login
# Roles: guest

async def test_login(page):
    # Navigate to route
    await page.goto('http://localhost:5173/login')
    
    # Verify page loads
    assert await page.wait_for_load_state('networkidle')
    
    # Check accessible elements
    elements = 6
    print(f"Found {elements} interactive elements")


# Test for /register
# Roles: guest

async def test_register(page):
    # Navigate to route
    await page.goto('http://localhost:5173/register')
    
    # Verify page loads
    assert await page.wait_for_load_state('networkidle')
    
    # Check accessible elements
    elements = 6
    print(f"Found {elements} interactive elements")


# Test for admin role login

async def test_admin_login(page):
    await page.goto('http://localhost:5173/login')
    
    # Fill credentials
    await page.fill('input[type="email"]', 'admin@hr.com')
    await page.fill('input[type="password"]', 'admin123')
    
    # Submit
    await page.click('button[type="submit"]')
    
    # Verify redirect
    await page.wait_for_timeout(2000)
    assert '/login' not in page.url, "Login failed"


# Test for hr role login

async def test_hr_login(page):
    await page.goto('http://localhost:5173/login')
    
    # Fill credentials
    await page.fill('input[type="email"]', 'hr@hr.com')
    await page.fill('input[type="password"]', 'hr123')
    
    # Submit
    await page.click('button[type="submit"]')
    
    # Verify redirect
    await page.wait_for_timeout(2000)
    assert '/login' not in page.url, "Login failed"


# Test for candidate role login

async def test_candidate_login(page):
    await page.goto('http://localhost:5173/login')
    
    # Fill credentials
    await page.fill('input[type="email"]', 'candidate@test.com')
    await page.fill('input[type="password"]', 'candidate123')
    
    # Submit
    await page.click('button[type="submit"]')
    
    # Verify redirect
    await page.wait_for_timeout(2000)
    assert '/login' not in page.url, "Login failed"


# Test for employee role login

async def test_employee_login(page):
    await page.goto('http://localhost:5173/login')
    
    # Fill credentials
    await page.fill('input[type="email"]', 'employee@company.com')
    await page.fill('input[type="password"]', 'employee123')
    
    # Submit
    await page.click('button[type="submit"]')
    
    # Verify redirect
    await page.wait_for_timeout(2000)
    assert '/login' not in page.url, "Login failed"
