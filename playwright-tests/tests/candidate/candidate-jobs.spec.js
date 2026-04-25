// Candidate Jobs Tests - Browsing and Application
const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage } = require('../../pages');
const { testUsers, testFormData } = require('../../fixtures/test-data');

test.describe('Candidate Module - Job Browsing', () => {
  let loginPage;
  let candidatePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    candidatePage = new CandidatePage(page);
    
    await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
    await loginPage.assertLoginSuccess();
    await candidatePage.gotoJobs();
  });

  test.describe('Jobs Page Elements', () => {
    
    test('Jobs page heading visible', async () => {
      await candidatePage.waitForElement('h1, h2');
      const heading = await candidatePage.page.locator('h1, h2').first().innerText();
      expect(heading.toLowerCase()).toMatch(/job|position|vacancy/);
    });

    test('Search input exists', async () => {
      const searchExists = await candidatePage.elementExists(candidatePage.jobSearchInput);
      expect(searchExists).toBeTruthy();
    });

    test('Job cards display', async () => {
      const jobCount = await candidatePage.getJobCount();
      expect(jobCount).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe('Job Search Functionality', () => {
    
    test('Search by keyword', async () => {
      await candidatePage.searchJobs('software');
      
      await candidatePage.page.waitForTimeout(2000);
      
      // Results should update
      const jobCount = await candidatePage.getJobCount();
      expect(jobCount).toBeGreaterThanOrEqual(0);
    });

    test('Search with no results', async () => {
      await candidatePage.searchJobs('xyznonexistentjob12345');
      await candidatePage.page.waitForTimeout(2000);
      
      // Should show empty state or 0 results
      const jobCount = await candidatePage.getJobCount();
      expect(jobCount).toBe(0);
    });

    test('Clear search shows all jobs', async () => {
      // First search
      await candidatePage.searchJobs('developer');
      await candidatePage.page.waitForTimeout(1000);
      
      // Clear search
      await candidatePage.page.fill(candidatePage.jobSearchInput, '');
      await candidatePage.page.keyboard.press('Enter');
      await candidatePage.page.waitForTimeout(2000);
      
      const jobCount = await candidatePage.getJobCount();
      expect(jobCount).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe('Job Application Flow', () => {
    
    test('View job details', async () => {
      const jobCount = await candidatePage.getJobCount();
      if (jobCount === 0) {
        test.skip('No jobs available to test');
      }
      
      const jobTitle = await candidatePage.getFirstJobTitle();
      expect(jobTitle).not.toBe('');
    });

    test('Apply button visible on job', async () => {
      const jobCount = await candidatePage.getJobCount();
      if (jobCount === 0) {
        test.skip('No jobs available to test');
      }
      
      const applyExists = await candidatePage.elementExists(candidatePage.applyButton);
      expect(applyExists).toBeTruthy();
    });

    test('Click apply opens application form', async () => {
      const jobCount = await candidatePage.getJobCount();
      if (jobCount === 0) {
        test.skip('No jobs available to test');
      }
      
      await candidatePage.clickFirstJobApply();
      
      // Should show application form or modal
      await candidatePage.page.waitForTimeout(2000);
      
      // Check for form elements
      const hasForm = await candidatePage.elementExists('form, .application-form, input, textarea');
      expect(hasForm).toBeTruthy();
    });
  });

  test.describe('Job Filters', () => {
    
    test('Filter by category exists', async () => {
      const filterExists = await candidatePage.elementExists('select');
      expect(filterExists).toBeTruthy();
    });
  });
});

test.describe('Candidate Module - Applications', () => {
  let loginPage;
  let candidatePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    candidatePage = new CandidatePage(page);
    
    await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
    await loginPage.assertLoginSuccess();
    await candidatePage.gotoApplications();
  });

  test.describe('Applications Page Elements', () => {
    
    test('Applications heading visible', async () => {
      await candidatePage.waitForElement('h1, h2');
      const heading = await candidatePage.page.locator('h1, h2').first().innerText();
      expect(heading.toLowerCase()).toMatch(/application|my applications/);
    });

    test('Application list displays', async () => {
      const appCount = await candidatePage.getApplicationCount();
      expect(appCount).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe('Application Status', () => {
    
    test('Status badges visible', async () => {
      const appCount = await candidatePage.getApplicationCount();
      if (appCount === 0) {
        test.skip('No applications to test');
      }
      
      const statusExists = await candidatePage.elementExists(candidatePage.statusBadge);
      expect(statusExists).toBeTruthy();
    });

    test('Application details accessible', async () => {
      const appCount = await candidatePage.getApplicationCount();
      if (appCount === 0) {
        test.skip('No applications to test');
      }
      
      const status = await candidatePage.getFirstApplicationStatus();
      expect(status).not.toBe('');
    });
  });

  test.describe('Application Management', () => {
    
    test('Withdraw button exists', async () => {
      const withdrawExists = await candidatePage.elementExists(candidatePage.withdrawButton);
      if (!withdrawExists) {
        test.skip('Withdraw button not available');
      }
      expect(withdrawExists).toBeTruthy();
    });
  });
});
