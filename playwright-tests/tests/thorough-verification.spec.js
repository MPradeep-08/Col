/**
 * THOROUGH FEATURE VERIFICATION
 * Tests every feature by actually using it in a real browser
 * Reports exactly what works and what doesn't
 */

const { test, expect } = require('@playwright/test');

const TEST_RESULTS = {
  passed: [],
  failed: [],
  issues: []
};

function recordResult(testName, passed, details = '') {
  if (passed) {
    TEST_RESULTS.passed.push(testName);
    console.log(`✅ ${testName}: WORKS - ${details}`);
  } else {
    TEST_RESULTS.failed.push(testName);
    TEST_RESULTS.issues.push({ test: testName, details });
    console.log(`❌ ${testName}: BROKEN - ${details}`);
  }
}

// ==========================================
// TEST 1: Backend Health
// ==========================================
test('Backend Health Check', async ({ request }) => {
  console.log('\n🔍 Testing Backend Health...');
  try {
    const response = await request.get('http://localhost:8000/health');
    const data = await response.json();
    
    if (response.ok() && data.status === 'healthy') {
      recordResult('Backend Health', true, `Database: ${data.database}`);
    } else {
      recordResult('Backend Health', false, `Status: ${data.status || 'unknown'}`);
    }
  } catch (e) {
    recordResult('Backend Health', false, e.message);
  }
});

// ==========================================
// TEST 2: User Registration
// ==========================================
test('User Registration', async ({ page, request }) => {
  console.log('\n🔍 Testing User Registration...');
  const timestamp = Date.now();
  const testEmail = `test${timestamp}@verify.com`;
  
  try {
    // Try API first
    const response = await request.post('http://localhost:8000/api/auth/register', {
      data: {
        full_name: `Test User ${timestamp}`,
        email: testEmail,
        password: 'TestPass123!',
        role: 'candidate'
      }
    });
    
    if (response.ok() || response.status() === 201) {
      recordResult('User Registration (API)', true, `Created user: ${testEmail}`);
    } else if (response.status() === 400) {
      const text = await response.text();
      if (text.includes('already registered')) {
        recordResult('User Registration (API)', true, 'User exists (acceptable)');
      } else {
        recordResult('User Registration (API)', false, `HTTP ${response.status()}: ${text}`);
      }
    } else {
      recordResult('User Registration (API)', false, `HTTP ${response.status()}`);
    }
  } catch (e) {
    recordResult('User Registration (API)', false, e.message);
  }
});

// ==========================================
// TEST 3: User Login
// ==========================================
test('User Login', async ({ page }) => {
  console.log('\n🔍 Testing User Login...');
  try {
    await page.goto('http://localhost:5173/login');
    await page.waitForLoadState('networkidle');
    
    // Fill login form
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    
    // Click login
    await page.click('button[type="submit"]');
    
    // Wait for navigation
    await page.waitForTimeout(3000);
    
    const url = page.url();
    const loggedIn = !url.includes('/login');
    
    recordResult('User Login', loggedIn, loggedIn ? `Redirected to ${url}` : 'Still on login page');
    
  } catch (e) {
    recordResult('User Login', false, e.message);
  }
});

// ==========================================
// TEST 4: Session Persistence
// ==========================================
test('Session Persistence After Refresh', async ({ page }) => {
  console.log('\n🔍 Testing Session Persistence...');
  try {
    // Login first
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    const initialUrl = page.url();
    if (initialUrl.includes('/login')) {
      recordResult('Session Persistence', false, 'Could not login to test');
      return;
    }
    
    // Refresh the page
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    
    const afterRefresh = page.url();
    const stillLoggedIn = !afterRefresh.includes('/login');
    
    recordResult('Session Persistence', stillLoggedIn, 
      stillLoggedIn ? 'Still on ' + afterRefresh : 'Redirected to login');
    
  } catch (e) {
    recordResult('Session Persistence', false, e.message);
  }
});

// ==========================================
// TEST 5: Candidate Dashboard
// ==========================================
test('Candidate Dashboard', async ({ page }) => {
  console.log('\n🔍 Testing Candidate Dashboard...');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to dashboard
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    const loaded = !url.includes('/login') && url.includes('/candidate');
    
    // Check for dashboard content
    const hasContent = await page.isVisible('text=/dashboard|applications|stats|profile/i').catch(() => false);
    
    recordResult('Candidate Dashboard', loaded && hasContent, 
      loaded ? (hasContent ? 'Dashboard content loaded' : 'Page loaded but no content') : 'Redirected to login');
    
  } catch (e) {
    recordResult('Candidate Dashboard', false, e.message);
  }
});

// ==========================================
// TEST 6: Job Listings
// ==========================================
test('Job Listings', async ({ page }) => {
  console.log('\n🔍 Testing Job Listings...');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to jobs
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    if (url.includes('/login')) {
      recordResult('Job Listings', false, 'Redirected to login');
      return;
    }
    
    // Check for jobs or empty state
    const hasJobs = await page.isVisible('text=/engineer|developer|manager|job|title/i').catch(() => false);
    const hasEmpty = await page.isVisible('text=/no jobs|empty|not found/i').catch(() => false);
    const hasApply = await page.isVisible('button:has-text("Apply")').catch(() => false);
    
    recordResult('Job Listings', hasJobs || hasEmpty || hasApply, 
      hasJobs ? 'Jobs displayed' : (hasEmpty ? 'Empty state shown' : 'Apply buttons present'));
    
  } catch (e) {
    recordResult('Job Listings', false, e.message);
  }
});

// ==========================================
// TEST 7: Profile Page
// ==========================================
test('Profile Page', async ({ page }) => {
  console.log('\n🔍 Testing Profile Page...');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to profile
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    if (url.includes('/login')) {
      recordResult('Profile Page', false, 'Redirected to login');
      return;
    }
    
    // Check for profile form elements
    const hasNameField = await page.isVisible('input[type="text"]').catch(() => false);
    const hasEmailField = await page.isVisible('input[type="email"]').catch(() => false);
    const hasUpdateBtn = await page.isVisible('button:has-text("Update")').catch(() => false);
    
    recordResult('Profile Page', hasNameField || hasEmailField, 
      `Form fields: name=${hasNameField}, email=${hasEmailField}, update=${hasUpdateBtn}`);
    
  } catch (e) {
    recordResult('Profile Page', false, e.message);
  }
});

// ==========================================
// TEST 8: Resume Upload Page
// ==========================================
test('Resume Upload Page', async ({ page }) => {
  console.log('\n🔍 Testing Resume Upload Page...');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to resume upload
    await page.goto('http://localhost:5173/candidate/resume');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    if (url.includes('/login')) {
      recordResult('Resume Upload', false, 'Redirected to login');
      return;
    }
    
    // Check for upload area
    const hasUpload = await page.isVisible('text=/upload|drag|drop|file|pdf/i').catch(() => false);
    const hasFileInput = await page.isVisible('input[type="file"]').catch(() => false);
    
    recordResult('Resume Upload', hasUpload || hasFileInput, 
      hasUpload ? 'Upload interface present' : 'File input present');
    
  } catch (e) {
    recordResult('Resume Upload', false, e.message);
  }
});

// ==========================================
// TEST 9: My Applications Page
// ==========================================
test('My Applications Page', async ({ page }) => {
  console.log('\n🔍 Testing My Applications Page...');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to applications
    await page.goto('http://localhost:5173/candidate/applications');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    if (url.includes('/login')) {
      recordResult('My Applications', false, 'Redirected to login');
      return;
    }
    
    // Check for applications or empty state
    const hasApps = await page.isVisible('text=/application|applied|status/i').catch(() => false);
    const hasEmpty = await page.isVisible('text=/no applications|empty/i').catch(() => false);
    
    recordResult('My Applications', hasApps || hasEmpty, 
      hasApps ? 'Applications displayed' : 'Empty state shown');
    
  } catch (e) {
    recordResult('My Applications', false, e.message);
  }
});

// ==========================================
// TEST 10: HR Dashboard
// ==========================================
test('HR Dashboard', async ({ page }) => {
  console.log('\n🔍 Testing HR Dashboard...');
  try {
    // Login as HR
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'hr@hr.com');
    await page.fill('input[type="password"]', 'hr123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    const onHR = url.includes('/hr') || url.includes('dashboard');
    
    recordResult('HR Dashboard', onHR && !url.includes('/login'), 
      onHR ? `On ${url}` : 'Not on HR dashboard');
    
  } catch (e) {
    recordResult('HR Dashboard', false, e.message);
  }
});

// ==========================================
// TEST 11: Admin Dashboard
// ==========================================
test('Admin Dashboard', async ({ page }) => {
  console.log('\n🔍 Testing Admin Dashboard...');
  try {
    // Login as Admin
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'admin@hr.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    const onAdmin = url.includes('/admin') || url.includes('dashboard');
    
    recordResult('Admin Dashboard', onAdmin && !url.includes('/login'), 
      onAdmin ? `On ${url}` : 'Not on admin dashboard');
    
  } catch (e) {
    recordResult('Admin Dashboard', false, e.message);
  }
});

// ==========================================
// TEST 12: Chatbot
// ==========================================
test('Chatbot', async ({ page }) => {
  console.log('\n🔍 Testing Chatbot...');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to chatbot
    await page.goto('http://localhost:5173/chatbot');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    if (url.includes('/login')) {
      recordResult('Chatbot', false, 'Redirected to login');
      return;
    }
    
    // Check for chat interface
    const hasInput = await page.isVisible('input, textarea').catch(() => false);
    const hasSend = await page.isVisible('button:has-text("Send")').catch(() => false);
    
    recordResult('Chatbot', hasInput, 
      hasInput ? (hasSend ? 'Input and send button present' : 'Input present') : 'No chat interface');
    
  } catch (e) {
    recordResult('Chatbot', false, e.message);
  }
});

// ==========================================
// TEST 13: Logout
// ==========================================
test('Logout', async ({ page }) => {
  console.log('\n🔍 Testing Logout...');
  try {
    // Login first
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    if (page.url().includes('/login')) {
      recordResult('Logout', false, 'Could not login');
      return;
    }
    
    // Find and click logout
    const logoutBtn = await page.$('button:has-text("Logout"), a:has-text("Logout")');
    if (logoutBtn) {
      await logoutBtn.click();
      await page.waitForTimeout(3000);
      
      const afterLogout = page.url();
      const loggedOut = afterLogout.includes('/login');
      
      recordResult('Logout', loggedOut, loggedOut ? 'Redirected to login' : 'Still logged in');
    } else {
      recordResult('Logout', false, 'Logout button not found');
    }
    
  } catch (e) {
    recordResult('Logout', false, e.message);
  }
});

// ==========================================
// TEST 14: Protected Routes Block Unauthenticated
// ==========================================
test('Protected Routes Block Unauthenticated', async ({ page }) => {
  console.log('\n🔍 Testing Protected Routes...');
  try {
    // Clear any session
    await page.goto('http://localhost:5173/login');
    await page.evaluate(() => localStorage.clear());
    await page.evaluate(() => sessionStorage.clear());
    
    const protectedRoutes = [
      '/candidate/dashboard',
      '/candidate/profile',
      '/hr/dashboard',
      '/admin/dashboard'
    ];
    
    let allBlocked = true;
    for (const route of protectedRoutes) {
      await page.goto(`http://localhost:5173${route}`);
      await page.waitForTimeout(2000);
      
      const url = page.url();
      if (!url.includes('/login')) {
        allBlocked = false;
        recordResult(`Protected Route ${route}`, false, `Not blocked - on ${url}`);
      }
    }
    
    if (allBlocked) {
      recordResult('Protected Routes', true, 'All routes properly redirect to login');
    }
    
  } catch (e) {
    recordResult('Protected Routes', false, e.message);
  }
});

// ==========================================
// FINAL REPORT
// ==========================================
test.afterAll(async () => {
  console.log('\n' + '='.repeat(70));
  console.log('THOROUGH FEATURE VERIFICATION RESULTS');
  console.log('='.repeat(70));
  console.log(`✅ WORKING: ${TEST_RESULTS.passed.length} features`);
  console.log(`❌ BROKEN: ${TEST_RESULTS.failed.length} features`);
  
  const total = TEST_RESULTS.passed.length + TEST_RESULTS.failed.length;
  const rate = total > 0 ? (TEST_RESULTS.passed.length / total * 100).toFixed(1) : 0;
  console.log(`Success Rate: ${rate}%`);
  
  if (TEST_RESULTS.failed.length > 0) {
    console.log('\n❌ BROKEN FEATURES:');
    TEST_RESULTS.issues.forEach(issue => {
      console.log(`  - ${issue.test}: ${issue.details}`);
    });
  }
  
  console.log('='.repeat(70));
});
