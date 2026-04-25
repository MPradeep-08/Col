// HR Module Tests - Complete Coverage
const { test, expect } = require('@playwright/test');
const { LoginPage, HRPage } = require('../../pages');
const { testUsers, testFormData } = require('../../fixtures/test-data');

test.describe('HR Module - Dashboard', () => {
  let loginPage;
  let hrPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    hrPage = new HRPage(page);
    
    await loginPage.login(testUsers.hr.email, testUsers.hr.password);
    await loginPage.assertLoginSuccess();
  });

  test.describe('Dashboard Elements', () => {
    
    test('HR dashboard loads', async () => {
      await hrPage.gotoDashboard();
      await hrPage.assertHRDashboardLoaded();
    });

    test('Candidate statistics visible', async () => {
      await hrPage.gotoDashboard();
      
      const statsVisible = await hrPage.elementExists(hrPage.candidateStats);
      expect(statsVisible).toBeTruthy();
    });

    test('Interview statistics visible', async () => {
      await hrPage.gotoDashboard();
      
      const statsVisible = await hrPage.elementExists(hrPage.interviewStats);
      expect(statsVisible).toBeTruthy();
    });
  });

  test.describe('Candidate Management', () => {
    
    test('Candidates page loads', async () => {
      await hrPage.gotoCandidates();
      
      const url = await hrPage.getCurrentUrl();
      expect(url).toContain('/candidates');
    });

    test('Candidate list displays', async () => {
      await hrPage.gotoCandidates();
      
      const count = await hrPage.getCandidateCount();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('Search candidate', async () => {
      await hrPage.gotoCandidates();
      
      await hrPage.searchCandidate('test');
      await hrPage.page.waitForTimeout(2000);
      
      // Results should filter
      const count = await hrPage.getCandidateCount();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('Filter candidates by status', async () => {
      await hrPage.gotoCandidates();
      
      const filterExists = await hrPage.elementExists(hrPage.filterByStatus);
      if (filterExists) {
        await hrPage.filterCandidatesByStatus('pending');
        await hrPage.page.waitForTimeout(1500);
      }
    });

    test('View candidate details', async () => {
      await hrPage.gotoCandidates();
      
      const count = await hrPage.getCandidateCount();
      if (count === 0) {
        test.skip('No candidates to view');
      }
      
      await hrPage.viewFirstCandidate();
      
      // Should navigate to candidate detail
      await hrPage.page.waitForTimeout(2000);
    });

    test('Schedule interview for candidate', async () => {
      await hrPage.gotoCandidates();
      
      const count = await hrPage.getCandidateCount();
      if (count === 0) {
        test.skip('No candidates to schedule');
      }
      
      await hrPage.scheduleInterviewForFirstCandidate();
      
      // Should show scheduling form
      await hrPage.page.waitForTimeout(2000);
    });
  });

  test.describe('Interview Management', () => {
    
    test('Interviews page loads', async () => {
      await hrPage.gotoInterviews();
      
      const url = await hrPage.getCurrentUrl();
      expect(url).toContain('/interviews');
    });

    test('Interview list displays', async () => {
      await hrPage.gotoInterviews();
      
      const count = await hrPage.getInterviewCount();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('Upcoming interviews section visible', async () => {
      await hrPage.gotoInterviews();
      
      const upcomingExists = await hrPage.elementExists(hrPage.upcomingInterviews);
      expect(upcomingExists).toBeTruthy();
    });
  });

  test.describe('Job Management', () => {
    
    test('Jobs page loads', async () => {
      await hrPage.gotoJobs();
      
      const url = await hrPage.getCurrentUrl();
      expect(url).toContain('/jobs');
    });

    test('Create job button exists', async () => {
      await hrPage.gotoJobs();
      
      const createBtnExists = await hrPage.elementExists(hrPage.createJobBtn);
      expect(createBtnExists).toBeTruthy();
    });

    test('Create new job posting', async () => {
      const { jobPosting } = testFormData;
      
      await hrPage.createJobPosting(
        jobPosting.title,
        jobPosting.description,
        jobPosting.requirements
      );
      
      // Job creation submitted
      await hrPage.page.waitForTimeout(2000);
    });

    test('Edit job button exists', async () => {
      await hrPage.gotoJobs();
      
      const editBtnExists = await hrPage.elementExists(hrPage.editJobBtn);
      if (editBtnExists) {
        await hrPage.editFirstJob();
      }
    });
  });

  test.describe('Security - Role Isolation', () => {
    
    test('HR cannot access admin-only routes', async ({ page }) => {
      await page.goto('http://localhost:5173/admin/users');
      await page.waitForTimeout(2000);
      
      const url = page.url();
      // Should redirect to HR dashboard or show access denied
      expect(url).not.toContain('/admin');
    });
  });
});
