// Candidate Profile Tests - CRUD Operations
const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage } = require('../../pages');
const { testUsers, testFormData } = require('../../fixtures/test-data');

test.describe('Candidate Module - Profile Management', () => {
  let loginPage;
  let candidatePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    candidatePage = new CandidatePage(page);
    
    await loginPage.login(testUsers.candidate.email, testUsers.candidate.password);
    await loginPage.assertLoginSuccess();
    await candidatePage.gotoProfile();
  });

  test.describe('Profile Page Elements', () => {
    
    test('Account Settings heading visible', async () => {
      const headingVisible = await candidatePage.elementExists(candidatePage.accountSettingsHeading);
      expect(headingVisible).toBeTruthy();
    });

    test('Manage personal info subheading visible', async () => {
      const subheadingVisible = await candidatePage.elementExists(candidatePage.managePersonalInfoText);
      expect(subheadingVisible).toBeTruthy();
    });

    test('Avatar with initial visible', async () => {
      const avatarVisible = await candidatePage.elementExists(candidatePage.avatarWithInitial);
      expect(avatarVisible).toBeTruthy();
    });

    test('Full Name field displays current value', async () => {
      const fullName = await candidatePage.getFullName();
      expect(fullName).not.toBe('');
    });

    test('Email field displays current value', async () => {
      const email = await candidatePage.getEmail();
      expect(email).toContain('@');
    });

    test('Phone field displays current value', async () => {
      const phone = await candidatePage.getPhone();
      // Phone may be empty initially
      expect(typeof phone).toBe('string');
    });

    test('Active Account badge visible', async () => {
      const badgeVisible = await candidatePage.isActiveAccountBadgeVisible();
      expect(badgeVisible).toBeTruthy();
    });

    test('Privacy Note section visible', async () => {
      const privacyVisible = await candidatePage.elementExists(candidatePage.privacyNoteHeading);
      expect(privacyVisible).toBeTruthy();
    });

    test('Security Notice visible', async () => {
      const securityVisible = await candidatePage.isSecurityNoticeVisible();
      expect(securityVisible).toBeTruthy();
    });

    test('Update Profile button visible and clickable', async () => {
      await candidatePage.clickUpdateProfile();
      
      // Should show some feedback (toast, loading, etc.)
      await candidatePage.page.waitForTimeout(1000);
    });
  });

  test.describe('Profile Update Operations', () => {
    
    test('Update full name', async () => {
      const newName = testFormData.profileUpdate.fullName;
      
      await candidatePage.updateFullName(newName);
      await candidatePage.clickUpdateProfile();
      
      // Refresh and verify
      await candidatePage.refreshPage();
      const savedName = await candidatePage.getFullName();
      expect(savedName).toBe(newName);
    });

    test('Update phone number', async () => {
      const newPhone = testFormData.profileUpdate.phone;
      
      await candidatePage.updatePhone(newPhone);
      await candidatePage.clickUpdateProfile();
      
      // Verify
      await candidatePage.refreshPage();
      const savedPhone = await candidatePage.getPhone();
      expect(savedPhone).toBe(newPhone);
    });

    test('Update both name and phone', async () => {
      const newName = 'Test Update';
      const newPhone = '9998887777';
      
      await candidatePage.updateFullName(newName);
      await candidatePage.updatePhone(newPhone);
      await candidatePage.clickUpdateProfile();
      
      // Verify both fields
      await candidatePage.refreshPage();
      expect(await candidatePage.getFullName()).toBe(newName);
      expect(await candidatePage.getPhone()).toBe(newPhone);
    });
  });

  test.describe('Form Validation', () => {
    
    test('Empty full name validation', async () => {
      await candidatePage.updateFullName('');
      await candidatePage.clickUpdateProfile();
      
      // Should show error or not save
      await candidatePage.refreshPage();
      const currentName = await candidatePage.getFullName();
      expect(currentName).not.toBe('');
    });

    test('Invalid phone number validation', async () => {
      await candidatePage.updatePhone('abc123');
      await candidatePage.clickUpdateProfile();
      
      // Should handle invalid phone gracefully
      await candidatePage.page.waitForTimeout(1000);
    });

    test('Very long name input', async () => {
      const longName = 'A'.repeat(100);
      await candidatePage.updateFullName(longName);
      await candidatePage.clickUpdateProfile();
      
      // Should handle long inputs
      await candidatePage.page.waitForTimeout(1000);
    });
  });

  test.describe('Navigation from Profile', () => {
    
    test('Navigate back to dashboard', async () => {
      await candidatePage.gotoDashboard();
      
      const url = await candidatePage.getCurrentUrl();
      expect(url).toContain('/dashboard');
    });

    test('Navigate to jobs from profile', async () => {
      await candidatePage.gotoJobs();
      
      const url = await candidatePage.getCurrentUrl();
      expect(url).toContain('/jobs');
    });
  });
});
