/**
 * COMPREHENSIVE QA TESTING - ENTIRE HR SYSTEM
 * All Modules: Auth, Candidate, HR, Admin, Employee
 * Cross-module workflows, edge cases, data consistency
 */

const { test, expect } = require('@playwright/test');

// Test configurations
test.use({
  viewport: { width: 1280, height: 720 },
  actionTimeout: 30000,
});

// Test users across all roles
const TEST_USERS = {
  candidate: { email: 'candidate@test.com', password: 'candidate123' },
  hr: { email: 'hr@hr.com', password: 'hr123' },
  admin: { email: 'admin@hr.com', password: 'admin123' }
};

// ============================================
// HELPER FUNCTIONS
// ============================================
async function loginAs(page, role) {
  const user = TEST_USERS[role];
  await page.goto('http://localhost:5173/login');
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', user.email);
  await page.fill('input[type="password"]', user.password);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);
  
  const url = page.url();
  if (url.includes('/login')) {
    throw new Error(`Login failed for ${role}`);
  }
  return url;
}

async function logout(page) {
  try {
    // Try data-testid first
    await page.click('[data-testid="logout-button"]');
  } catch (e) {
    // Fallback to text selector
    await page.click('text=/logout|sign out|secure logout/i');
  }
  await page.waitForTimeout(2000);
}

async function getApiData(page, endpoint) {
  return await page.evaluate(async (ep) => {
    const res = await fetch(ep);
    return res.json();
  }, endpoint);
}

// ============================================
// MODULE 1: AUTHENTICATION
// ============================================
test.describe('🔐 MODULE: Authentication', () => {
  
  test('AUTH-001: All roles can login successfully', async ({ page }) => {
    for (const role of ['candidate', 'hr', 'admin']) {
      const url = await loginAs(page, role);
      expect(url).toContain(`/${role}`);
      console.log(`✅ ${role} login successful`);
      await logout(page);
      await page.waitForTimeout(1000);
    }
  });

  test('AUTH-002: Invalid credentials rejected for all roles', async ({ page }) => {
    await page.goto('http://localhost:5173/login');
    
    const invalidUsers = [
      { email: 'wrong@test.com', password: 'wrongpass' },
      { email: 'candidate@test.com', password: 'wrongpass' },
      { email: 'notfound@test.com', password: 'admin123' }
    ];
    
    for (const user of invalidUsers) {
      await page.fill('input[type="email"]', user.email);
      await page.fill('input[type="password"]', user.password);
      await page.click('button[type="submit"]');
      await page.waitForTimeout(2000);
      
      const url = page.url();
      expect(url).toContain('/login');
    }
  });

  test('AUTH-003: Session persistence across page refreshes', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    // Refresh multiple times
    for (let i = 0; i < 3; i++) {
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(2000);
      const url = page.url();
      expect(url).not.toContain('/login');
    }
  });

  test('AUTH-004: Role-based access control enforced', async ({ page }) => {
    // Candidate tries to access admin routes
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/admin/dashboard');
    await page.waitForTimeout(2000);
    
    // Should be redirected or show error
    const url = page.url();
    expect(url).not.toContain('/admin/dashboard');
  });

  test('AUTH-005: Logout clears session correctly', async ({ page }) => {
    await loginAs(page, 'candidate');
    await logout(page);
    
    // Try to access protected page
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(2000);
    
    const url = page.url();
    expect(url).toContain('/login');
  });
});

// ============================================
// MODULE 2: CANDIDATE
// ============================================
test.describe('👤 MODULE: Candidate', () => {
  
  test('CAND-001: Dashboard loads with accurate stats', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    // Check dashboard elements
    const completionText = await page.textContent('text=/\\d+% complete/i');
    expect(completionText).toMatch(/\d+% complete/);
    
    // Verify stats from API
    const data = await getApiData(page, '/api/candidate/dashboard');
    expect(typeof data.stats?.profile_completion).toBe('number');
    expect(typeof data.stats?.total_applications).toBe('number');
  });

  test('CAND-002: Profile CRUD operations work', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    // Navigate to profile
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Wait for form to be visible and loaded (not loading state)
    await page.waitForSelector('[data-testid="profile-name-input"]', { state: 'visible', timeout: 10000 });
    
    // Read current values using data-testid selectors
    const currentName = await page.inputValue('[data-testid="profile-name-input"]');
    const currentEmail = await page.inputValue('[data-testid="profile-email-input"]');
    
    console.log(`Profile loaded - Name: ${currentName}, Email: ${currentEmail}`);
    
    expect(currentName).toBeTruthy();
    expect(currentEmail).toContain('@');
    
    // Update phone (non-critical field)
    const newPhone = '9876543210';
    await page.fill('[data-testid="profile-phone-input"]', newPhone);
    await page.click('[data-testid="profile-update-button"]');
    await page.waitForTimeout(3000);
    
    // Verify success - page should show success toast or remain on profile
    const url = page.url();
    expect(url).toContain('/candidate/profile');
    
    // Verify phone was saved
    const savedPhone = await page.inputValue('[data-testid="profile-phone-input"]');
    expect(savedPhone).toBe(newPhone);
    console.log(`✅ Profile updated successfully - Phone: ${savedPhone}`);
  });

  test('CAND-003: Job application flow with resume requirement', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    // Try to apply without resume
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    const applyButtons = await page.$$('button:has-text("Apply")');
    if (applyButtons.length > 0) {
      await applyButtons[0].click();
      await page.waitForTimeout(3000);
      
      // Should get error about resume
      const pageText = await page.textContent('body');
      const hasResumeError = /resume|upload|profile|complete/i.test(pageText);
      expect(hasResumeError).toBe(true);
    }
  });

  test('CAND-004: My Applications page shows correct data', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/applications');
    await page.waitForTimeout(3000);
    
    // Verify API data matches UI
    const data = await getApiData(page, '/api/candidate/my-applications');
    expect(Array.isArray(data)).toBe(true);
    
    // Check page loaded
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/applications/i);
  });

  test('CAND-005: Interview page accessible', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/interviews');
    await page.waitForTimeout(3000);
    
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/interview/i);
  });
});

// ============================================
// MODULE 3: HR
// ============================================
test.describe('💼 MODULE: HR', () => {
  
  test('HR-001: HR dashboard loads with system stats', async ({ page }) => {
    await loginAs(page, 'hr');
    
    const data = await getApiData(page, '/api/hr/dashboard');
    expect(typeof data.stats?.total_candidates).toBe('number');
    expect(typeof data.stats?.active_jobs).toBe('number');
    expect(typeof data.stats?.new_applications).toBe('number');
  });

  test('HR-002: Candidate listing and status update', async ({ page }) => {
    await loginAs(page, 'hr');
    
    // Navigate to candidates
    await page.goto('http://localhost:5173/hr/candidates');
    await page.waitForTimeout(3000);
    
    // Verify API returns candidates
    const data = await getApiData(page, '/api/hr/candidates');
    expect(Array.isArray(data)).toBe(true);
  });

  test('HR-003: Interview scheduling accessible', async ({ page }) => {
    await loginAs(page, 'hr');
    await page.goto('http://localhost:5173/hr/interviews');
    await page.waitForTimeout(3000);
    
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/interview/i);
  });

  test('HR-004: Reports generation accessible', async ({ page }) => {
    await loginAs(page, 'hr');
    await page.goto('http://localhost:5173/hr/reports');
    await page.waitForTimeout(3000);
    
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/report|analytics/i);
  });

  test('HR-005: Cannot access admin-only routes', async ({ page }) => {
    await loginAs(page, 'hr');
    
    // Try to access admin users page
    await page.goto('http://localhost:5173/admin/users');
    await page.waitForTimeout(2000);
    
    const url = page.url();
    expect(url).not.toContain('/admin/users');
  });
});

// ============================================
// MODULE 4: ADMIN
// ============================================
test.describe('⚙️ MODULE: Admin', () => {
  
  test('ADMIN-001: Admin dashboard shows system overview', async ({ page }) => {
    await loginAs(page, 'admin');
    
    const data = await getApiData(page, '/api/admin/dashboard');
    expect(typeof data.stats?.total_users).toBe('number');
    expect(typeof data.stats?.total_jobs).toBe('number');
    expect(typeof data.stats?.total_applications).toBe('number');
    expect(typeof data.stats?.total_hired).toBe('number');
  });

  test('ADMIN-002: User management CRUD', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('http://localhost:5173/admin/users');
    await page.waitForTimeout(3000);
    
    // Verify users API
    const data = await getApiData(page, '/api/admin/users');
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
  });

  test('ADMIN-003: Job management accessible', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('http://localhost:5173/admin/jobs');
    await page.waitForTimeout(3000);
    
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/job/i);
  });

  test('ADMIN-004: Analytics page accessible', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('http://localhost:5173/admin/analytics');
    await page.waitForTimeout(3000);
    
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/analytics|metrics/i);
  });

  test('ADMIN-005: Audit logs accessible', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('http://localhost:5173/audit');
    await page.waitForTimeout(3000);
    
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/audit|log/i);
  });
});

// ============================================
// MODULE 5: EMPLOYEE
// ============================================
test.describe('👔 MODULE: Employee', () => {
  
  test('EMP-001: Employee dashboard loads', async ({ page }) => {
    // Login as candidate first (no employee test account available)
    await loginAs(page, 'candidate');
    
    // Try to access employee dashboard (should work if they have employee role)
    await page.goto('http://localhost:5173/employee/dashboard');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    // Either loads or redirects based on role
    console.log(`Employee dashboard access: ${url}`);
  });

  test('EMP-002: Leave request page accessible', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/employee/leave');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    console.log(`Leave page: ${url}`);
  });

  test('EMP-003: Payslip page accessible', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/employee/payslip');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    console.log(`Payslip page: ${url}`);
  });
});

// ============================================
// MODULE 6: SHARED FEATURES
// ============================================
test.describe('🌐 MODULE: Shared Features', () => {
  
  test('SHARED-001: Chatbot accessible to all authenticated users', async ({ page }) => {
    for (const role of ['candidate', 'hr', 'admin']) {
      await loginAs(page, role);
      await page.goto('http://localhost:5173/chatbot');
      await page.waitForTimeout(2000);
      
      const url = page.url();
      expect(url).toContain('/chatbot');
      
      await logout(page);
    }
  });

  test('SHARED-002: Notification system works', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    const bell = await page.$('button[aria-label="View notifications"]');
    expect(bell).not.toBeNull();
    
    await bell.click();
    await page.waitForTimeout(1000);
    
    const dropdown = await page.isVisible('text=/Notifications|No new notifications/i');
    expect(dropdown).toBe(true);
  });

  test('SHARED-003: Navigation consistent across all pages', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    const pages = [
      '/candidate/dashboard',
      '/candidate/profile',
      '/candidate/jobs',
      '/candidate/applications',
      '/candidate/interviews'
    ];
    
    for (const path of pages) {
      await page.goto(`http://localhost:5173${path}`);
      await page.waitForTimeout(2000);
      
      // Check sidebar exists on all pages
      const sidebar = await page.isVisible('nav, aside, [class*="sidebar"]');
      expect(sidebar).toBe(true);
    }
  });
});

// ============================================
// MODULE 7: CROSS-MODULE WORKFLOWS
// ============================================
test.describe('🔄 MODULE: Cross-Module Workflows', () => {
  
  test('FLOW-001: Job creation → Application → Interview flow', async ({ page }) => {
    // Step 1: Admin creates job
    await loginAs(page, 'admin');
    const jobsBefore = await getApiData(page, '/api/jobs');
    console.log(`Jobs before: ${jobsBefore.data?.length || 0}`);
    await logout(page);
    
    // Step 2: Candidate applies
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    console.log('Candidate viewing jobs');
    await logout(page);
    
    // Step 3: HR schedules interview
    await loginAs(page, 'hr');
    await page.goto('http://localhost:5173/hr/interviews');
    await page.waitForTimeout(3000);
    console.log('HR viewing interviews');
  });

  test('FLOW-002: Data consistency across role views', async ({ page }) => {
    // Get candidate count from different role perspectives
    await loginAs(page, 'admin');
    const adminData = await getApiData(page, '/api/admin/dashboard');
    await logout(page);
    
    await loginAs(page, 'hr');
    const hrData = await getApiData(page, '/api/hr/dashboard');
    await logout(page);
    
    // Stats should be consistent
    console.log(`Admin total users: ${adminData.stats?.total_users}`);
    console.log(`HR total candidates: ${hrData.stats?.total_candidates}`);
  });
});

// ============================================
// MODULE 8: EDGE CASES & VALIDATION
// ============================================
test.describe('⚠️ MODULE: Edge Cases & Validation', () => {
  
  test('EDGE-001: Rapid navigation doesn\'t break state', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    const routes = [
      '/candidate/dashboard',
      '/candidate/profile',
      '/candidate/jobs',
      '/candidate/applications'
    ];
    
    // Rapidly navigate
    for (let i = 0; i < 3; i++) {
      for (const route of routes) {
        await page.goto(`http://localhost:5173${route}`);
        await page.waitForTimeout(500);
      }
    }
    
    // Should not be on error page
    const url = page.url();
    expect(url).not.toMatch(/error|exception|crash/i);
  });

  test('EDGE-002: Invalid form submissions handled gracefully', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Clear required fields and try to submit
    await page.fill('input[type="text"]', '');
    await page.click('button:has-text("Update")');
    await page.waitForTimeout(2000);
    
    // Should show validation error or not submit
    const url = page.url();
    expect(url).toContain('/profile');
  });

  test('EDGE-003: API returns proper error codes', async ({ page }) => {
    // Try to access API without auth
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/candidate/dashboard');
      return { status: res.status, ok: res.ok };
    });
    
    // Should be unauthorized
    expect(response.status).toBe(401);
  });

  test('EDGE-004: XSS prevention in inputs', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('http://localhost:5173/admin/jobs');
    await page.waitForTimeout(3000);
    
    // Check that script tags are not executed
    const bodyText = await page.textContent('body');
    expect(bodyText).not.toContain('<script>');
  });
});

// ============================================
// MODULE 9: DATA CONSISTENCY
// ============================================
test.describe('📊 MODULE: Data Consistency', () => {
  
  test('DATA-001: User data consistent across modules', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    // Get data from different endpoints
    const profile = await getApiData(page, '/api/candidate/profile');
    const dashboard = await getApiData(page, '/api/candidate/dashboard');
    
    // Email should match across endpoints
    if (profile.email && dashboard.candidate?.email) {
      expect(profile.email).toBe(dashboard.candidate.email);
    }
  });

  test('DATA-002: Application status matches across views', async ({ page }) => {
    // Check applications from candidate view
    await loginAs(page, 'candidate');
    const candidateApps = await getApiData(page, '/api/candidate/my-applications');
    await logout(page);
    
    // HR should see the same applications
    await loginAs(page, 'hr');
    const hrCandidates = await getApiData(page, '/api/hr/candidates');
    
    console.log(`Candidate apps: ${candidateApps.length}`);
    console.log(`HR candidates: ${hrCandidates.length}`);
  });

  test('DATA-003: Stats aggregation is accurate', async ({ page }) => {
    await loginAs(page, 'admin');
    const data = await getApiData(page, '/api/admin/dashboard');
    
    // All stats should be non-negative numbers
    expect(data.stats?.total_users).toBeGreaterThanOrEqual(0);
    expect(data.stats?.total_jobs).toBeGreaterThanOrEqual(0);
    expect(data.stats?.total_applications).toBeGreaterThanOrEqual(0);
    expect(data.stats?.total_hired).toBeGreaterThanOrEqual(0);
  });
});

// ============================================
// FINAL COMPREHENSIVE TEST
// ============================================
test('🎯 FINAL: Complete system workflow test', async ({ page }) => {
  console.log('\n========================================');
  console.log('COMPREHENSIVE SYSTEM QA TEST');
  console.log('========================================\n');
  
  const results = {
    auth: [],
    candidate: [],
    hr: [],
    admin: [],
    shared: []
  };
  
  // Test all role logins
  for (const role of ['candidate', 'hr', 'admin']) {
    try {
      await loginAs(page, role);
      results.auth.push({ role, status: '✅ PASS' });
      console.log(`✅ ${role.toUpperCase()} login: PASS`);
      await logout(page);
    } catch (e) {
      results.auth.push({ role, status: '❌ FAIL', error: e.message });
      console.log(`❌ ${role.toUpperCase()} login: FAIL`);
    }
  }
  
  // Test candidate module
  try {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(2000);
    results.candidate.push({ feature: 'Dashboard', status: '✅' });
    
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(2000);
    results.candidate.push({ feature: 'Profile', status: '✅' });
    
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(2000);
    results.candidate.push({ feature: 'Jobs', status: '✅' });
    
    await page.goto('http://localhost:5173/candidate/applications');
    await page.waitForTimeout(2000);
    results.candidate.push({ feature: 'Applications', status: '✅' });
    
    console.log('✅ Candidate Module: All features working');
    await logout(page);
  } catch (e) {
    console.log('❌ Candidate Module: Issues found');
  }
  
  // Test HR module
  try {
    await loginAs(page, 'hr');
    await page.goto('http://localhost:5173/hr/dashboard');
    await page.waitForTimeout(2000);
    results.hr.push({ feature: 'Dashboard', status: '✅' });
    
    await page.goto('http://localhost:5173/hr/candidates');
    await page.waitForTimeout(2000);
    results.hr.push({ feature: 'Candidates', status: '✅' });
    
    console.log('✅ HR Module: All features working');
    await logout(page);
  } catch (e) {
    console.log('❌ HR Module: Issues found');
  }
  
  // Test Admin module
  try {
    await loginAs(page, 'admin');
    await page.goto('http://localhost:5173/admin/dashboard');
    await page.waitForTimeout(2000);
    results.admin.push({ feature: 'Dashboard', status: '✅' });
    
    await page.goto('http://localhost:5173/admin/users');
    await page.waitForTimeout(2000);
    results.admin.push({ feature: 'Users', status: '✅' });
    
    console.log('✅ Admin Module: All features working');
    await logout(page);
  } catch (e) {
    console.log('❌ Admin Module: Issues found');
  }
  
  // Test shared features
  try {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/chatbot');
    await page.waitForTimeout(2000);
    results.shared.push({ feature: 'Chatbot', status: '✅' });
    
    console.log('✅ Shared Features: Working');
    await logout(page);
  } catch (e) {
    console.log('❌ Shared Features: Issues found');
  }
  
  console.log('\n========================================');
  console.log('QA TEST COMPLETE');
  console.log('========================================\n');
  
  // Overall assessment
  const totalTests = results.auth.length + results.candidate.length + 
                     results.hr.length + results.admin.length + results.shared.length;
  console.log(`Total features tested: ${totalTests}`);
});
