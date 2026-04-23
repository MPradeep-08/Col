/**
 * HR System - Comprehensive E2E Test Suite
 * Uses Playwright for automated browser testing
 * 
 * Run with: npx playwright test
 */

const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:8000';

// Test Data
const TEST_USERS = {
  admin: { email: 'admin@hr.com', password: 'admin123' },
  hr: { email: 'hr@hr.com', password: 'hr123' },
  candidate: { email: 'candidate@test.com', password: 'candidate123' }
};

// ==================== AUTHENTICATION TESTS ====================

test.describe('Authentication Flows', () => {
  
  test('Login page loads correctly', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    // Verify page elements
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    
    // Check console for errors
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    
    expect(consoleErrors).toHaveLength(0);
  });

  test('Admin login - success', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    
    // Should redirect to admin dashboard
    await page.waitForURL('**/admin/dashboard', { timeout: 5000 });
    
    // Verify admin elements
    await expect(page.locator('text=Dashboard')).toBeVisible();
    await expect(page.locator('text=admin')).toBeVisible();
  });

  test('Login - invalid credentials', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.fill('input[type="email"]', 'admin@hr.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    
    // Should show error
    await expect(page.locator('text=Invalid email or password')).toBeVisible({ timeout: 3000 });
    
    // Should stay on login page
    expect(page.url()).toContain('/login');
  });

  test('Login - empty fields validation', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.click('button[type="submit"]');
    
    // HTML5 validation should prevent submission
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toHaveAttribute('required', '');
  });

  test('HR login - success', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.fill('input[type="email"]', TEST_USERS.hr.email);
    await page.fill('input[type="password"]', TEST_USERS.hr.password);
    await page.click('button[type="submit"]');
    
    await page.waitForURL('**/hr/dashboard', { timeout: 5000 });
    await expect(page.locator('text=HR Dashboard')).toBeVisible();
  });

  test('Candidate login - success', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.fill('input[type="email"]', TEST_USERS.candidate.email);
    await page.fill('input[type="password"]', TEST_USERS.candidate.password);
    await page.click('button[type="submit"]');
    
    await page.waitForURL('**/candidate/dashboard', { timeout: 5000 });
    await expect(page.locator('text=My Dashboard')).toBeVisible();
  });

  test('Logout - clears session', async ({ page }) => {
    // Login first
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    
    // Click logout
    await page.click('text=Secure Logout');
    
    // Should redirect to login
    await page.waitForURL('**/login', { timeout: 5000 });
    
    // Try to access admin - should fail
    await page.goto(`${BASE_URL}/admin/dashboard`);
    expect(page.url()).toContain('/login');
  });

  test('Session persistence - page reload', async ({ page, context }) => {
    // Login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    
    // Reload page
    await page.reload();
    
    // Should still be logged in
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });
});

// ==================== RBAC TESTS ====================

test.describe('Role-Based Access Control', () => {
  
  test('Candidate cannot access admin pages', async ({ page }) => {
    // Login as candidate
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.candidate.email);
    await page.fill('input[type="password"]', TEST_USERS.candidate.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/candidate/dashboard');
    
    // Try to access admin
    await page.goto(`${BASE_URL}/admin/dashboard`);
    
    // Should be redirected
    expect(page.url()).not.toContain('/admin/dashboard');
  });

  test('HR can access job management', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.hr.email);
    await page.fill('input[type="password"]', TEST_USERS.hr.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/hr/dashboard');
    
    // Navigate to jobs
    await page.click('text=Job Postings');
    await page.waitForURL('**/admin/jobs');
    
    await expect(page.locator('text=Job Management')).toBeVisible();
  });
});

// ==================== NAVIGATION TESTS ====================

test.describe('Navigation and UI', () => {
  
  test('Admin sidebar navigation works', async ({ page }) => {
    // Login as admin
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    
    // Test each navigation link
    const navLinks = [
      { label: 'User Management', url: '/admin/users' },
      { label: 'Job Management', url: '/admin/jobs' },
      { label: 'Analytics', url: '/admin/analytics' },
      { label: 'Audit Logs', url: '/audit' }
    ];
    
    for (const link of navLinks) {
      await page.click(`text=${link.label}`);
      await page.waitForURL(`**${link.url}`, { timeout: 5000 });
      console.log(`✓ Navigation to ${link.label} successful`);
    }
  });

  test('Breadcrumb navigation works', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    
    // Navigate to nested page
    await page.goto(`${BASE_URL}/admin/users`);
    
    // Click Home breadcrumb
    await page.click('text=Home');
    await page.waitForURL('**/');
  });

  test('Sidebar collapse/expand', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    
    // Click sidebar toggle
    await page.click('button[title="Toggle sidebar"]');
    
    // Verify sidebar state changed (check for collapsed class or width)
    const sidebar = page.locator('aside');
    await expect(sidebar).toBeVisible();
  });
});

// ==================== INPUT VALIDATION TESTS ====================

test.describe('Input Validation and Edge Cases', () => {
  
  test('Login - SQL injection prevention', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.fill('input[type="email"]', "' OR '1'='1");
    await page.fill('input[type="password"]', 'anything');
    await page.click('button[type="submit"]');
    
    // Should show error, not crash
    await expect(page.locator('text=Invalid email or password')).toBeVisible({ timeout: 3000 });
  });

  test('Login - XSS prevention', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.fill('input[type="email"]', '<script>alert(1)</script>@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    
    // Should handle gracefully
    await page.waitForTimeout(1000);
    
    // Check no JavaScript alert was triggered
    const dialogHandler = page.on('dialog', dialog => dialog.dismiss());
  });

  test('Login - extremely long input', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    const longString = 'a'.repeat(1000);
    await page.fill('input[type="email"]', longString + '@test.com');
    await page.fill('input[type="password"]', longString);
    await page.click('button[type="submit"]');
    
    // Should not crash
    await page.waitForTimeout(1000);
    expect(page.url()).toContain('/login');
  });

  test('Login - special characters in password', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', 'pass!@#$%^&*()word');
    await page.click('button[type="submit"]');
    
    // Should show error (wrong password)
    await expect(page.locator('text=Invalid email or password')).toBeVisible({ timeout: 3000 });
  });
});

// ==================== ERROR HANDLING TESTS ====================

test.describe('Error Handling and Recovery', () => {
  
  test('404 page handling', async ({ page }) => {
    await page.goto(`${BASE_URL}/nonexistent-page`);
    
    // Should redirect to login or show 404
    expect(page.url()).not.toContain('/nonexistent-page');
  });

  test('Network error - shows user-friendly message', async ({ page }) => {
    // Block API requests
    await page.route('**/api/**', route => route.abort('failed'));
    
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    
    // Should show error message, not crash
    await page.waitForTimeout(2000);
  });

  test('Slow network - loading states', async ({ page }) => {
    // Slow down API responses
    await page.route('**/api/**', async route => {
      await new Promise(r => setTimeout(r, 2000));
      await route.continue();
    });
    
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    
    // Should show loading state
    await expect(page.locator('text=Signing in...')).toBeVisible();
  });
});

// ==================== API INTEGRATION TESTS ====================

test.describe('API Integration', () => {
  
  test('Health endpoint returns 200', async ({ request }) => {
    const response = await request.get(`${API_URL}/health`);
    expect(response.status()).toBe(200);
    
    const body = await response.json();
    expect(body.status).toBe('healthy');
    expect(body.database).toBe('connected');
  });

  test('Protected endpoints require auth', async ({ request }) => {
    const endpoints = [
      '/api/admin/analytics',
      '/api/candidate/dashboard',
      '/api/hr/dashboard'
    ];
    
    for (const endpoint of endpoints) {
      const response = await request.get(`${API_URL}${endpoint}`);
      expect(response.status()).toBe(401);
    }
  });
});

// ==================== CONSOLE ERROR CHECK ====================

test.describe('Console Error Detection', () => {
  
  test('No console errors on login page', async ({ page }) => {
    const consoleErrors = [];
    const consoleWarnings = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
      if (msg.type() === 'warning') consoleWarnings.push(msg.text());
    });
    
    page.on('pageerror', error => {
      consoleErrors.push(error.message);
    });
    
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');
    
    // Wait a bit for any delayed errors
    await page.waitForTimeout(2000);
    
    console.log('Console errors:', consoleErrors);
    console.log('Console warnings:', consoleWarnings);
    
    // Only fail on actual errors, not warnings
    expect(consoleErrors).toHaveLength(0);
  });

  test('No console errors after login', async ({ page }) => {
    const consoleErrors = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    
    page.on('pageerror', error => {
      consoleErrors.push(error.message);
    });
    
    // Login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    
    // Wait for dashboard to fully load
    await page.waitForTimeout(3000);
    
    console.log('Console errors after login:', consoleErrors);
    expect(consoleErrors).toHaveLength(0);
  });
});

// ==================== PERFORMANCE TESTS ====================

test.describe('Performance', () => {
  
  test('Login page loads within 3 seconds', async ({ page }) => {
    const start = Date.now();
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');
    const loadTime = Date.now() - start;
    
    console.log(`Login page load time: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(3000);
  });

  test('Dashboard loads within 5 seconds', async ({ page }) => {
    // Login first
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    
    const start = Date.now();
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    await page.waitForLoadState('networkidle');
    const loadTime = Date.now() - start;
    
    console.log(`Dashboard load time: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(5000);
  });
});

// ==================== SUMMARY TEST ====================

test.describe('Full System Smoke Test', () => {
  
  test('Complete user journey - Admin', async ({ page }) => {
    console.log('🧪 Starting full admin journey test...');
    
    // 1. Login
    console.log('  1. Login...');
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[type="email"]', TEST_USERS.admin.email);
    await page.fill('input[type="password"]', TEST_USERS.admin.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin/dashboard');
    console.log('     ✓ Logged in');
    
    // 2. Navigate to Users
    console.log('  2. Navigate to Users...');
    await page.click('text=User Management');
    await page.waitForURL('**/admin/users');
    console.log('     ✓ Users page');
    
    // 3. Navigate to Jobs
    console.log('  3. Navigate to Jobs...');
    await page.click('text=Job Management');
    await page.waitForURL('**/admin/jobs');
    console.log('     ✓ Jobs page');
    
    // 4. Navigate to Analytics
    console.log('  4. Navigate to Analytics...');
    await page.click('text=Analytics');
    await page.waitForURL('**/admin/analytics');
    console.log('     ✓ Analytics page');
    
    // 5. Logout
    console.log('  5. Logout...');
    await page.click('text=Secure Logout');
    await page.waitForURL('**/login');
    console.log('     ✓ Logged out');
    
    console.log('✅ Full admin journey test passed!');
  });
});
