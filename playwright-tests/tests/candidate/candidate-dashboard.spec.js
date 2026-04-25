// Candidate Dashboard Tests - Complete User Journey
const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage } = require('../../pages');
const { testUsers } = require('../../fixtures/test-data');

test.describe('Candidate Module - Dashboard', () => {
  let loginPage;
  let candidatePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    candidatePage = new CandidatePage(page);
    
    // Login as candidate before each test
    await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
    await loginPage.assertLoginSuccess();
  });

  test.describe('Dashboard Elements', () => {
    
    test('Welcome message displays correctly', async () => {
      await candidatePage.gotoDashboard();
      
      const welcomeText = await candidatePage.getWelcomeMessage();
      expect(welcomeText.toLowerCase()).toContain('welcome');
    });

    test('Profile completion percentage shows', async () => {
      await candidatePage.gotoDashboard();
      
      const percentage = await candidatePage.getProfileCompletionPercentage();
      expect(percentage).not.toBeNull();
      expect(percentage).toBeGreaterThanOrEqual(0);
      expect(percentage).toBeLessThanOrEqual(100);
    });

    test('3x more likely info text visible', async () => {
      await candidatePage.gotoDashboard();
      
      const infoVisible = await candidatePage.elementExists(candidatePage.infoText3x);
      expect(infoVisible).toBeTruthy();
    });

    test('Complete Profile button exists and clickable', async () => {
      await candidatePage.gotoDashboard();
      
      await candidatePage.clickCompleteProfile();
      
      // Should navigate to profile/settings page
      const url = await candidatePage.getCurrentUrl();
      expect(url).toMatch(/profile|settings/);
    });

    test('Browse Jobs button exists and clickable', async () => {
      await candidatePage.gotoDashboard();
      
      await candidatePage.clickBrowseJobs();
      
      // Should navigate to jobs page
      await expect(candidatePage.page).toHaveURL(/jobs/);
    });

    test('Active Applications section visible', async () => {
      await candidatePage.gotoDashboard();
      
      const sectionVisible = await candidatePage.elementExists(candidatePage.activeApplicationsHeading);
      expect(sectionVisible).toBeTruthy();
    });

    test('View All link navigates to applications', async () => {
      await candidatePage.gotoDashboard();
      
      await candidatePage.clickViewAllApplications();
      
      await expect(candidatePage.page).toHaveURL(/applications/);
    });
  });

  test.describe('Navigation Menu', () => {
    
    test('All navigation links accessible', async ({ page }) => {
      await candidatePage.gotoDashboard();
      
      // Get all navigation links
      const navLinks = await page.locator('nav a, .sidebar a, header a').all();
      expect(navLinks.length).toBeGreaterThan(0);
      
      // Test first few links
      for (const link of navLinks.slice(0, 3)) {
        const href = await link.getAttribute('href');
        if (href && !href.startsWith('http')) {
          await link.click();
          await page.waitForTimeout(1500);
          
          // Should not redirect to login
          const url = page.url();
          expect(url).not.toContain('/login');
          
          // Go back to dashboard
          await candidatePage.gotoDashboard();
        }
      }
    });

    test('Logout functionality', async ({ page }) => {
      await candidatePage.gotoDashboard();
      
      await candidatePage.clickLogout();
      
      // Should redirect to login
      await expect(page).toHaveURL(/login/);
    });

    test('Notification bell visible', async () => {
      await candidatePage.gotoDashboard();
      
      const bellVisible = await candidatePage.isNotificationBellVisible();
      expect(bellVisible).toBeTruthy();
    });
  });

  test.describe('Session Persistence', () => {
    
    test('Session survives page refresh', async ({ page }) => {
      await candidatePage.gotoDashboard();
      
      await candidatePage.testSessionPersistence();
      
      // After 3 refreshes, still on dashboard
      const url = page.url();
      expect(url).toContain('/candidate');
    });

    test('Session survives tab switch', async ({ context }) => {
      await candidatePage.gotoDashboard();
      
      // Open new tab
      const newPage = await context.newPage();
      await newPage.goto('http://localhost:5173/candidate/jobs');
      await newPage.waitForTimeout(2000);
      
      // Should be logged in on new tab
      const url = newPage.url();
      expect(url).not.toContain('/login');
    });
  });

  test.describe('Responsive Design', () => {
    
    test('Dashboard renders on desktop', async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await candidatePage.gotoDashboard();
      
      const welcomeVisible = await candidatePage.elementExists(candidatePage.welcomeMessage);
      expect(welcomeVisible).toBeTruthy();
    });

    test('Dashboard renders on tablet', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await candidatePage.gotoDashboard();
      
      const welcomeVisible = await candidatePage.elementExists(candidatePage.welcomeMessage);
      expect(welcomeVisible).toBeTruthy();
    });

    test('Dashboard renders on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await candidatePage.gotoDashboard();
      
      const welcomeVisible = await candidatePage.elementExists(candidatePage.welcomeMessage);
      expect(welcomeVisible).toBeTruthy();
    });
  });
});
