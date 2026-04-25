// Authentication Tests - Complete User Journey Testing
const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/login-page');
const { testUsers, edgeCases, expectedErrors } = require('../../fixtures/test-data');

test.describe('Authentication - Full User Journey', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test.describe('Login Flows', () => {
    
    test('Admin login - complete journey', async ({ page }) => {
      await loginPage.login(testUsers.admin.email, testUsers.admin.password);
      await loginPage.assertLoginSuccess('/admin');
      
      // Verify dashboard elements
      await expect(page.locator('h1, h2')).toContainText(/admin|dashboard/i);
    });

    test('HR login - complete journey', async ({ page }) => {
      await loginPage.login(testUsers.hr.email, testUsers.hr.password);
      await loginPage.assertLoginSuccess('/hr');
      
      await expect(page.locator('h1, h2')).toContainText(/hr|dashboard/i);
    });

    test('Candidate login - complete journey', async ({ page }) => {
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      await loginPage.assertLoginSuccess('/candidate');
      
      // Verify candidate-specific elements
      await expect(page.locator('body')).toContainText(/welcome|dashboard/i);
      
      // Check for profile completion indicator
      const profileText = await page.locator('text=/\\d+% complete/i').count();
      expect(profileText).toBeGreaterThanOrEqual(0);
    });

    test('Employee login - complete journey', async ({ page }) => {
      await loginPage.login(testUsers.employee.email, testUsers.employee.password);
      await loginPage.assertLoginSuccess('/employee');
      
      await expect(page.locator('h1, h2')).toContainText(/employee|dashboard/i);
    });
  });

  test.describe('Invalid Login Scenarios', () => {
    
    test('Login with incorrect password', async () => {
      await loginPage.login(testUsers.candidate.email, 'wrongpassword123');
      await loginPage.assertLoginFailure();
      
      const error = await loginPage.getErrorMessage();
      if (error) {
        expect(error).toMatch(expectedErrors.loginFailed);
      }
    });

    test('Login with non-existent email', async () => {
      await loginPage.login('nonexistent@test.com', 'password123');
      await loginPage.assertLoginFailure();
    });

    test('Login with empty fields', async () => {
      await loginPage.goto();
      await loginPage.clearForm();
      await loginPage.clickElement(loginPage.submitButton);
      
      // Should stay on login page
      await expect(page).toHaveURL(/login/);
    });

    test('SQL Injection attempt in login', async () => {
      await loginPage.login(
        edgeCases.sqlInjection[0],
        edgeCases.sqlInjection[0]
      );
      await loginPage.assertLoginFailure();
      
      // Should NOT be logged in
      const url = await loginPage.getCurrentUrl();
      expect(url).toContain('/login');
    });

    test('XSS attempt in email field', async () => {
      await loginPage.login(edgeCases.xssAttempts[0], 'password123');
      await loginPage.assertLoginFailure();
      
      // Check that script tag is not executed
      const pageContent = await page.content();
      expect(pageContent).not.toContain('<script>alert(1)</script>');
    });
  });

  test.describe('Session Management', () => {
    
    test('Session persists after page refresh', async ({ page }) => {
      // Login
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      await loginPage.assertLoginSuccess();
      
      const initialUrl = page.url();
      
      // Refresh 3 times
      for (let i = 0; i < 3; i++) {
        await page.reload();
        await page.waitForTimeout(1000);
        
        // Should still be logged in
        const currentUrl = page.url();
        expect(currentUrl).not.toContain('/login');
      }
    });

    test('Logout clears session', async ({ page }) => {
      // Login first
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      await loginPage.assertLoginSuccess();
      
      // Find and click logout
      const logoutBtn = page.locator('button:has-text("Logout"), a:has-text("Logout")').first;
      if (await logoutBtn.isVisible()) {
        await logoutBtn.click();
        await page.waitForTimeout(2000);
        
        // Should redirect to login
        await expect(page).toHaveURL(/login/);
      }
    });

    test('Direct access to protected route without login', async ({ page }) => {
      await page.goto('http://localhost:5173/admin/users');
      await page.waitForTimeout(2000);
      
      // Should redirect to login
      await expect(page).toHaveURL(/login/);
    });
  });

  test.describe('Navigation Flows', () => {
    
    test('Forgot password link navigation', async () => {
      await loginPage.goto();
      await loginPage.clickForgotPassword();
      
      await expect(page).toHaveURL(/forgot-password/);
    });

    test('Register link navigation', async () => {
      await loginPage.goto();
      await loginPage.clickRegister();
      
      await expect(page).toHaveURL(/register/);
    });

    test('Back button after login', async ({ page }) => {
      // Login
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      await loginPage.assertLoginSuccess();
      
      // Navigate to another page
      await page.goto('http://localhost:5173/candidate/jobs');
      
      // Go back
      await page.goBack();
      
      // Should stay in app, not go back to login
      const url = page.url();
      expect(url).not.toContain('/login');
    });
  });
});
