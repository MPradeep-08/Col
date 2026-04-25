/**
 * PERFORMANCE & LOAD TESTING
 * Tests system under high traffic, repeated operations, and stress conditions
 */

const { test, expect } = require('@playwright/test');

test.use({
  viewport: { width: 1280, height: 720 },
  actionTimeout: 30000,
});

const TEST_USERS = {
  candidate: { email: 'candidate@test.com', password: 'candidate123' },
  hr: { email: 'hr@hr.com', password: 'hr123' },
  admin: { email: 'admin@hr.com', password: 'admin123' }
};

// Performance metrics storage
const metrics = {
  pageLoads: [],
  apiCalls: [],
  loginTimes: [],
  navigationTimes: []
};

async function loginAs(page, role) {
  const user = TEST_USERS[role];
  const startTime = Date.now();
  
  await page.goto('http://localhost:5173/login');
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', user.email);
  await page.fill('input[type="password"]', user.password);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);
  
  const loginTime = Date.now() - startTime;
  metrics.loginTimes.push(loginTime);
  
  return { url: page.url(), loginTime };
}

async function measurePageLoad(page, url) {
  const startTime = Date.now();
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  const loadTime = Date.now() - startTime;
  metrics.pageLoads.push(loadTime);
  return loadTime;
}

// ============================================
// PERFORMANCE TEST SUITE
// ============================================
test.describe('⚡ PERFORMANCE: Page Load & Response Times', () => {
  
  test('PERF-001: Login page load time', async ({ page }) => {
    const times = [];
    
    for (let i = 0; i < 10; i++) {
      const loadTime = await measurePageLoad(page, 'http://localhost:5173/login');
      times.push(loadTime);
    }
    
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    const maxTime = Math.max(...times);
    
    console.log(`\n📊 Login Page Performance:`);
    console.log(`  Average: ${avgTime.toFixed(0)}ms`);
    console.log(`  Max: ${maxTime}ms`);
    console.log(`  Min: ${Math.min(...times)}ms`);
    
    expect(avgTime).toBeLessThan(3000); // Should load under 3s
    expect(maxTime).toBeLessThan(5000);  // Max under 5s
  });

  test('PERF-002: Dashboard load performance', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    const times = [];
    for (let i = 0; i < 10; i++) {
      const loadTime = await measurePageLoad(page, 'http://localhost:5173/candidate/dashboard');
      times.push(loadTime);
    }
    
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    console.log(`\n📊 Dashboard Load Performance:`);
    console.log(`  Average: ${avgTime.toFixed(0)}ms`);
    console.log(`  Max: ${Math.max(...times)}ms`);
    
    expect(avgTime).toBeLessThan(3000);
  });

  test('PERF-003: API response times', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    const endpoints = [
      '/api/candidate/dashboard',
      '/api/candidate/profile',
      '/api/candidate/jobs',
      '/api/candidate/my-applications'
    ];
    
    console.log(`\n📊 API Response Times:`);
    
    for (const endpoint of endpoints) {
      const times = [];
      
      for (let i = 0; i < 5; i++) {
        const startTime = Date.now();
        await page.evaluate(async (ep) => {
          await fetch(ep);
        }, endpoint);
        const responseTime = Date.now() - startTime;
        times.push(responseTime);
      }
      
      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      console.log(`  ${endpoint}: ${avgTime.toFixed(0)}ms avg`);
      
      expect(avgTime).toBeLessThan(2000); // API under 2s
    }
  });

  test('PERF-004: Navigation performance', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    const routes = [
      '/candidate/dashboard',
      '/candidate/profile',
      '/candidate/jobs',
      '/candidate/applications',
      '/candidate/interviews'
    ];
    
    console.log(`\n📊 Navigation Performance:`);
    
    for (const route of routes) {
      const startTime = Date.now();
      await page.goto(`http://localhost:5173${route}`);
      await page.waitForTimeout(1000);
      const navTime = Date.now() - startTime;
      
      console.log(`  ${route}: ${navTime}ms`);
      metrics.navigationTimes.push(navTime);
      
      expect(navTime).toBeLessThan(3000);
    }
  });
});

// ============================================
// LOAD TESTING
// ============================================
test.describe('🔥 LOAD: High Traffic Simulation', () => {
  
  test('LOAD-001: 100 rapid API calls - rate limit check', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log(`\n🔥 Testing 100 rapid API calls...`);
    
    const results = { success: 0, failed: 0, rateLimited: 0 };
    const times = [];
    
    for (let i = 0; i < 100; i++) {
      const startTime = Date.now();
      
      try {
        const response = await page.evaluate(async () => {
          const res = await fetch('/api/candidate/dashboard');
          return { status: res.status, ok: res.ok };
        });
        
        const duration = Date.now() - startTime;
        times.push(duration);
        
        if (response.status === 429) {
          results.rateLimited++;
        } else if (response.ok) {
          results.success++;
        } else {
          results.failed++;
        }
        
        if ((i + 1) % 20 === 0) {
          console.log(`  ${i + 1}/100 calls: ${results.success} success, ${results.rateLimited} rate limited`);
        }
      } catch (e) {
        results.failed++;
      }
    }
    
    console.log(`\n📊 Load Test Results:`);
    console.log(`  Success: ${results.success}`);
    console.log(`  Rate Limited: ${results.rateLimited}`);
    console.log(`  Failed: ${results.failed}`);
    
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    console.log(`  Average Response: ${avgTime.toFixed(0)}ms`);
    
    // Should handle 100 calls with >80% success
    expect(results.success).toBeGreaterThan(80);
  });

  test('LOAD-002: Concurrent user simulation', async ({ page, context }) => {
    console.log(`\n🔥 Simulating concurrent users...`);
    
    const users = [];
    const results = [];
    
    // Create 5 concurrent sessions
    for (let i = 0; i < 5; i++) {
      const newPage = await context.newPage();
      users.push(newPage);
    }
    
    // Each user performs operations
    for (let i = 0; i < users.length; i++) {
      const userPage = users[i];
      
      try {
        const result = await loginAs(userPage, 'candidate');
        results.push({ user: i + 1, success: true, time: result.loginTime });
        console.log(`  User ${i + 1}: Login successful (${result.loginTime}ms)`);
      } catch (e) {
        results.push({ user: i + 1, success: false, error: e.message });
        console.log(`  User ${i + 1}: Login failed`);
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    console.log(`\n📊 Concurrent Users: ${successCount}/${users.length} successful`);
    
    expect(successCount).toBeGreaterThanOrEqual(4); // At least 4/5 should succeed
    
    // Cleanup
    for (const userPage of users) {
      await userPage.close();
    }
  });

  test('LOAD-003: Memory usage over extended session', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log(`\n🔥 Testing memory usage over 50 operations...`);
    
    const measurements = [];
    
    for (let i = 0; i < 50; i++) {
      // Navigate and perform operations
      await page.goto('http://localhost:5173/candidate/dashboard');
      await page.waitForTimeout(500);
      
      await page.goto('http://localhost:5173/candidate/jobs');
      await page.waitForTimeout(500);
      
      // Measure every 10 iterations
      if ((i + 1) % 10 === 0) {
        const metrics = await page.evaluate(() => {
          if (performance && performance.memory) {
            return {
              usedJSHeapSize: performance.memory.usedJSHeapSize / 1048576, // MB
              totalJSHeapSize: performance.memory.totalJSHeapSize / 1048576
            };
          }
          return null;
        });
        
        if (metrics) {
          measurements.push(metrics);
          console.log(`  Operation ${i + 1}: Heap ${metrics.usedJSHeapSize.toFixed(2)}MB`);
        }
      }
    }
    
    if (measurements.length > 1) {
      const first = measurements[0].usedJSHeapSize;
      const last = measurements[measurements.length - 1].usedJSHeapSize;
      const growth = last - first;
      
      console.log(`\n📊 Memory Usage:`);
      console.log(`  Start: ${first.toFixed(2)}MB`);
      console.log(`  End: ${last.toFixed(2)}MB`);
      console.log(`  Growth: ${growth.toFixed(2)}MB`);
      
      // Memory shouldn't grow more than 50MB
      expect(growth).toBeLessThan(50);
    }
  });

  test('LOAD-004: Form submission stress test', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    console.log(`\n🔥 Testing 20 rapid form submissions...`);
    
    const results = { success: 0, failed: 0 };
    const times = [];
    
    for (let i = 0; i < 20; i++) {
      const startTime = Date.now();
      
      try {
        // Fill phone field
        const phoneInput = await page.$('input[type="tel"], input[name="phone"]');
        if (phoneInput) {
          await phoneInput.fill(`98765${String(i).padStart(5, '0')}`);
          await page.click('button:has-text("Update")');
          await page.waitForTimeout(1500);
          
          const duration = Date.now() - startTime;
          times.push(duration);
          results.success++;
        }
      } catch (e) {
        results.failed++;
      }
      
      if ((i + 1) % 5 === 0) {
        console.log(`  ${i + 1}/20 submissions: ${results.success} success`);
      }
    }
    
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    console.log(`\n📊 Form Submission Results:`);
    console.log(`  Success: ${results.success}/20`);
    console.log(`  Average Time: ${avgTime.toFixed(0)}ms`);
    
    expect(results.success).toBeGreaterThan(15); // At least 15/20 should succeed
  });
});

// ============================================
// RESOURCE UTILIZATION
// ============================================
test.describe('📊 RESOURCE: System Resource Usage', () => {
  
  test('RES-001: Image and asset loading performance', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('http://localhost:5173/login');
    await page.waitForLoadState('networkidle');
    
    // Wait for all images to load
    await page.waitForFunction(() => {
      const images = document.querySelectorAll('img');
      return Array.from(images).every(img => img.complete);
    });
    
    const loadTime = Date.now() - startTime;
    
    console.log(`\n📊 Asset Loading:`);
    console.log(`  Total load time: ${loadTime}ms`);
    
    expect(loadTime).toBeLessThan(5000);
  });

  test('RES-002: JavaScript execution time', async ({ page }) => {
    await page.goto('http://localhost:5173/login');
    
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0];
      return {
        domComplete: navigation.domComplete,
        loadEventEnd: navigation.loadEventEnd,
        domInteractive: navigation.domInteractive
      };
    });
    
    console.log(`\n📊 JavaScript Performance:`);
    console.log(`  DOM Interactive: ${metrics.domInteractive.toFixed(0)}ms`);
    console.log(`  DOM Complete: ${metrics.domComplete.toFixed(0)}ms`);
    console.log(`  Load Event: ${metrics.loadEventEnd.toFixed(0)}ms`);
    
    expect(metrics.domInteractive).toBeLessThan(3000);
  });

  test('RES-003: Long task detection', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    // Check for long tasks (>50ms) that block main thread
    const longTasks = await page.evaluate(() => {
      const entries = performance.getEntriesByType('longtask');
      return entries.map(entry => ({
        duration: entry.duration,
        startTime: entry.startTime
      }));
    });
    
    console.log(`\n📊 Long Tasks (>50ms):`);
    console.log(`  Count: ${longTasks.length}`);
    
    if (longTasks.length > 0) {
      const maxDuration = Math.max(...longTasks.map(t => t.duration));
      console.log(`  Max Duration: ${maxDuration.toFixed(0)}ms`);
      
      // Shouldn't have too many long tasks
      expect(longTasks.length).toBeLessThan(10);
    }
  });
});

// ============================================
// FINAL PERFORMANCE SUMMARY
// ============================================
test('🎯 PERF-FINAL: Complete Performance Benchmark', async ({ page }) => {
  console.log('\n========================================');
  console.log('PERFORMANCE BENCHMARK SUMMARY');
  console.log('========================================\n');
  
  // Collect all metrics
  const allMetrics = {
    pageLoads: [],
    apiCalls: [],
    loginTimes: [],
    navigationTimes: []
  };
  
  // Test 1: Login performance
  console.log('📊 Testing Login Performance...');
  for (let i = 0; i < 5; i++) {
    const startTime = Date.now();
    await loginAs(page, 'candidate');
    allMetrics.loginTimes.push(Date.now() - startTime);
    await logout(page);
  }
  
  // Test 2: Page load performance
  console.log('📊 Testing Page Load Performance...');
  const pages = [
    '/candidate/dashboard',
    '/candidate/profile',
    '/candidate/jobs',
    '/candidate/applications'
  ];
  
  for (const path of pages) {
    const loadTime = await measurePageLoad(page, `http://localhost:5173${path}`);
    allMetrics.pageLoads.push(loadTime);
  }
  
  // Test 3: API performance
  console.log('📊 Testing API Performance...');
  for (let i = 0; i < 10; i++) {
    const startTime = Date.now();
    await page.evaluate(async () => {
      await fetch('/api/candidate/dashboard');
    });
    allMetrics.apiCalls.push(Date.now() - startTime);
  }
  
  // Calculate statistics
  const stats = {
    loginAvg: allMetrics.loginTimes.reduce((a, b) => a + b, 0) / allMetrics.loginTimes.length,
    loginMax: Math.max(...allMetrics.loginTimes),
    pageLoadAvg: allMetrics.pageLoads.reduce((a, b) => a + b, 0) / allMetrics.pageLoads.length,
    pageLoadMax: Math.max(...allMetrics.pageLoads),
    apiAvg: allMetrics.apiCalls.reduce((a, b) => a + b, 0) / allMetrics.apiCalls.length,
    apiMax: Math.max(...allMetrics.apiCalls)
  };
  
  console.log('\n========================================');
  console.log('PERFORMANCE RESULTS');
  console.log('========================================');
  console.log(`\n⏱️ Login Performance:`);
  console.log(`  Average: ${stats.loginAvg.toFixed(0)}ms`);
  console.log(`  Maximum: ${stats.loginMax}ms`);
  console.log(`  Status: ${stats.loginAvg < 3000 ? '✅ GOOD' : '⚠️ SLOW'}`);
  
  console.log(`\n📄 Page Load Performance:`);
  console.log(`  Average: ${stats.pageLoadAvg.toFixed(0)}ms`);
  console.log(`  Maximum: ${stats.pageLoadMax}ms`);
  console.log(`  Status: ${stats.pageLoadAvg < 3000 ? '✅ GOOD' : '⚠️ SLOW'}`);
  
  console.log(`\n🔌 API Performance:`);
  console.log(`  Average: ${stats.apiAvg.toFixed(0)}ms`);
  console.log(`  Maximum: ${stats.apiMax}ms`);
  console.log(`  Status: ${stats.apiAvg < 1000 ? '✅ GOOD' : '⚠️ SLOW'}`);
  
  // Final verdict
  const isPerformanceGood = 
    stats.loginAvg < 3000 &&
    stats.pageLoadAvg < 3000 &&
    stats.apiAvg < 1000;
  
  console.log('\n========================================');
  console.log(isPerformanceGood ? '✅ PERFORMANCE: GOOD' : '⚠️ PERFORMANCE: NEEDS OPTIMIZATION');
  console.log('========================================\n');
  
  expect(stats.loginAvg).toBeLessThan(5000);
  expect(stats.pageLoadAvg).toBeLessThan(5000);
  expect(stats.apiAvg).toBeLessThan(2000);
});
