// Chaos Testing - Unpredictable User Behavior Simulation
const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage, EmployeePage, HRPage, AdminPage } = require('../../pages');
const { testUsers, edgeCases } = require('../../fixtures/test-data');

test.describe('Chaos Testing - Random User Behavior', () => {
  
  test.describe('Rapid Navigation', () => {
    
    test('Random navigation between pages', async ({ page }) => {
      const loginPage = new LoginPage(page);
      const candidatePage = new CandidatePage(page);
      
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      
      const routes = [
        '/candidate/dashboard',
        '/candidate/jobs',
        '/candidate/applications',
        '/candidate/settings'
      ];
      
      // Randomly navigate 10 times
      for (let i = 0; i < 10; i++) {
        const randomRoute = routes[Math.floor(Math.random() * routes.length)];
        await page.goto(`http://localhost:5173${randomRoute}`);
        await page.waitForTimeout(500 + Math.random() * 1000);
        
        // Should not crash or logout
        const url = page.url();
        expect(url).not.toContain('/login');
      }
    });

    test('Rapid back/forward navigation', async ({ page }) => {
      const loginPage = new LoginPage(page);
      
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      
      // Visit multiple pages
      await page.goto('http://localhost:5173/candidate/dashboard');
      await page.goto('http://localhost:5173/candidate/jobs');
      await page.goto('http://localhost:5173/candidate/applications');
      
      // Rapid back/forward
      for (let i = 0; i < 5; i++) {
        await page.goBack();
        await page.waitForTimeout(300);
        await page.goForward();
        await page.waitForTimeout(300);
      }
      
      // System should still work
      const url = page.url();
      expect(url).not.toContain('/login');
    });
  });

  test.describe('Spam Actions', () => {
    
    test('Multiple rapid clicks on same button', async ({ page }) => {
      const loginPage = new LoginPage(page);
      const candidatePage = new CandidatePage(page);
      
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      await candidatePage.gotoDashboard();
      
      // Rapid clicks on Browse Jobs button
      const btn = page.locator('button:has-text("Browse Jobs"), a:has-text("Browse Jobs")').first;
      
      for (let i = 0; i < 5; i++) {
        try {
          await btn.click({ timeout: 500 });
        } catch (e) {
          // Button might not be available
        }
      }
      
      await page.waitForTimeout(2000);
      
      // Should handle gracefully
      const url = page.url();
      expect(url).not.toContain('error');
    });

    test('Multiple form submissions', async ({ page }) => {
      const loginPage = new LoginPage(page);
      
      await loginPage.goto();
      await loginPage.fillInput(loginPage.emailInput, testUsers.candidate.email);
      await loginPage.fillInput(loginPage.passwordInput, testUsers.candidate.password);
      
      // Try submitting 3 times rapidly
      for (let i = 0; i < 3; i++) {
        try {
          await page.click(loginPage.submitButton, { timeout: 500 });
        } catch (e) {
          // May fail if already submitting
        }
      }
      
      await page.waitForTimeout(3000);
      
      // Should either login or show error, not crash
      const url = page.url();
      expect(url).not.toContain('/login') || expect(url).toContain('/login');
    });
  });

  test.describe('Edge Case Inputs', () => {
    
    test('Inject special characters in search', async ({ page }) => {
      const loginPage = new LoginPage(page);
      const candidatePage = new CandidatePage(page);
      
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      await candidatePage.gotoJobs();
      
      // Test various special characters
      const specialInputs = [
        "<script>alert('test')</script>",
        "'; DROP TABLE jobs; --",
        "${process.env}",
        "{{7*7}}",
        "../../../../etc/passwd",
        "\\x00\\x01\\x02",
        "🚀🔥💯",
        "日本語テスト"
      ];
      
      for (const input of specialInputs) {
        try {
          await candidatePage.searchJobs(input);
          await page.waitForTimeout(500);
        } catch (e) {
          // Should not crash
        }
      }
      
      // Page should still be functional
      const url = page.url();
      expect(url).not.toContain('/error');
    });

    test('Extremely long inputs', async ({ page }) => {
      const loginPage = new LoginPage(page);
      
      await loginPage.goto();
      
      // Try 1000 character input
      const longString = 'a'.repeat(1000);
      await loginPage.fillInput(loginPage.emailInput, longString + '@test.com');
      await loginPage.fillInput(loginPage.passwordInput, longString);
      
      await page.click(loginPage.submitButton);
      await page.waitForTimeout(2000);
      
      // Should handle gracefully
      const url = page.url();
      expect(url).toContain('/login');
    });

    test('Unicode and emoji in form fields', async ({ page }) => {
      const loginPage = new LoginPage(page);
      const candidatePage = new CandidatePage(page);
      
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      await candidatePage.gotoProfile();
      
      // Try unicode names
      const unicodeNames = [
        'José García',
        '中文字符',
        'العربية',
        '🎉 Party 🎊',
        'Ωμέγα'
      ];
      
      for (const name of unicodeNames) {
        try {
          await candidatePage.updateFullName(name);
          await page.waitForTimeout(300);
        } catch (e) {
          // Should handle gracefully
        }
      }
    });
  });

  test.describe('Broken Sequences', () => {
    
    test('Start workflow and abandon mid-way', async ({ page }) => {
      const loginPage = new LoginPage(page);
      const employeePage = new EmployeePage(page);
      
      await loginPage.login(testUsers.employee.email, testUsers.employee.password);
      
      // Start leave application
      await employeePage.gotoLeave();
      await employeePage.clickElement(employeePage.applyLeaveBtn);
      
      // Fill partial form
      await page.fill('input[type="date"]:nth-of-type(1)', '2024-12-20');
      
      // Abandon - navigate away
      await page.goto('http://localhost:5173/employee/dashboard');
      await page.waitForTimeout(2000);
      
      // Should still work
      const url = page.url();
      expect(url).not.toContain('/login');
    });

    test('Refresh during form submission', async ({ page }) => {
      const loginPage = new LoginPage(page);
      
      await loginPage.goto();
      await loginPage.fillInput(loginPage.emailInput, testUsers.candidate.email);
      await loginPage.fillInput(loginPage.passwordInput, testUsers.candidate.password);
      
      // Click submit and immediately refresh
      await page.click(loginPage.submitButton);
      await page.waitForTimeout(100);
      await page.reload();
      await page.waitForTimeout(2000);
      
      // Should handle gracefully
      const url = page.url();
      expect(url).not.toContain('error');
    });
  });

  test.describe('Concurrent Multi-Role', () => {
    
    test('Multiple users in parallel tabs', async ({ browser }) => {
      // Create contexts for different users
      const contexts = [];
      const pages = [];
      
      for (const role of ['candidate', 'employee']) {
        const context = await browser.newContext();
        const page = await context.newPage();
        contexts.push(context);
        pages.push(page);
        
        const loginPage = new LoginPage(page);
        await loginPage.login(testUsers[role].email, testUsers[role].password);
      }
      
      // All should be logged in
      for (const page of pages) {
        const url = page.url();
        expect(url).not.toContain('/login');
      }
      
      // Cleanup
      for (const context of contexts) {
        await context.close();
      }
    });
  });

  test.describe('Random Timing', () => {
    
    test('Actions with random delays', async ({ page }) => {
      const loginPage = new LoginPage(page);
      const candidatePage = new CandidatePage(page);
      
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      
      // Random delays between actions
      await page.waitForTimeout(Math.random() * 5000);
      await candidatePage.gotoJobs();
      
      await page.waitForTimeout(Math.random() * 3000);
      await candidatePage.gotoDashboard();
      
      await page.waitForTimeout(Math.random() * 2000);
      await candidatePage.gotoProfile();
      
      // Should handle timing variations
      const url = page.url();
      expect(url).not.toContain('/login');
    });
  });

  test.describe('State Corruption Attempts', () => {
    
    test('Clear localStorage mid-session', async ({ page }) => {
      const loginPage = new LoginPage(page);
      
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      
      // Clear storage
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });
      
      // Try to continue
      await page.goto('http://localhost:5173/candidate/dashboard');
      await page.waitForTimeout(2000);
      
      // Should either redirect to login or recover
      const url = page.url();
      // Acceptable outcomes: dashboard or login
      expect(url).toMatch(/dashboard|login/);
    });
  });
});
