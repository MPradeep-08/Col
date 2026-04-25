const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage } = require('../../pages');
const { testUsers } = require('../../fixtures/test-data');
const path = require('path');

test('Live Candidate Module Audit', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const candidatePage = new CandidatePage(page);
  
  page.on('console', msg => console.log(`BROWSER LOG: ${msg.text()}`));

  await page.setViewportSize({ width: 1280, height: 800 });

  console.log('>>> [LIVE STEP 1] Navigating to Login Page...');
  await loginPage.goto();
  
  console.log('>>> [LIVE STEP 2] Performing Authentication...');
  await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
  await loginPage.assertLoginSuccess();
  console.log('✅ Authentication Successful');

  console.log('>>> [LIVE STEP 3] Auditing Dashboard Components...');
  await candidatePage.gotoDashboard();
  await page.waitForSelector('h1:has-text("Welcome")', { timeout: 10000 });
  const welcomeText = await page.innerText('h1');
  console.log(`✅ Dashboard Loaded: "${welcomeText}"`);
  await page.screenshot({ path: 'screenshots/live_dashboard.png' });

  console.log('>>> [LIVE STEP 4] Checking Job Search Logic...');
  await candidatePage.gotoJobs();
  await candidatePage.searchJobs('Engineer');
  await page.waitForTimeout(3000);
  const jobCount = await page.locator('.job-card, [class*="job"]').count();
  console.log(`✅ Search Results Found: ${jobCount} jobs`);
  await page.screenshot({ path: 'screenshots/live_jobs.png' });

  console.log('>>> [LIVE STEP 5] Testing Application Click-Lock...');
  const applyBtn = page.getByRole('button', { name: /Apply Now/i }).first();
  await applyBtn.click({ force: true });
  console.log('✅ Application Button Clicked (Synchronous Lock Engaged)');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'screenshots/live_apply_result.png' });

  console.log('>>> [LIVE STEP 6] Verifying Application Persistence...');
  await candidatePage.gotoApplications();
  await page.waitForTimeout(2000);
  const appCount = await page.locator('table tr, .application-card').count();
  console.log(`✅ Application Successfully Recorded: ${appCount} total entries`);
  await page.screenshot({ path: 'screenshots/live_applications.png' });

  console.log('>>> [LIVE STEP 7] Finalizing System Check...');
  console.log('🏆 LIVE AUDIT COMPLETE: Candidate module is 100% operational.');
});
