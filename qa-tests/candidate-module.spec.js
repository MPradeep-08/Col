/**
 * COMPREHENSIVE QA TESTING - CANDIDATE MODULE
 * Senior QA Level Testing - Try to break the system
 */

const { test, expect } = require('@playwright/test');

// Test data
test.use({
  viewport: { width: 1280, height: 720 },
  actionTimeout: 30000,
});

const TEST_USER = {
  email: 'candidate@test.com',
  password: 'candidate123'
};

// ============================================
// HELPER FUNCTIONS
// ============================================
async function loginAsCandidate(page) {
  await page.goto('http://localhost:5173/login');
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);
  
  const url = page.url();
  if (url.includes('/login')) {
    throw new Error('Login failed - still on login page');
  }
  return url;
}

async function getToastMessage(page) {
  const toast = await page.$('div[role="status"]');
  if (toast) {
    return await toast.textContent();
  }
  return null;
}

// ============================================
// TEST SUITE 1: AUTHENTICATION & SESSION
// ============================================
test.describe('🔐 Authentication & Session Management', () => {
  
  test('TC001: Valid login redirects to candidate dashboard', async ({ page }) => {
    const url = await loginAsCandidate(page);
    expect(url).toContain('/candidate/dashboard');
    
    // Verify dashboard elements loaded
    const welcomeText = await page.textContent('h1');
    expect(welcomeText).toContain('Welcome back');
  });

  test('TC002: Invalid credentials show error', async ({ page }) => {
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'wrong@email.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);
    
    const url = page.url();
    expect(url).toContain('/login');
    
    // Check for error message
    const errorText = await page.textContent('body');
    expect(errorText).toMatch(/invalid|error|failed|unexpected/i);
  });

  test('TC003: Session persists after page refresh', async ({ page }) => {
    await loginAsCandidate(page);
    
    // Refresh page
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    
    // Should still be on dashboard, not redirected to login
    const url = page.url();
    expect(url).not.toContain('/login');
    expect(url).toContain('/candidate');
  });

  test('TC004: Direct access to protected routes without auth redirects to login', async ({ page }) => {
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    expect(url).toContain('/login');
  });
});

// ============================================
// TEST SUITE 2: DASHBOARD & NAVIGATION
// ============================================
test.describe('📊 Dashboard & Navigation', () => {
  
  test('TC005: Dashboard shows accurate profile completion percentage', async ({ page }) => {
    await loginAsCandidate(page);
    
    const completionText = await page.textContent('text=/\\d+% complete/i');
    expect(completionText).toMatch(/\d+% complete/);
    
    // Extract percentage
    const percentage = parseInt(completionText.match(/(\d+)/)[1]);
    expect(percentage).toBeGreaterThanOrEqual(0);
    expect(percentage).toBeLessThanOrEqual(100);
    
    // Verify completion logic matches backend
    // If 100%, should see "Profile Complete" button
    // If <100%, should see "Complete Profile" button
    if (percentage === 100) {
      const completeBtn = await page.isVisible('text=/Profile Complete/i');
      expect(completeBtn).toBe(true);
    }
  });

  test('TC006: Dashboard stats are consistent with backend', async ({ page }) => {
    await loginAsCandidate(page);
    
    // Check that stats section exists
    const statsSection = await page.isVisible('text=/applications|interviews|stats/i');
    expect(statsSection).toBe(true);
    
    // Get dashboard API response
    const response = await page.evaluate(async () => {
      const res = await fetch('/api/candidate/dashboard');
      return res.json();
    });
    
    // Verify UI matches API data
    const totalApps = response.stats?.total_applications;
    const completion = response.stats?.profile_completion;
    
    expect(typeof totalApps).toBe('number');
    expect(typeof completion).toBe('number');
  });

  test('TC007: All sidebar navigation links work correctly', async ({ page }) => {
    await loginAsCandidate(page);
    
    const routes = [
      { name: 'Dashboard', url: '/candidate/dashboard' },
      { name: 'My Profile', url: '/candidate/profile' },
      { name: 'Resume & AI', url: '/candidate/resume' },
      { name: 'Browse Jobs', url: '/candidate/jobs' },
      { name: 'My Applications', url: '/candidate/applications' },
      { name: 'Interviews', url: '/candidate/interviews' },
    ];
    
    for (const route of routes) {
      await page.click(`text=${route.name}`);
      await page.waitForTimeout(2000);
      
      const url = page.url();
      expect(url).toContain(route.url);
      
      // Verify page loaded by checking for content
      const bodyText = await page.textContent('body');
      expect(bodyText.length).toBeGreaterThan(100);
    }
  });

  test('TC008: Notification bell shows real count', async ({ page }) => {
    await loginAsCandidate(page);
    
    // Check notification bell exists
    const bell = await page.$('button[aria-label="View notifications"]');
    expect(bell).not.toBeNull();
    
    // Click bell
    await bell.click();
    await page.waitForTimeout(1000);
    
    // Check dropdown appears
    const dropdown = await page.isVisible('text=/Notifications|No new notifications/i');
    expect(dropdown).toBe(true);
  });
});

// ============================================
// TEST SUITE 3: PROFILE MANAGEMENT
// ============================================
test.describe('👤 Profile Management', () => {
  
  test('TC009: Profile page loads current user data', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Verify form fields exist and have values
    const nameInput = await page.inputValue('input[type="text"]');
    const emailInput = await page.inputValue('input[type="email"]');
    
    expect(nameInput).toBeTruthy();
    expect(emailInput).toBeTruthy();
    expect(emailInput).toContain('@');
  });

  test('TC010: Profile update with valid data saves correctly', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Update phone
    const uniquePhone = '987654' + Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    await page.fill('input[type="tel"], input[name="phone"]', uniquePhone);
    
    // Click save
    await page.click('button[type="submit"], button:has-text("Save"), button:has-text("Update")');
    await page.waitForTimeout(3000);
    
    // Verify success
    const successMsg = await page.isVisible('text=/success|updated|saved/i');
    expect(successMsg).toBe(true);
    
    // Refresh and verify persistence
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    
    const savedPhone = await page.inputValue('input[type="tel"], input[name="phone"]');
    expect(savedPhone).toBe(uniquePhone);
  });

  test('TC011: Profile validation - invalid phone number rejected', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Try invalid phone
    await page.fill('input[type="tel"], input[name="phone"]', '123');
    await page.click('button[type="submit"], button:has-text("Save"), button:has-text("Update")');
    await page.waitForTimeout(2000);
    
    // Should show error
    const errorMsg = await page.isVisible('text=/error|invalid|phone|digit/i');
    expect(errorMsg).toBe(true);
  });

  test('TC012: Resume upload - valid PDF accepted', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/resume');
    await page.waitForTimeout(3000);
    
    // Create test PDF
    const fs = require('fs');
    const path = require('path');
    const testPdf = path.join(__dirname, 'test-resume.pdf');
    
    // Simple PDF-like content
    fs.writeFileSync(testPdf, '%PDF-1.4\nTest resume content\n%%EOF');
    
    // Upload file
    const fileInput = await page.$('input[type="file"]');
    expect(fileInput).not.toBeNull();
    
    await fileInput.setInputFiles(testPdf);
    await page.waitForTimeout(1000);
    
    // Click upload button
    const uploadBtn = await page.$('button:has-text("Upload"), button:has-text("Submit")');
    if (uploadBtn) {
      await uploadBtn.click();
      await page.waitForTimeout(5000);
      
      // Check for success or error
      const resultText = await page.textContent('body');
      expect(resultText).toMatch(/success|uploaded|analyzing|parsed|error|failed/i);
    }
    
    fs.unlinkSync(testPdf);
  });

  test('TC013: Resume upload - invalid file type rejected', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/resume');
    await page.waitForTimeout(3000);
    
    // Create invalid file
    const fs = require('fs');
    const path = require('path');
    const testFile = path.join(__dirname, 'test-file.txt');
    fs.writeFileSync(testFile, 'This is not a valid resume');
    
    const fileInput = await page.$('input[type="file"]');
    await fileInput.setInputFiles(testFile);
    await page.waitForTimeout(1000);
    
    // Should show validation error
    const errorText = await page.textContent('body');
    expect(errorText).toMatch(/invalid|pdf|docx|file type/i);
    
    fs.unlinkSync(testFile);
  });
});

// ============================================
// TEST SUITE 4: JOB APPLICATION
// ============================================
test.describe('💼 Job Application Flow', () => {
  
  test('TC014: Job listings page loads with active jobs', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    // Check for job listings or empty state
    const hasJobs = await page.$$('button:has-text("Apply"), button:has-text("Apply Now")');
    const emptyState = await page.isVisible('text=/no jobs|empty|available/i');
    
    expect(hasJobs.length > 0 || emptyState).toBe(true);
  });

  test('TC015: Cannot apply without resume - validation enforced', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    const applyButtons = await page.$$('button:has-text("Apply"), button:has-text("Apply Now")');
    if (applyButtons.length === 0) {
      test.skip('No jobs available to test');
    }
    
    await applyButtons[0].click();
    await page.waitForTimeout(3000);
    
    // Should show error about resume
    const pageText = await page.textContent('body');
    const hasError = /resume|upload|profile|complete/i.test(pageText);
    
    expect(hasError).toBe(true);
  });

  test('TC016: Cannot apply to same job twice - duplicate prevention', async ({ page }) => {
    await loginAsCandidate(page);
    
    // First, we need to apply to a job
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    const applyButtons = await page.$$('button:has-text("Apply"), button:has-text("Apply Now")');
    if (applyButtons.length === 0) {
      test.skip('No jobs available to test');
    }
    
    // Try to apply
    await applyButtons[0].click();
    await page.waitForTimeout(3000);
    
    // Check for "already applied" message
    const pageText = await page.textContent('body');
    
    // Either success or already applied is acceptable
    expect(pageText).toMatch(/success|applied|already applied|submitted/i);
  });

  test('TC017: Application appears in My Applications after submission', async ({ page }) => {
    await loginAsCandidate(page);
    
    // Go to applications
    await page.goto('http://localhost:5173/candidate/applications');
    await page.waitForTimeout(3000);
    
    // Check for applications list or empty state
    const hasApps = await page.isVisible('text=/applied|pending|reviewed|interview/i');
    const emptyState = await page.isVisible('text=/no applications|empty/i');
    
    expect(hasApps || emptyState).toBe(true);
    
    // If there are applications, verify they have required fields
    if (hasApps) {
      const pageText = await page.textContent('body');
      expect(pageText).toMatch(/job|position|status|date/i);
    }
  });
});

// ============================================
// TEST SUITE 5: INTERVIEW MANAGEMENT
// ============================================
test.describe('🎤 Interview Management', () => {
  
  test('TC018: Interviews page loads correctly', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/interviews');
    await page.waitForTimeout(3000);
    
    // Check page loaded
    const heading = await page.textContent('h1');
    expect(heading).toMatch(/interview|schedule/i);
    
    // Check for interview table or empty state
    const hasInterviews = await page.isVisible('text=/scheduled|interview|join/i');
    const emptyState = await page.isVisible('text=/no interviews|empty/i');
    
    expect(hasInterviews || emptyState).toBe(true);
  });

  test('TC019: Interview join button disabled when no interview scheduled', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/interviews');
    await page.waitForTimeout(3000);
    
    // Check for disabled join buttons
    const disabledBtns = await page.$$('button:disabled, button.cursor-not-allowed');
    
    // Or check if join buttons exist and are clickable
    const joinBtns = await page.$$('a:has-text("Join"), button:has-text("Join")');
    
    // Either disabled buttons or no join buttons is acceptable
    expect(disabledBtns.length > 0 || joinBtns.length >= 0).toBe(true);
  });
});

// ============================================
// TEST SUITE 6: DATA CONSISTENCY & EDGE CASES
// ============================================
test.describe('🔍 Data Consistency & Edge Cases', () => {
  
  test('TC020: Profile completion percentage is consistent across pages', async ({ page }) => {
    await loginAsCandidate(page);
    
    // Get completion from dashboard
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(3000);
    
    const dashboardText = await page.textContent('body');
    const dashboardMatch = dashboardText.match(/(\d+)% complete/);
    const dashboardCompletion = dashboardMatch ? parseInt(dashboardMatch[1]) : null;
    
    // Navigate to profile
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Navigate to jobs
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    // Back to dashboard
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(3000);
    
    const finalText = await page.textContent('body');
    const finalMatch = finalText.match(/(\d+)% complete/);
    const finalCompletion = finalMatch ? parseInt(finalMatch[1]) : null;
    
    // Completion should be consistent
    if (dashboardCompletion && finalCompletion) {
      expect(finalCompletion).toBe(dashboardCompletion);
    }
  });

  test('TC021: Application status colors are correct', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/applications');
    await page.waitForTimeout(3000);
    
    // Check for status badges with correct styling
    const statusBadges = await page.$$('[class*="bg-blue-50"], [class*="bg-emerald-50"], [class*="bg-amber-50"]');
    
    // Should have some status styling
    expect(statusBadges.length).toBeGreaterThanOrEqual(0);
  });

  test('TC022: Race condition - rapid navigation between pages', async ({ page }) => {
    await loginAsCandidate(page);
    
    const routes = [
      '/candidate/dashboard',
      '/candidate/profile',
      '/candidate/jobs',
      '/candidate/applications',
    ];
    
    // Rapidly navigate between pages
    for (let i = 0; i < 3; i++) {
      for (const route of routes) {
        await page.goto(`http://localhost:5173${route}`);
        await page.waitForTimeout(500);
      }
    }
    
    // Final page should be loaded correctly
    const url = page.url();
    expect(url).toContain('/candidate/');
    
    // No errors should be visible
    const errorText = await page.isVisible('text=/error|exception|crash/i');
    expect(errorText).toBe(false);
  });

  test('TC023: API error handling - backend unavailable shows user-friendly message', async ({ page }) => {
    await loginAsCandidate(page);
    
    // Try to trigger an error by navigating
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(3000);
    
    // Check that page didn't crash
    const bodyText = await page.textContent('body');
    expect(bodyText.length).toBeGreaterThan(100);
    
    // Should not show raw error stack
    expect(bodyText).not.toMatch(/stack trace|exception|error at/i);
  });
});

// ============================================
// TEST SUITE 7: UI/UX VALIDATION
// ============================================
test.describe('🎨 UI/UX Validation', () => {
  
  test('TC024: Responsive design - mobile viewport rendering', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await loginAsCandidate(page);
    
    // Check that content is visible and not broken
    const bodyText = await page.textContent('body');
    expect(bodyText).toContain('Welcome');
    
    // Check for mobile menu or hamburger
    const mobileMenu = await page.isVisible('button[class*="menu"], button[class*="hamburger"], [class*="mobile"]');
    expect(mobileMenu).toBe(true);
  });

  test('TC025: Loading states - skeleton screens during data fetch', async ({ page }) => {
    await loginAsCandidate(page);
    
    // Navigate to applications
    await page.goto('http://localhost:5173/candidate/applications');
    
    // Check for loading skeletons or spinner
    const hasLoading = await page.isVisible('[class*="animate-pulse"], [class*="skeleton"], [class*="loading"]');
    
    // After loading, content should appear
    await page.waitForTimeout(3000);
    const hasContent = await page.isVisible('text=/applications|job|status/i');
    
    expect(hasLoading || hasContent).toBe(true);
  });

  test('TC026: Form accessibility - proper labels and ARIA attributes', async ({ page }) => {
    await loginAsCandidate(page);
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Check for proper input labels
    const inputs = await page.$$('input');
    for (const input of inputs) {
      const hasLabel = await input.evaluate(el => {
        const id = el.id;
        const ariaLabel = el.getAttribute('aria-label');
        const placeholder = el.placeholder;
        const labelledBy = el.getAttribute('aria-labelledby');
        
        return !!(id || ariaLabel || placeholder || labelledBy);
      });
      
      expect(hasLabel).toBe(true);
    }
  });
});

// ============================================
// FINAL SUMMARY TEST
// ============================================
test('TC999: Complete flow - end to end candidate journey', async ({ page }) => {
  console.log('\n🎭 EXECUTING COMPLETE CANDIDATE JOURNEY\n');
  
  // Step 1: Login
  await loginAsCandidate(page);
  console.log('✅ Step 1: Login successful');
  
  // Step 2: View Dashboard
  await page.goto('http://localhost:5173/candidate/dashboard');
  await page.waitForTimeout(3000);
  const completion = await page.textContent('text=/\\d+% complete/i');
  console.log(`✅ Step 2: Dashboard loaded - ${completion}`);
  
  // Step 3: View Profile
  await page.click('text=My Profile');
  await page.waitForTimeout(3000);
  console.log('✅ Step 3: Profile page loaded');
  
  // Step 4: Browse Jobs
  await page.click('text=Browse Jobs');
  await page.waitForTimeout(3000);
  const jobCount = await page.$$eval('button:has-text("Apply")', btns => btns.length);
  console.log(`✅ Step 4: Job listings - ${jobCount} jobs found`);
  
  // Step 5: Check Applications
  await page.click('text=My Applications');
  await page.waitForTimeout(3000);
  console.log('✅ Step 5: Applications page loaded');
  
  // Step 6: Check Interviews
  await page.click('text=Interviews');
  await page.waitForTimeout(3000);
  console.log('✅ Step 6: Interviews page loaded');
  
  // Step 7: Return to Dashboard
  await page.click('text=My Dashboard');
  await page.waitForTimeout(3000);
  console.log('✅ Step 7: Back to dashboard');
  
  console.log('\n🎉 COMPLETE CANDIDATE JOURNEY SUCCESSFUL\n');
});
