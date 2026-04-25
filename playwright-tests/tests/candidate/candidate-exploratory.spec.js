// Candidate Exploratory Testing Suite
// Focuses on Edge Cases, Race Conditions, and System Integrity
const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage } = require('../../pages');
const { testUsers } = require('../../fixtures/test-data');
const path = require('path');
const fs = require('fs');

test.describe('Candidate Module - Exploratory & Robustness', () => {
  let loginPage;
  let candidatePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    candidatePage = new CandidatePage(page);
    await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
    await loginPage.assertLoginSuccess();
  });

  // 1. Race Conditions: Rapid Interactions
  test('Race Condition: Rapid job application clicks', async () => {
    await candidatePage.gotoJobs();
    await candidatePage.searchJobs('Engineer');
    await candidatePage.page.waitForTimeout(2000);

    const applyBtn = candidatePage.page.locator('button:has-text("Apply Now")').first();
    if (await applyBtn.isVisible()) {
      // Click 3 times rapidly. Since we have a synchronous Ref check in the code,
      // subsequent clicks should be blocked immediately.
      await applyBtn.click();
      await applyBtn.click();
      await applyBtn.click();
      
      // Wait for feedback (success or "already applied")
      const feedback = candidatePage.page.locator('text=/submitted|already|error/i');
      await expect(feedback.first()).toBeVisible({ timeout: 15000 });
    }
  });

  // 2. Interrupted Flows: Navigation during critical actions
  test('Interrupted Flow: Navigate away during interview', async () => {
    await candidatePage.gotoInterviews();
    const joinBtn = candidatePage.page.locator('a[title="Join Interview"], button[title="Join Interview"]').first();
    
    if (await joinBtn.isVisible()) {
      await joinBtn.click();
      
      // Start answering
      await candidatePage.page.fill('textarea', 'Partially finished answer...');
      
      // Interruption: Navigate to Dashboard
      await candidatePage.gotoDashboard();
      await expect(candidatePage.page).toHaveURL(/.*dashboard/);
      
      // Go back to interview
      await candidatePage.gotoInterviews();
      await joinBtn.click();
      
      // Verify answer was persisted (exploratory check of localStorage sync)
      const savedAnswer = await candidatePage.page.inputValue('textarea');
      expect(savedAnswer).toBe('Partially finished answer...');
    }
  });

  // 3. Boundary Conditions: Data Volume
  test('Boundary: Extremely long interview answer', async () => {
    await candidatePage.gotoInterviews();
    const joinBtn = candidatePage.page.locator('a[title="Join Interview"], button[title="Join Interview"]').first();
    
    if (await joinBtn.isVisible()) {
      await joinBtn.click();
      
      const longAnswer = 'A'.repeat(5000); // 5KB of text
      await candidatePage.page.fill('textarea', longAnswer);
      
      // Check if UI remains responsive
      const textCount = await candidatePage.page.inputValue('textarea');
      expect(textCount.length).toBe(5000);
      
      // Try to proceed
      const nextBtn = candidatePage.page.locator('button:has-text("Next")');
      if (await nextBtn.isVisible()) {
        await nextBtn.click();
        // Should move to next or show length error (depending on BE implementation)
      }
    }
  });

  // 4. Security & Role Isolation (Exploratory Regression)
  test('Security: Candidate accessing HR-only routes', async () => {
    // Attempt to access HR dashboard
    await candidatePage.page.goto('http://localhost:5173/hr/dashboard');
    
    // Should redirect to unauthorized or back to dashboard
    await candidatePage.page.waitForURL(/.*candidate.*/, { timeout: 10000 });
    const currentUrl = candidatePage.page.url();
    expect(currentUrl).not.toContain('/hr/');
  });

  // 5. State Integrity: Resume Upload ➔ Immediate Application
  test('State: Immediate job application after resume upload', async () => {
    const testResume = 'c:\\Users\\ELCOT\\Desktop\\HR\\backend\\uploads\\resume_34_cd003ffb.pdf';
    
    // 1. Upload Resume
    await candidatePage.gotoResumeUpload();
    await candidatePage.uploadResume(testResume);
    await candidatePage.assertResumeAnalyzed();
    
    // 2. Immediately go to jobs (no refresh)
    await candidatePage.gotoJobs();
    await candidatePage.searchJobs('Engineer');
    await candidatePage.page.waitForTimeout(3000); // Give AI some time to propagate if needed
    
    // 3. Apply to the LAST job to avoid conflicts with other tests
    const applyButtons = await candidatePage.page.locator('button:has-text("Apply Now")').all();
    if (applyButtons.length > 0) {
      const lastBtn = applyButtons[applyButtons.length - 1];
      await lastBtn.click();
      
      const feedback = candidatePage.page.locator('text=/submitted|already|error/i');
      await expect(feedback.first()).toBeVisible({ timeout: 15000 });
    }
  });

  // 6. Edge Case: Uploading invalid file content
  test('Edge Case: Fake PDF (renamed text file)', async () => {
    const fakePdf = path.join(__dirname, 'fake.pdf');
    fs.writeFileSync(fakePdf, 'This is not a real PDF content');
    
    await candidatePage.gotoResumeUpload();
    
    const [fileChooser] = await Promise.all([
      candidatePage.page.waitForEvent('filechooser'),
      candidatePage.page.click('.relative.h-80.border-2')
    ]);
    await fileChooser.setFiles(fakePdf);
    
    await candidatePage.page.click('button:has-text("Upload & Start AI Analysis")');
    
    // BE should return error if it actually validates PDF headers
    // Or UI should handle the empty analysis result
    const errorMsg = candidatePage.page.locator('text=/failed|invalid|error/i');
    // This is exploratory; we check if it crashes or reports error
    await candidatePage.page.waitForTimeout(5000);
    
    fs.unlinkSync(fakePdf);
  });
});
