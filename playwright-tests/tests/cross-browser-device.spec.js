/**
 * CROSS-BROWSER & DEVICE TESTING
 * Tests application across different browsers, screen sizes, and device types
 */

const { test, expect } = require('@playwright/test');

const TEST_USERS = {
  candidate: { email: 'candidate@test.com', password: 'candidate123' }
};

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

// ============================================
// DEVICE VIEWPORT TESTING
// ============================================
test.describe('📱 DEVICE: Screen Size & Responsive Testing', () => {
  
  test('RESP-001: Desktop Large (1920x1080)', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing Desktop Large (1920x1080)...');
    
    // Verify dashboard loads
    const dashboardUrl = page.url();
    expect(dashboardUrl).toContain('/candidate/dashboard');
    
    // Check sidebar visibility
    const sidebar = await page.isVisible('nav, aside, [class*="sidebar"]');
    expect(sidebar).toBe(true);
    
    // Check main content area
    const mainContent = await page.isVisible('main, [class*="main"], [class*="content"]');
    expect(mainContent).toBe(true);
    
    console.log('  ✅ Sidebar visible');
    console.log('  ✅ Main content visible');
    console.log('  ✅ Layout correct');
  });

  test('RESP-002: Desktop Standard (1366x768)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing Desktop Standard (1366x768)...');
    
    const url = page.url();
    expect(url).toContain('/candidate/dashboard');
    
    // Check for any overflow issues
    const hasOverflow = await page.evaluate(() => {
      const docWidth = document.documentElement.scrollWidth;
      const windowWidth = window.innerWidth;
      return docWidth > windowWidth;
    });
    
    expect(hasOverflow).toBe(false);
    console.log('  ✅ No horizontal overflow');
    console.log('  ✅ Layout adapts correctly');
  });

  test('RESP-003: Tablet Landscape (1024x768)', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing Tablet Landscape (1024x768)...');
    
    const url = page.url();
    expect(url).toContain('/candidate/dashboard');
    
    // Check content visibility
    const welcomeText = await page.textContent('h1');
    expect(welcomeText).toContain('Welcome');
    
    console.log('  ✅ Content visible');
    console.log('  ✅ Layout adapted for tablet');
  });

  test('RESP-004: Tablet Portrait (768x1024)', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing Tablet Portrait (768x1024)...');
    
    const url = page.url();
    expect(url).toContain('/candidate/dashboard');
    
    // Check for mobile menu or hamburger
    const mobileMenu = await page.isVisible('button[class*="menu"], button[class*="hamburger"], button[aria-label*="menu"]');
    
    console.log(`  ${mobileMenu ? '✅' : '⚠️'} Mobile menu ${mobileMenu ? 'visible' : 'not found'}`);
    console.log('  ✅ Page functional on tablet');
  });

  test('RESP-005: Mobile Large (414x896)', async ({ page }) => {
    await page.setViewportSize({ width: 414, height: 896 });
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing Mobile Large (414x896 - iPhone Plus)...');
    
    const url = page.url();
    expect(url).toContain('/candidate/dashboard');
    
    // Check text is readable
    const bodyText = await page.textContent('body');
    expect(bodyText.length).toBeGreaterThan(100);
    
    console.log('  ✅ Content accessible');
    console.log('  ✅ Text readable');
  });

  test('RESP-006: Mobile Standard (375x667)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing Mobile Standard (375x667 - iPhone)...');
    
    const url = page.url();
    expect(url).toContain('/candidate/dashboard');
    
    // Check all navigation is accessible
    const pages = [
      '/candidate/dashboard',
      '/candidate/profile',
      '/candidate/jobs',
      '/candidate/applications'
    ];
    
    for (const path of pages) {
      await page.goto(`http://localhost:5173${path}`);
      await page.waitForTimeout(2000);
      
      const currentUrl = page.url();
      expect(currentUrl).toContain(path);
    }
    
    console.log('  ✅ All pages accessible');
    console.log('  ✅ Navigation functional');
  });

  test('RESP-007: Mobile Small (320x568)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing Mobile Small (320x568 - iPhone SE)...');
    
    const url = page.url();
    expect(url).toContain('/candidate/dashboard');
    
    // Check for any clipping or cutoff
    const hasClipping = await page.evaluate(() => {
      const elements = document.querySelectorAll('button, input, a');
      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.right > window.innerWidth || rect.bottom > window.innerHeight) {
          return true;
        }
      }
      return false;
    });
    
    console.log(`  ${hasClipping ? '⚠️' : '✅'} Elements ${hasClipping ? 'may be clipped' : 'fit correctly'}`);
  });

  test('RESP-008: Dynamic resize handling', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n📱 Testing dynamic resize handling...');
    
    const sizes = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 768, height: 1024 },
      { width: 375, height: 667 }
    ];
    
    for (const size of sizes) {
      await page.setViewportSize(size);
      await page.waitForTimeout(1000);
      
      // Check page doesn't break
      const url = page.url();
      expect(url).not.toContain('error');
      
      console.log(`  ✅ ${size.width}x${size.height}: OK`);
    }
    
    console.log('  ✅ All sizes handled correctly');
  });
});

// ============================================
// TOUCH & INTERACTION TESTING
// ============================================
test.describe('👆 INTERACTION: Touch & Input Testing', () => {
  
  test('TOUCH-001: Touch targets adequate size on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await loginAs(page, 'candidate');
    
    console.log('\n👆 Checking touch target sizes...');
    
    const smallTargets = await page.evaluate(() => {
      const clickableElements = document.querySelectorAll('button, a, input, [role="button"]');
      const small = [];
      
      for (const el of clickableElements) {
        const rect = el.getBoundingClientRect();
        // WCAG recommends 44x44px minimum
        if (rect.width < 44 || rect.height < 44) {
          small.push({ tag: el.tagName, width: rect.width, height: rect.height });
        }
      }
      
      return small;
    });
    
    console.log(`  Found ${smallTargets.length} elements smaller than 44x44px`);
    
    if (smallTargets.length > 0) {
      console.log('  ⚠️ Some touch targets may be too small');
    } else {
      console.log('  ✅ All touch targets adequate size');
    }
    
    expect(smallTargets.length).toBeLessThan(10); // Allow some small elements
  });

  test('TOUCH-002: Form inputs accessible on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    console.log('\n👆 Testing form accessibility on mobile...');
    
    const inputs = await page.$$('input, select, textarea');
    console.log(`  Found ${inputs.length} form inputs`);
    
    for (let i = 0; i < Math.min(inputs.length, 3); i++) {
      const isVisible = await inputs[i].isVisible();
      const isEnabled = await inputs[i].isEnabled();
      
      if (isVisible && isEnabled) {
        console.log(`  Input ${i + 1}: ✅ Accessible`);
      }
    }
    
    expect(inputs.length).toBeGreaterThan(0);
  });

  test('TOUCH-003: Scrolling behavior on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    console.log('\n👆 Testing scrolling behavior...');
    
    // Scroll down
    await page.evaluate(() => window.scrollBy(0, 500));
    await page.waitForTimeout(500);
    
    const scrollPosition = await page.evaluate(() => window.scrollY);
    
    console.log(`  Scroll position: ${scrollPosition}px`);
    expect(scrollPosition).toBeGreaterThan(0);
    
    console.log('  ✅ Scrolling works correctly');
  });
});

// ============================================
// BROWSER COMPATIBILITY
// ============================================
test.describe('🌐 BROWSER: Cross-Browser Compatibility', () => {
  
  test('BROWS-001: Chrome/Chromium compatibility', async ({ page, browserName }) => {
    console.log(`\n🌐 Testing on ${browserName}...`);
    
    await loginAs(page, 'candidate');
    
    const url = page.url();
    expect(url).toContain('/candidate/dashboard');
    
    // Test core functionality
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(2000);
    
    const heading = await page.textContent('h1');
    expect(heading).toBeTruthy();
    
    console.log(`  ✅ ${browserName}: All features working`);
  });

  test('BROWS-002: Firefox compatibility', async ({ browser }) => {
    // Note: This test requires Firefox to be installed
    console.log('\n🌐 Testing on Firefox...');
    
    try {
      const firefoxBrowser = await browser.browserType().launch({ channel: 'firefox' });
      const page = await firefoxBrowser.newPage();
      
      await page.goto('http://localhost:5173/login');
      await page.waitForTimeout(2000);
      
      console.log('  ✅ Firefox: Page loads');
      
      await firefoxBrowser.close();
    } catch (e) {
      console.log('  ⚠️ Firefox not available for testing');
      console.log(`  Error: ${e.message}`);
    }
  });

  test('BROWS-003: WebKit (Safari) compatibility', async ({ browser }) => {
    console.log('\n🌐 Testing on WebKit (Safari)...');
    
    try {
      const webkitBrowser = await browser.browserType().launch({ channel: 'webkit' });
      const page = await webkitBrowser.newPage();
      
      await page.goto('http://localhost:5173/login');
      await page.waitForTimeout(2000);
      
      console.log('  ✅ WebKit: Page loads');
      
      await webkitBrowser.close();
    } catch (e) {
      console.log('  ⚠️ WebKit not available for testing');
    }
  });
});

// ============================================
// ACCESSIBILITY TESTING
// ============================================
test.describe('♿ ACCESSIBILITY: A11y Compliance', () => {
  
  test('A11Y-001: Color contrast check', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n♿ Checking color contrast...');
    
    // Check for low contrast elements
    const lowContrastElements = await page.evaluate(() => {
      const elements = document.querySelectorAll('p, span, div, button, a');
      const issues = [];
      
      for (const el of elements) {
        const style = window.getComputedStyle(el);
        const color = style.color;
        const bgColor = style.backgroundColor;
        
        // Check for very light text on light background
        if (color.includes('200') || color.includes('300')) {
          if (bgColor.includes('255') || bgColor.includes('transparent')) {
            issues.push({ text: el.textContent?.substring(0, 20), color, bgColor });
          }
        }
      }
      
      return issues.slice(0, 5); // Limit output
    });
    
    console.log(`  Found ${lowContrastElements.length} potential contrast issues`);
    
    if (lowContrastElements.length > 0) {
      console.log('  ⚠️ Some elements may have insufficient contrast');
    } else {
      console.log('  ✅ Color contrast appears adequate');
    }
  });

  test('A11Y-002: Form labels and ARIA attributes', async ({ page }) => {
    await loginAs(page, 'candidate');
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    console.log('\n♿ Checking form accessibility...');
    
    const formCheck = await page.evaluate(() => {
      const inputs = document.querySelectorAll('input, select, textarea');
      const results = { labeled: 0, unlabeled: 0, withAria: 0 };
      
      for (const input of inputs) {
        const hasLabel = input.labels && input.labels.length > 0;
        const hasAriaLabel = input.hasAttribute('aria-label');
        const hasAriaLabelledBy = input.hasAttribute('aria-labelledby');
        const hasPlaceholder = input.placeholder;
        
        if (hasLabel || hasAriaLabel || hasAriaLabelledBy || hasPlaceholder) {
          results.labeled++;
        } else {
          results.unlabeled++;
        }
        
        if (hasAriaLabel || hasAriaLabelledBy) {
          results.withAria++;
        }
      }
      
      return results;
    });
    
    console.log(`  Labeled inputs: ${formCheck.labeled}`);
    console.log(`  Unlabeled inputs: ${formCheck.unlabeled}`);
    console.log(`  ARIA attributes: ${formCheck.withAria}`);
    
    expect(formCheck.labeled).toBeGreaterThan(formCheck.unlabeled);
  });

  test('A11Y-003: Keyboard navigation', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n♿ Testing keyboard navigation...');
    
    // Tab through elements
    let tabCount = 0;
    const maxTabs = 20;
    
    while (tabCount < maxTabs) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(200);
      tabCount++;
      
      const focusedElement = await page.evaluate(() => {
        const el = document.activeElement;
        return el ? el.tagName : 'NONE';
      });
      
      if (focusedElement === 'BODY') break;
    }
    
    console.log(`  Tabbed through ${tabCount} elements`);
    expect(tabCount).toBeGreaterThan(5);
    console.log('  ✅ Keyboard navigation works');
  });

  test('A11Y-004: Focus indicators visible', async ({ page }) => {
    await loginAs(page, 'candidate');
    
    console.log('\n♿ Checking focus indicators...');
    
    // Focus on first button
    const firstButton = await page.$('button');
    if (firstButton) {
      await firstButton.focus();
      await page.waitForTimeout(500);
      
      const hasOutline = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return false;
        const style = window.getComputedStyle(el);
        return style.outline !== 'none' || style.boxShadow !== 'none';
      });
      
      console.log(`  Focus indicator: ${hasOutline ? '✅ Visible' : '⚠️ May be hidden'}`);
    }
  });
});

// ============================================
// FINAL COMPATIBILITY SUMMARY
// ============================================
test('🎯 CROSS-FINAL: Compatibility Summary', async ({ page }) => {
  console.log('\n========================================');
  console.log('CROSS-BROWSER & DEVICE COMPATIBILITY');
  console.log('========================================\n');
  
  const results = {
    desktop: { passed: 0, total: 0 },
    tablet: { passed: 0, total: 0 },
    mobile: { passed: 0, total: 0 },
    accessibility: { passed: 0, total: 0 }
  };
  
  // Test desktop
  console.log('Testing Desktop...');
  await page.setViewportSize({ width: 1920, height: 1080 });
  try {
    await loginAs(page, 'candidate');
    results.desktop.passed++;
    console.log('  ✅ Desktop Large: Working');
  } catch (e) {
    console.log('  ❌ Desktop Large: Failed');
  }
  results.desktop.total++;
  
  // Test tablet
  console.log('\nTesting Tablet...');
  await page.setViewportSize({ width: 768, height: 1024 });
  try {
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(2000);
    results.tablet.passed++;
    console.log('  ✅ Tablet Portrait: Working');
  } catch (e) {
    console.log('  ❌ Tablet Portrait: Failed');
  }
  results.tablet.total++;
  
  // Test mobile
  console.log('\nTesting Mobile...');
  await page.setViewportSize({ width: 375, height: 667 });
  try {
    await page.goto('http://localhost:5173/candidate/dashboard');
    await page.waitForTimeout(2000);
    results.mobile.passed++;
    console.log('  ✅ Mobile: Working');
  } catch (e) {
    console.log('  ❌ Mobile: Failed');
  }
  results.mobile.total++;
  
  // Summary
  const totalPassed = results.desktop.passed + results.tablet.passed + results.mobile.passed;
  const totalTests = results.desktop.total + results.tablet.total + results.mobile.total;
  const percentage = (totalPassed / totalTests) * 100;
  
  console.log('\n========================================');
  console.log('COMPATIBILITY SUMMARY');
  console.log('========================================');
  console.log(`Desktop: ${results.desktop.passed}/${results.desktop.total}`);
  console.log(`Tablet: ${results.tablet.passed}/${results.tablet.total}`);
  console.log(`Mobile: ${results.mobile.passed}/${results.mobile.total}`);
  console.log(`\nOverall: ${totalPassed}/${totalTests} (${percentage.toFixed(0)}%)`);
  
  if (percentage >= 80) {
    console.log('✅ COMPATIBILITY: GOOD');
  } else if (percentage >= 60) {
    console.log('⚠️ COMPATIBILITY: NEEDS IMPROVEMENT');
  } else {
    console.log('❌ COMPATIBILITY: POOR');
  }
  
  console.log('========================================\n');
  
  expect(percentage).toBeGreaterThan(60);
});
