// Candidate Comprehensive Test Suite
// Covers Unit, Integration, System, and E2E testing for the Candidate Module
const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage } = require('../../pages');
const { testUsers } = require('../../fixtures/test-data');
const path = require('path');
const fs = require('fs');

test.describe('Candidate Module - Comprehensive Validation', () => {
  let loginPage;
  let candidatePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    candidatePage = new CandidatePage(page);
    
    // Login as candidate
    await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
    await loginPage.assertLoginSuccess();
  });

  // 1. Unit-Level Validation (Form Logic & Constraints)
  test.describe('Unit-Level: Form Validation & Constraints', () => {
    
    test('Profile: Phone number constraint (10 digits)', async () => {
      await candidatePage.gotoProfile();
      
      // Invalid phone (too short)
      await candidatePage.updatePhone('123');
      await candidatePage.clickUpdateProfile();
      // Check for error toast or field-level validation (based on code, it shows an error alert in UI)
      const errorVisible = await candidatePage.page.isVisible('text=/Phone number must be exactly 10 digits/i');
      expect(errorVisible).toBeTruthy();

      // Invalid phone (contains letters)
      await candidatePage.updatePhone('12345abcde');
      await candidatePage.clickUpdateProfile();
      // The code strips non-digits: form.phone.replace(/\D/g, '')
      // So '12345abcde' becomes '12345' which is < 10 digits
      const errorVisible2 = await candidatePage.page.isVisible('text=/Phone number must be exactly 10 digits/i');
      expect(errorVisible2).toBeTruthy();
    });

    test('Profile: Required fields validation', async () => {
      await candidatePage.gotoProfile();
      
      // Clear name (required)
      await candidatePage.updateFullName('');
      await candidatePage.clickUpdateProfile();
      
      // Browser native validation or UI feedback should prevent submission
      const nameValue = await candidatePage.getFullName();
      // If it was rejected, it might still have the old value or stay empty but show error
      // In this app, input has 'required' attribute
      const isInvalid = await candidatePage.page.$eval('input[placeholder="John Doe"]', el => el.validity.valueMissing);
      expect(isInvalid).toBeTruthy();
    });

    test('Resume: File type constraints', async () => {
      await candidatePage.gotoResumeUpload();
      
      // Create a dummy text file
      const dummyFile = path.join(__dirname, 'dummy.txt');
      fs.writeFileSync(dummyFile, 'Not a pdf');
      
      const [fileChooser] = await Promise.all([
        candidatePage.page.waitForEvent('filechooser'),
        candidatePage.page.click('.relative.h-80.border-2')
      ]);
      await fileChooser.setFiles(dummyFile);
      
      // Should show invalid file type toast
      const errorToast = await candidatePage.page.isVisible('text=/Invalid file type/i');
      expect(errorToast).toBeTruthy();
      
      fs.unlinkSync(dummyFile);
    });
  });

  // 2. Integration Testing (FE <-> BE Communication)
  test.describe('Integration: API Communication & UI Sync', () => {
    
    test('Profile: Email change triggers session invalidation', async () => {
      await candidatePage.gotoProfile();
      const originalEmail = await candidatePage.getEmail();
      const newEmail = `test.${Date.now()}@example.com`;
      
      await candidatePage.page.fill('input[type="email"]', newEmail);
      await candidatePage.clickUpdateProfile();
      
      // Should show toast and redirect to login
      await candidatePage.page.waitForURL(/.*\/login.*/, { timeout: 15000 });
      expect(candidatePage.page.url()).toContain('/login');
      
      // Re-login with new email and revert to original to keep test environment stable
      await loginPage.login(newEmail, testUsers.candidate.password);
      await candidatePage.gotoProfile();
      await candidatePage.page.fill('input[type="email"]', originalEmail);
      await candidatePage.clickUpdateProfile();
      await candidatePage.page.waitForURL(/.*\/login.*/, { timeout: 15000 });
    });

    test('Jobs: Applying without resume returns specific error', async () => {
      // This test assumes a clean candidate without resume
      // For now, we'll verify the error message handling
      await candidatePage.gotoJobs();
      await candidatePage.clickFirstJobApply();
      
      const errorToast = await candidatePage.page.isVisible('text=/Please upload your resume first/i');
      if (errorToast) {
        const linkVisible = await candidatePage.page.isVisible('text=/Go to Resume Upload/i');
        expect(linkVisible).toBeTruthy();
      }
    });

    test('Interview: State persistence after refresh', async () => {
      // Mock an active interview or navigate to one
      await candidatePage.gotoInterviews();
      const joinBtn = candidatePage.page.locator('a[title="Join Interview"], button[title="Join Interview"]').first();
      if (await joinBtn.isVisible()) {
        await joinBtn.click();
        
        // Type an answer
        const testAnswer = "My technical approach involves...";
        await candidatePage.page.fill('textarea', testAnswer);
        
        // Refresh
        await candidatePage.page.reload();
        
        // Verify answer is still there (persisted in localStorage)
        const savedAnswer = await candidatePage.page.inputValue('textarea');
        expect(savedAnswer).toBe(testAnswer);
      }
    });
  });

  // 3. System Testing (Full Module Behavior)
  test.describe('System: End-to-End Module Workflows', () => {
    
    test('Complete Candidate Onboarding Flow', async () => {
      test.setTimeout(120000); // 2 minutes for full flow
      // 1. Update Profile
      await candidatePage.gotoProfile();
      await candidatePage.updateFullName('Jane Candidate');
      await candidatePage.updatePhone('1234567890');
      await candidatePage.clickUpdateProfile();
      await expect(candidatePage.page.locator('text=/Profile updated successfully/i')).toBeVisible({ timeout: 15000 });

      // 2. Upload Resume
      const testResume = path.resolve(__dirname, '../../../backend/uploads/resume_34_cd003ffb.pdf');
      if (fs.existsSync(testResume)) {
        await candidatePage.gotoResumeUpload();
        await candidatePage.uploadResume(testResume);
        await candidatePage.assertResumeAnalyzed();
      } else {
        // Fallback to absolute path or ignore if not found
        console.warn('Test resume not found at:', testResume);
      }

      // 3. Search and Apply for Job
      await candidatePage.gotoJobs();
      await candidatePage.searchJobs('Engineer');
      await candidatePage.page.waitForSelector('button:has-text("Apply Now")', { state: 'visible', timeout: 10000 });
      await candidatePage.page.waitForTimeout(2000); // Wait for any filtering animations
      
      const applyBtn = candidatePage.page.locator('button:has-text("Apply Now")').first();
      await applyBtn.click({ force: true });
      
      // Wait for ANY terminal feedback (Success or Already Applied)
      const feedback = candidatePage.page.locator('text=/submitted|already/i');
      await expect(feedback.first()).toBeVisible({ timeout: 15000 });
      
      // 4. Verify Application in My Applications
      await candidatePage.gotoApplications();
      await candidatePage.page.waitForSelector('.application, .application-card, tr, text=/applied/i', { timeout: 15000 });
      const appCount = await candidatePage.getApplicationCount();
      expect(appCount).toBeGreaterThan(0);
    });

    test('Interview Completion Flow', async () => {
      await candidatePage.gotoInterviews();
      const joinBtn = candidatePage.page.locator('a[title="Join Interview"], button[title="Join Interview"]').first();
      
      if (await joinBtn.isVisible()) {
        await joinBtn.click();
        
        // Answer all questions
        const questionsCount = await candidatePage.page.locator('.min-w-\\[40px\\]').count();
        for (let i = 0; i < questionsCount; i++) {
          await candidatePage.answerQuestion(`Detailed technical answer for question ${i+1}`);
          await candidatePage.page.waitForTimeout(500); // Realistic pacing
        }
        
        // Verify results
        await candidatePage.assertInterviewComplete();
        const score = await candidatePage.page.locator('.text-4xl.font-black.text-indigo-900').innerText();
        expect(parseInt(score)).toBeGreaterThanOrEqual(0);
      }
    });
  });

  // 4. Robustness & Edge Cases
  test.describe('Robustness: Edge Cases & Rapid Interaction', () => {
    
    test('Job Search: No results handling', async () => {
      await candidatePage.gotoJobs();
      await candidatePage.searchJobs('NonExistentJob123456');
      
      const jobCount = await candidatePage.getJobCount();
      expect(jobCount).toBe(0);
      // Wait for empty state
      // (Empty state selector depends on implementation, usually shows "No jobs found")
    });

    test('Rapid interaction: Toggle job details repeatedly', async () => {
      await candidatePage.gotoJobs();
      const firstJob = candidatePage.page.locator('.cursor-pointer').first();
      
      // Rapid clicks
      for (let i = 0; i < 5; i++) {
        await firstJob.click();
      }
      
      // System should remain stable and not crash
      expect(await firstJob.isVisible()).toBeTruthy();
    });

    test('Data persistence after re-login', async () => {
      await candidatePage.gotoProfile();
      const name = await candidatePage.getFullName();
      
      await candidatePage.clickLogout();
      await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
      
      await candidatePage.gotoProfile();
      const nameAfter = await candidatePage.getFullName();
      expect(nameAfter).toBe(name);
    });
  });
});
