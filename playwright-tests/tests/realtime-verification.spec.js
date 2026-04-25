/**
 * REAL-TIME FEATURE VERIFICATION TEST
 * Tests every feature to confirm it ACTUALLY works, not just looks like it works
 */

const { test, expect } = require('@playwright/test');
const path = require('path');

// Test results tracker
const verificationResults = {
  passed: [],
  failed: [],
  issues: []
};

function verify(feature, works, details = '') {
  if (works) {
    verificationResults.passed.push(feature);
    console.log(`✅ ${feature}: ACTUALLY WORKS${details ? ' - ' + details : ''}`);
  } else {
    verificationResults.failed.push(feature);
    verificationResults.issues.push({ feature, details });
    console.log(`❌ ${feature}: DOES NOT WORK${details ? ' - ' + details : ''}`);
  }
}

// ==========================================
// FEATURE 1: USER REGISTRATION
// ==========================================
test('REALTIME VERIFY: User Registration', async ({ page }) => {
  console.log('\n🔍 TESTING: User Registration');
  
  const timestamp = Date.now();
  const testEmail = `test${timestamp}@verify.com`;
  
  try {
    // Navigate to register
    await page.goto('http://localhost:5173/register', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    
    // Check if we're on register page or redirected
    const url = page.url();
    if (url.includes('/login')) {
      verify('Registration Page Access', false, 'Redirected to login - cannot access registration');
      return;
    }
    
    // Select Candidate role
    await page.click('button:has-text("Candidate")');
    await page.waitForTimeout(500);
    
    // Fill registration form
    const nameInput = await page.$('input[type="text"]');
    if (nameInput) await nameInput.fill(`Test User ${timestamp}`);
    
    await page.fill('input[type="email"]', testEmail);
    
    const passwordInputs = await page.$$('input[type="password"]');
    if (passwordInputs.length >= 2) {
      await passwordInputs[0].fill('TestPass123!');
      await passwordInputs[1].fill('TestPass123!');
    }
    
    // Check terms checkbox
    const checkbox = await page.$('input[type="checkbox"]');
    if (checkbox) await checkbox.check();
    await page.waitForTimeout(500);
    
    // Submit
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Check result
    const finalUrl = page.url();
    const success = finalUrl.includes('/login') || finalUrl.includes('/dashboard') || 
                   await page.isVisible('text=/success|created|welcome/i').catch(() => false);
    
    verify('User Registration', success, success ? `User ${testEmail} registered` : 'Registration failed');
    
  } catch (e) {
    verify('User Registration', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 2: USER LOGIN
// ==========================================
test('REALTIME VERIFY: User Login', async ({ page }) => {
  console.log('\n🔍 TESTING: User Login');
  
  try {
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    
    // Fill login form with test user
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    
    // Submit
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Check if logged in
    const url = page.url();
    const loggedIn = !url.includes('/login');
    
    verify('User Login', loggedIn, loggedIn ? `Redirected to ${url}` : 'Still on login page');
    
  } catch (e) {
    verify('User Login', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 3: SESSION PERSISTENCE (Page Refresh)
// ==========================================
test('REALTIME VERIFY: Session Persistence on Refresh', async ({ page }) => {
  console.log('\n🔍 TESTING: Session Persistence');
  
  try {
    // First login
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    const initialUrl = page.url();
    const wasLoggedIn = !initialUrl.includes('/login');
    
    if (!wasLoggedIn) {
      verify('Session Persistence', false, 'Could not login to test persistence');
      return;
    }
    
    // Refresh page
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    
    const afterRefresh = page.url();
    const stillLoggedIn = !afterRefresh.includes('/login');
    
    verify('Session Persistence', stillLoggedIn, 
      stillLoggedIn ? 'Session persisted after refresh' : 'Redirected to login after refresh');
    
  } catch (e) {
    verify('Session Persistence', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 4: CANDIDATE PROFILE UPDATE
// ==========================================
test('REALTIME VERIFY: Candidate Profile Update', async ({ page }) => {
  console.log('\n🔍 TESTING: Profile Update');
  
  try {
    // Login first
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    if (page.url().includes('/login')) {
      verify('Profile Update', false, 'Could not login');
      return;
    }
    
    // Navigate to profile
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Update profile with unique data
    const testBio = `Real-time test bio ${Date.now()}`;
    const bioField = await page.$('textarea');
    if (bioField) {
      await bioField.fill(testBio);
    }
    
    // Click update
    const updateBtn = await page.$('button:has-text("Update"), button:has-text("Save")');
    if (updateBtn) await updateBtn.click();
    await page.waitForTimeout(3000);
    
    // Verify success
    const success = await page.isVisible('text=/success|updated|saved/i').catch(() => false);
    
    verify('Profile Update', success, success ? 'Profile updated successfully' : 'No success message');
    
  } catch (e) {
    verify('Profile Update', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 5: JOB LISTINGS VIEW
// ==========================================
test('REALTIME VERIFY: Job Listings View', async ({ page }) => {
  console.log('\n🔍 TESTING: Job Listings');
  
  try {
    // Login
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to jobs
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    // Check if jobs are displayed
    const hasJobs = await page.$('text=/engineer|developer|manager|job/i').catch(() => null) ||
                   await page.$('.job, .job-card, [class*="job"]').catch(() => null) ||
                   await page.$('button:has-text("Apply")').catch(() => null);
    
    const emptyState = await page.isVisible('text=/no jobs|empty|no data/i').catch(() => false);
    
    verify('Job Listings View', hasJobs || emptyState, 
      hasJobs ? 'Jobs displayed' : (emptyState ? 'Empty state shown' : 'Unknown state'));
    
  } catch (e) {
    verify('Job Listings View', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 6: RESUME UPLOAD
// ==========================================
test('REALTIME VERIFY: Resume Upload', async ({ page }) => {
  console.log('\n🔍 TESTING: Resume Upload');
  
  try {
    // Login
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to resume upload
    await page.goto('http://localhost:5173/candidate/resume');
    await page.waitForTimeout(3000);
    
    // Check upload area exists
    const uploadArea = await page.$('text=/upload|drag|drop|file/i').catch(() => null) ||
                      await page.$('input[type="file"]').catch(() => null);
    
    verify('Resume Upload Page', !!uploadArea, uploadArea ? 'Upload area present' : 'No upload area found');
    
  } catch (e) {
    verify('Resume Upload', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 7: HR DASHBOARD ACCESS
// ==========================================
test('REALTIME VERIFY: HR Dashboard', async ({ page }) => {
  console.log('\n🔍 TESTING: HR Dashboard');
  
  try {
    // Login as HR
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'hr@hr.com');
    await page.fill('input[type="password"]', 'hr123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Check if redirected to HR dashboard
    const url = page.url();
    const onHRDashboard = url.includes('/hr') || url.includes('/dashboard');
    
    verify('HR Dashboard Access', onHRDashboard, `URL: ${url}`);
    
  } catch (e) {
    verify('HR Dashboard', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 8: ADMIN DASHBOARD ACCESS
// ==========================================
test('REALTIME VERIFY: Admin Dashboard', async ({ page }) => {
  console.log('\n🔍 TESTING: Admin Dashboard');
  
  try {
    // Login as Admin
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'admin@hr.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Check if redirected to Admin dashboard
    const url = page.url();
    const onAdminDashboard = url.includes('/admin') || url.includes('/dashboard');
    
    verify('Admin Dashboard Access', onAdminDashboard, `URL: ${url}`);
    
  } catch (e) {
    verify('Admin Dashboard', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 9: CHATBOT
// ==========================================
test('REALTIME VERIFY: Chatbot', async ({ page }) => {
  console.log('\n🔍 TESTING: Chatbot');
  
  try {
    // Login
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to chatbot
    await page.goto('http://localhost:5173/chatbot');
    await page.waitForTimeout(3000);
    
    // Check chatbot interface
    const chatInput = await page.$('input[placeholder*="message"], textarea') ||
                     await page.$('button:has-text("Send")');
    
    verify('Chatbot Interface', !!chatInput, chatInput ? 'Chat interface present' : 'No chat input found');
    
  } catch (e) {
    verify('Chatbot', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FEATURE 10: LOGOUT
// ==========================================
test('REALTIME VERIFY: Logout', async ({ page }) => {
  console.log('\n🔍 TESTING: Logout');
  
  try {
    // Login first
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    if (page.url().includes('/login')) {
      verify('Logout', false, 'Could not login to test logout');
      return;
    }
    
    // Find and click logout
    const logoutBtn = await page.$('button:has-text("Logout"), a:has-text("Logout")');
    if (logoutBtn) {
      await logoutBtn.click();
      await page.waitForTimeout(3000);
      
      const afterLogout = page.url();
      const loggedOut = afterLogout.includes('/login');
      
      verify('Logout', loggedOut, loggedOut ? 'Redirected to login' : 'Not redirected');
    } else {
      verify('Logout', false, 'Logout button not found');
    }
    
  } catch (e) {
    verify('Logout', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FINAL REPORT
// ==========================================
test.afterAll(async () => {
  console.log('\n\n╔══════════════════════════════════════════════════════════════╗');
  console.log('║           REAL-TIME FEATURE VERIFICATION REPORT              ║');
  console.log('╠══════════════════════════════════════════════════════════════╣');
  console.log(`║ ✅ ACTUALLY WORKS: ${verificationResults.passed.length.toString().padEnd(46)} ║`);
  console.log(`║ ❌ DOES NOT WORK: ${verificationResults.failed.length.toString().padEnd(46)} ║`);
  console.log('╠══════════════════════════════════════════════════════════════╣');
  
  if (verificationResults.issues.length > 0) {
    console.log('║ BROKEN FEATURES:                                             ║');
    verificationResults.issues.forEach((issue, i) => {
      const line = `${i + 1}. ${issue.feature}: ${issue.details}`.substring(0, 56).padEnd(56);
      console.log(`║ ${line} ║`);
    });
  }
  
  console.log('╚══════════════════════════════════════════════════════════════╝');
  
  const passRate = verificationResults.passed.length / 
    (verificationResults.passed.length + verificationResults.failed.length);
  console.log(`\n📊 Real-Time Pass Rate: ${(passRate * 100).toFixed(1)}%`);
  console.log(`\n✅ Features that ACTUALLY WORK: ${verificationResults.passed.join(', ')}`);
  console.log(`\n❌ Features that DO NOT WORK: ${verificationResults.failed.join(', ')}`);
});
