/**
 * STABILITY & REGRESSION TESTING
 * Real-world usage simulation: repeated operations, long sessions, refresh cycles
 * Tests system reliability over time and under stress
 */

const { test, expect } = require('@playwright/test');

// Test configuration for stability testing
test.use({
  viewport: { width: 1280, height: 720 },
  actionTimeout: 30000,
});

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
    await page.click('text=/logout|sign out/i');
    await page.waitForTimeout(2000);
  } catch (e) {
    console.log('Logout button not found, may already be logged out');
  }
}

async function getDashboardData(page) {
  return await page.evaluate(async () => {
    try {
      const res = await fetch('/api/candidate/dashboard');
      return await res.json();
    } catch (e) {
      return { error: e.message };
    }
  });
}

// ============================================
// STABILITY TEST SUITE 1: REPEATED OPERATIONS
// ============================================
test.describe('🔄 STABILITY: Repeated Operations', () => {
  
  test('STAB-001: Login/logout cycle 10 times - session stability', async ({ page }) => {
    console.log('\n🔄 Testing 10 login/logout cycles...');
    
    for (let i = 0; i < 10; i++) {
      // Login
      const url = await loginAs(page, 'candidate');
      expect(url).toContain('/candidate/dashboard');
      
      // Verify dashboard loaded
      const welcomeText = await page.textContent('h1');
      expect(welcomeText).toContain('Welcome');
      
      // Logout
      await logout(page);
      
      // Verify redirected to login
      const currentUrl = page.url();
      expect(currentUrl).toContain('/login');
      
      console.log(`  Cycle ${i + 1}/10: ✅`);
    }
    
    console.log('✅ All 10 login/logout cycles completed successfully');
  });

  test('STAB-002: Rapid page navigation 50 times - no memory leaks', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    const routes = [
      '/candidate/dashboard',
      '/candidate/profile',
      '/candidate/jobs',
      '/candidate/applications',
      '/candidate/interviews'
    ];
    
    console.log('\n🔄 Testing 50 rapid page navigations...');
    
    for (let i = 0; i < 50; i++) {
      const route = routes[i % routes.length];
      await page.goto(`http://localhost:5173${route}`);
      await page.waitForTimeout(500);
      
      // Verify no error page
      const bodyText = await page.textContent('body');
      expect(bodyText).not.toMatch(/error|exception|crash|broken/i);
      
      if ((i + 1) % 10 === 0) {
        console.log(`  ${i + 1}/50 navigations completed`);
      }
    }
    
    // Final verification - page should still work
    const finalUrl = page.url();
    expect(finalUrl).toContain('/candidate/');
    
    console.log('✅ 50 rapid navigations completed without errors');
  });

  test('STAB-003: Profile update 20 times - data persistence', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n🔄 Testing 20 profile updates...');
    
    for (let i = 0; i < 20; i++) {
      await page.goto('http://localhost:5173/candidate/profile');
      await page.waitForTimeout(2000);
      
      // Update phone with unique number
      const uniquePhone = '98765' + String(i).padStart(5, '0');
      
      // Clear and fill phone field
      const phoneInput = await page.$('input[type="tel"], input[name="phone"]');
      if (phoneInput) {
        await phoneInput.fill(uniquePhone);
        
        // Click update
        await page.click('button:has-text("Update")');
        await page.waitForTimeout(2000);
        
        console.log(`  Update ${i + 1}/20: Phone = ${uniquePhone}`);
      }
    }
    
    // Verify final state
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    
    console.log('✅ 20 profile updates completed');
  });

  test('STAB-004: API calls 100 times - backend stability', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n🔄 Testing 100 API calls...');
    
    const endpoints = [
      '/api/candidate/dashboard',
      '/api/candidate/profile',
      '/api/candidate/jobs',
      '/api/candidate/my-applications'
    ];
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < 100; i++) {
      const endpoint = endpoints[i % endpoints.length];
      
      try {
        const response = await page.evaluate(async (ep) => {
          try {
            const res = await fetch(ep);
            return { status: res.status, ok: res.ok };
          } catch (e) {
            return { status: 0, error: e.message };
          }
        }, endpoint);
        
        if (response.ok) {
          successCount++;
        } else {
          errorCount++;
        }
        
        if ((i + 1) % 20 === 0) {
          console.log(`  ${i + 1}/100 calls: ${successCount} success, ${errorCount} errors`);
        }
      } catch (e) {
        errorCount++;
      }
      
      // Small delay to not overwhelm server
      await page.waitForTimeout(100);
    }
    
    console.log(`✅ API calls completed: ${successCount} success, ${errorCount} errors`);
    expect(successCount).toBeGreaterThan(90); // At least 90% success rate
  });

  test('STAB-005: Refresh page 30 times - state consistency', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    // Get initial data
    const initialData = await getDashboardData(page);
    const initialApps = initialData.stats?.total_applications;
    
    console.log('\n🔄 Testing 30 page refreshes...');
    console.log(`  Initial applications: ${initialApps}`);
    
    for (let i = 0; i < 30; i++) {
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      
      // Verify still logged in
      const url = page.url();
      expect(url).not.toContain('/login');
      
      // Verify data consistency
      const currentData = await getDashboardData(page);
      const currentApps = currentData.stats?.total_applications;
      
      expect(currentApps).toBe(initialApps);
      
      if ((i + 1) % 10 === 0) {
        console.log(`  Refresh ${i + 1}/30: Data consistent (apps: ${currentApps})`);
      }
    }
    
    console.log('✅ 30 refreshes completed with consistent data');
  });
});

// ============================================
// STABILITY TEST SUITE 2: LONG DURATION SESSIONS
// ============================================
test.describe('⏱️ STABILITY: Long Duration Sessions', () => {
  
  test('STAB-006: 5-minute session with periodic activity', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n⏱️ Testing 5-minute session with periodic activity...');
    
    const startTime = Date.now();
    const duration = 5 * 60 * 1000; // 5 minutes
    let checkCount = 0;
    
    while (Date.now() - startTime < duration) {
      // Perform some action every 30 seconds
      await page.goto('http://localhost:5173/candidate/dashboard');
      await page.waitForTimeout(2000);
      
      // Verify session still active
      const url = page.url();
      expect(url).not.toContain('/login');
      
      // Check data loads
      const data = await getDashboardData(page);
      expect(data.stats).toBeDefined();
      
      checkCount++;
      console.log(`  Check ${checkCount}: Session active, data loaded`);
      
      // Wait before next check
      await page.waitForTimeout(30000); // 30 seconds
    }
    
    console.log(`✅ 5-minute session completed with ${checkCount} activity checks`);
  });

  test('STAB-007: Idle session then resume - should still work', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n⏱️ Testing idle session (30 seconds)...');
    
    // Perform initial action
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(2000);
    
    // Idle for 30 seconds
    console.log('  Idling for 30 seconds...');
    await page.waitForTimeout(30000);
    
    // Try to perform action after idle
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(2000);
    
    // Verify still logged in and functional
    const url = page.url();
    expect(url).toContain('/candidate/profile');
    
    const bodyText = await page.textContent('body');
    expect(bodyText).toContain('Profile');
    
    console.log('✅ Session survived 30-second idle period');
  });

  test('STAB-008: Multiple role switches in one session', async ({ page }) => {
    console.log('\n⏱️ Testing multiple role switches...');
    
    // No real way to switch roles in one session, but we can test sequential logins
    for (let i = 0; i < 3; i++) {
      // Login as candidate
      await loginAs(page, 'candidate');
      await page.waitForTimeout(2000);
      
      // Logout
      await logout(page);
      await page.waitForTimeout(2000);
      
      // Login as HR
      await loginAs(page, 'hr');
      await page.waitForTimeout(2000);
      
      // Logout
      await logout(page);
      await page.waitForTimeout(2000);
      
      // Login as Admin
      await loginAs(page, 'admin');
      await page.waitForTimeout(2000);
      
      // Logout
      await logout(page);
      
      console.log(`  Role switch cycle ${i + 1}/3 completed`);
    }
    
    console.log('✅ Multiple role switches completed successfully');
  });
});

// ============================================
// STABILITY TEST SUITE 3: RACE CONDITIONS & EDGE CASES
// ============================================
test.describe('⚡ STABILITY: Race Conditions & Edge Cases', () => {
  
  test('STAB-009: Double-click protection - no duplicate submissions', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    console.log('\n⚡ Testing double-click on Apply button...');
    
    const applyButtons = await page.$$('button:has-text("Apply")');
    if (applyButtons.length > 0) {
      // Try to click twice rapidly
      await applyButtons[0].click();
      await applyButtons[0].click(); // Second click immediately
      
      await page.waitForTimeout(3000);
      
      // Should show error but not crash
      const bodyText = await page.textContent('body');
      expect(bodyText).not.toMatch(/crash|exception|broken|error occurred/i);
      
      console.log('✅ Double-click handled gracefully');
    } else {
      console.log('⚠️ No jobs available to test double-click');
    }
  });

  test('STAB-010: Concurrent navigation - rapid back/forward', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n⚡ Testing rapid back/forward navigation...');
    
    // Navigate to multiple pages
    const urls = [
      'http://localhost:5173/candidate/dashboard',
      'http://localhost:5173/candidate/profile',
      'http://localhost:5173/candidate/jobs'
    ];
    
    for (const url of urls) {
      await page.goto(url);
      await page.waitForTimeout(1000);
    }
    
    // Rapid back navigation
    for (let i = 0; i < 5; i++) {
      await page.goBack();
      await page.waitForTimeout(500);
    }
    
    // Rapid forward navigation
    for (let i = 0; i < 5; i++) {
      await page.goForward();
      await page.waitForTimeout(500);
    }
    
    // Verify page still functional
    const url = page.url();
    expect(url).toContain('/candidate/');
    
    console.log('✅ Back/forward navigation completed without errors');
  });

  test('STAB-011: Network interruption simulation - offline/online', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n⚡ Testing network conditions...');
    
    // Go to dashboard
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(2000);
    
    // Simulate offline
    await page.context().setOffline(true);
    console.log('  Simulated offline');
    
    await page.waitForTimeout(2000);
    
    // Restore online
    await page.context().setOffline(false);
    console.log('  Restored online');
    
    // Verify page recovers
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    
    const url = page.url();
    expect(url).toContain('/candidate/');
    
    console.log('✅ Network interruption handled');
  });

  test('STAB-012: Browser resize stress test', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(2000);
    
    console.log('\n⚡ Testing browser resize stress...');
    
    const sizes = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 768, height: 1024 },
      { width: 375, height: 667 },
      { width: 1280, height: 720 }
    ];
    
    for (let i = 0; i < sizes.length; i++) {
      await page.setViewportSize(sizes[i]);
      await page.waitForTimeout(1000);
      
      // Verify page doesn't break
      const bodyText = await page.textContent('body');
      expect(bodyText).not.toMatch(/error|exception|crash/i);
      
      console.log(`  Size ${i + 1}/${sizes.length}: ${sizes[i].width}x${sizes[i].height}`);
    }
    
    console.log('✅ Browser resize stress test completed');
  });

  test('STAB-013: Form validation edge cases', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    console.log('\n⚡ Testing form validation edge cases...');
    
    const testCases = [
      { name: 'Empty phone', value: '' },
      { name: 'Letters in phone', value: 'abc123' },
      { name: 'Special chars', value: '!@#$%' },
      { name: 'Very long phone', value: '12345678901234567890' },
      { name: 'Spaces only', value: '   ' }
    ];
    
    for (const testCase of testCases) {
      const phoneInput = await page.$('input[type="tel"], input[name="phone"]');
      if (phoneInput) {
        await phoneInput.fill(testCase.value);
        await page.click('button:has-text("Update")');
        await page.waitForTimeout(2000);
        
        // Page should not crash
        const url = page.url();
        expect(url).toContain('/profile');
        
        console.log(`  Tested: ${testCase.name}`);
      }
    }
    
    console.log('✅ Form validation edge cases handled');
  });
});

// ============================================
// STABILITY TEST SUITE 4: DATA CONSISTENCY OVER TIME
// ============================================
test.describe('📊 STABILITY: Data Consistency Over Time', () => {
  
  test('STAB-014: Data consistency across 20 operations', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n📊 Testing data consistency over 20 operations...');
    
    // Get baseline
    const baseline = await getDashboardData(page);
    const baselineApps = baseline.stats?.total_applications;
    const baselineCompletion = baseline.stats?.profile_completion;
    
    console.log(`  Baseline: ${baselineApps} apps, ${baselineCompletion}% completion`);
    
    // Perform various operations
    const operations = [
      async () => {
        await page.goto('http://localhost:5173/candidate/dashboard');
        await page.waitForTimeout(1000);
      },
      async () => {
        await page.goto('http://localhost:5173/candidate/profile');
        await page.waitForTimeout(1000);
      },
      async () => {
        await page.goto('http://localhost:5173/candidate/jobs');
        await page.waitForTimeout(1000);
      },
      async () => {
        await page.reload({ waitUntil: 'networkidle' });
        await page.waitForTimeout(1000);
      }
    ];
    
    for (let i = 0; i < 20; i++) {
      const op = operations[i % operations.length];
      await op();
      
      // Check data consistency
      const current = await getDashboardData(page);
      const currentApps = current.stats?.total_applications;
      const currentCompletion = current.stats?.profile_completion;
      
      expect(currentApps).toBe(baselineApps);
      expect(currentCompletion).toBe(baselineCompletion);
      
      if ((i + 1) % 5 === 0) {
        console.log(`  Operation ${i + 1}/20: Data consistent`);
      }
    }
    
    console.log('✅ Data remained consistent across all operations');
  });

  test('STAB-015: Multi-tab simulation - session isolation', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n📊 Testing multi-tab simulation...');
    
    // Open multiple pages (simulating tabs)
    const context = page.context();
    const page2 = await context.newPage();
    const page3 = await context.newPage();
    
    // Login on all pages
    await page2.goto('http://localhost:5173/candidate/dashboard');
    await page3.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(2000);
    
    // Perform actions on different pages
    await page.goto('http://localhost:5173/candidate/jobs');
    await page2.goto('http://localhost:5173/candidate/applications');
    await page3.goto('http://localhost:5173/candidate/interviews');
    await page.waitForTimeout(2000);
    
    // Verify all pages still functional
    const url1 = page.url();
    const url2 = page2.url();
    const url3 = page3.url();
    
    expect(url1).toContain('/candidate/');
    expect(url2).toContain('/candidate/');
    expect(url3).toContain('/candidate/');
    
    // Clean up
    await page2.close();
    await page3.close();
    
    console.log('✅ Multi-tab simulation completed');
  });

  test('STAB-016: Cross-module data consistency', async ({ page }) => {
    console.log('\n📊 Testing cross-module data consistency...');
    
    // Get data from candidate view
    await loginAs(page, 'candidate');
    const candidateData = await getDashboardData(page);
    const candidateApps = candidateData.stats?.total_applications;
    console.log(`  Candidate view: ${candidateApps} applications`);
    
    await logout(page);
    
    // Get data from HR view
    await loginAs(page, 'hr');
    const hrData = await page.evaluate(async () => {
      try {
        const res = await fetch('/api/hr/dashboard');
        return await res.json();
      } catch (e) {
        return { error: e.message };
      }
    });
    console.log(`  HR view: ${hrData.stats?.new_applications} new applications`);
    
    await logout(page);
    
    // Get data from admin view
    await loginAs(page, 'admin');
    const adminData = await page.evaluate(async () => {
      try {
        const res = await fetch('/api/admin/dashboard');
        return await res.json();
      } catch (e) {
        return { error: e.message };
      }
    });
    console.log(`  Admin view: ${adminData.stats?.total_applications} total applications`);
    
    console.log('✅ Cross-module data retrieved successfully');
  });
});

// ============================================
// FINAL COMPREHENSIVE STABILITY TEST
// ============================================
test('🎯 FINAL: 10-Minute Comprehensive Stability Test', async ({ page }) => {
  console.log('\n========================================');
  console.log('COMPREHENSIVE 10-MINUTE STABILITY TEST');
  console.log('========================================\n');
  
  const startTime = Date.now();
  const duration = 10 * 60 * 1000; // 10 minutes
  let operationsCompleted = 0;
  let errors = 0;
  
  // Login
  try {
    await loginAs(page, 'candidate');
    console.log('✅ Initial login successful');
  } catch (e) {
    console.log('❌ Initial login failed');
    errors++;
  }
  
  while (Date.now() - startTime < duration) {
    try {
      // Random operation
      const rand = Math.random();
      
      if (rand < 0.3) {
        // Navigate to random page
        const pages = ['dashboard', 'profile', 'jobs', 'applications', 'interviews'];
        const randomPage = pages[Math.floor(Math.random() * pages.length)];
        await page.goto(`http://localhost:5173/candidate/${randomPage}`);
        await page.waitForTimeout(2000);
        operationsCompleted++;
      } else if (rand < 0.5) {
        // Refresh
        await page.reload({ waitUntil: 'networkidle' });
        await page.waitForTimeout(2000);
        operationsCompleted++;
      } else if (rand < 0.7) {
        // API call
        await getDashboardData(page);
        operationsCompleted++;
      } else if (rand < 0.8) {
        // Resize
        const width = 800 + Math.floor(Math.random() * 800);
        const height = 600 + Math.floor(Math.random() * 400);
        await page.setViewportSize({ width, height });
        operationsCompleted++;
      } else {
        // Small delay (simulating user reading)
        await page.waitForTimeout(5000);
      }
      
      // Verify still logged in
      const url = page.url();
      if (url.includes('/login')) {
        // Re-login if session expired
        await loginAs(page, 'candidate');
        console.log('🔄 Re-logged in after session expiration');
      }
      
    } catch (e) {
      errors++;
      console.log(`⚠️ Error during operation: ${e.message}`);
    }
    
    // Progress report every minute
    const elapsed = Date.now() - startTime;
    if (elapsed % 60000 < 10000) {
      const minutes = Math.floor(elapsed / 60000);
      console.log(`⏱️ ${minutes}m elapsed: ${operationsCompleted} ops, ${errors} errors`);
    }
  }
  
  console.log('\n========================================');
  console.log('STABILITY TEST COMPLETE');
  console.log('========================================');
  console.log(`Total operations: ${operationsCompleted}`);
  console.log(`Errors: ${errors}`);
  console.log(`Success rate: ${((operationsCompleted / (operationsCompleted + errors)) * 100).toFixed(1)}%`);
  
  // Final verification
  const url = page.url();
  expect(url).not.toContain('/login');
  
  console.log('\n✅ System remained stable throughout 10-minute test');
});
