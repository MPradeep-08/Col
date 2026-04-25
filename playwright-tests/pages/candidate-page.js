// Candidate Page Object Model
const { BasePage } = require('./base-page');
const { expect } = require('@playwright/test');

class CandidatePage extends BasePage {
  constructor(page) {
    super(page);
    
    // Routes
    this.routes = {
      dashboard: '/candidate/dashboard',
      jobs: '/candidate/jobs',
      applications: '/candidate/applications',
      profile: '/candidate/profile',
      jobDetails: (id) => `/candidate/jobs/${id}`
    };
    
    // Dashboard selectors (from your screenshot)
    this.welcomeMessage = 'text=/welcome back/i';
    this.profileCompletion = 'text=/\\d+% complete/i';
    this.infoText3x = 'text=/3x more likely/i';
    this.completeProfileBtn = 'button:has-text("Complete Profile"), a:has-text("Complete Profile")';
    this.browseJobsBtn = 'button:has-text("Browse Jobs"), a:has-text("Browse Jobs")';
    this.activeApplicationsHeading = 'text=/active applications/i';
    this.viewAllLink = 'a:has-text("View All"), button:has-text("View All")';
    
    // Profile/Settings selectors (from your screenshot)
    this.accountSettingsHeading = 'h1:has-text("Account Settings"), h2:has-text("Account Settings")';
    this.managePersonalInfoText = 'text=/manage your personal information/i';
    this.avatarWithInitial = '.avatar, .profile-picture, [class*="avatar"]';
    this.fullNameLabel = 'text=/full name/i';
    this.fullNameInput = 'input[placeholder="John Doe"]';
    this.emailLabel = 'text=/email address/i';
    this.emailInput = 'input[placeholder="john@example.com"]';
    this.phoneInput = 'input[placeholder="1234567890"]';
    this.activeAccountBadge = 'text=/active account/i';
    this.privacyNoteHeading = 'text=/privacy note/i';
    this.securityNotice = 'text=/updating your email address will invalidate/i';
    this.updateProfileBtn = 'button:has-text("Update Profile"), button[type="submit"]';
    
    // Jobs page selectors
    this.jobSearchInput = 'input[type="search"], input[placeholder*="search" i]';
    this.jobCard = '.job-card, .job-item, [class*="job"]';
    this.applyButton = 'button:has-text("Apply"), a:has-text("Apply")';
    this.jobTitle = 'h3, .title, .job-title';
    
    // Applications selectors
    this.applicationCard = '.application, .application-card';
    this.statusBadge = '.status, .badge, .pending, .approved, .rejected';
    this.withdrawButton = 'button:has-text("Withdraw"), a:has-text("Withdraw")';
    
    // Navigation
    this.logoutButton = 'button:has-text("Logout"), a:has-text("Logout"), button:has-text("Sign Out")';
    this.notificationBell = '.notification, .bell, [class*="notif"]';
    
    // Resume Upload selectors
    this.resumeUploadBtn = 'button:has-text("Upload & Start AI Analysis")';
    this.fileInput = 'input[type="file"]';
    this.resumeAnalysisHeading = 'text=/Identified Skills/i';
    this.skillsBadge = '.bg-indigo-50, .text-indigo-600';
    
    // Interview selectors
    this.joinInterviewBtn = 'a[title="Join Interview"], button[title="Join Interview"]';
    this.interviewQuestion = 'h4.text-xl.font-bold.text-slate-900';
    this.answerTextArea = 'textarea[placeholder*="Share your answer here"]';
    this.nextQuestionBtn = 'button:has-text("Next")';
    this.submitInterviewBtn = 'button:has-text("Submit Evaluation")';
    this.confirmSubmitBtn = 'button:has-text("Submit Now")';
    this.assessmentCompleteHeading = 'text=/Assessment Complete/i';
    this.aiScoreValue = '.text-4xl.font-black.text-indigo-900';
  }

  // ==================== DASHBOARD ACTIONS ====================
  
  async gotoDashboard() {
    await this.goto(this.routes.dashboard);
  }

  async getWelcomeMessage() {
    return await this.getText(this.welcomeMessage);
  }

  async getProfileCompletionPercentage() {
    const text = await this.getText(this.profileCompletion);
    const match = text.match(/(\d+)%/);
    return match ? parseInt(match[1]) : null;
  }

  async clickCompleteProfile() {
    await this.clickElement(this.completeProfileBtn);
    await this.page.waitForTimeout(1500);
  }

  async clickBrowseJobs() {
    await this.clickElement(this.browseJobsBtn);
    await this.page.waitForTimeout(1500);
  }

  async clickViewAllApplications() {
    await this.clickElement(this.viewAllLink);
    await this.page.waitForTimeout(1500);
  }

  async assertDashboardLoaded() {
    await this.waitForElement(this.welcomeMessage);
    const percentage = await this.getProfileCompletionPercentage();
    expect(percentage).toBeGreaterThanOrEqual(0);
    expect(percentage).toBeLessThanOrEqual(100);
  }

  // ==================== PROFILE/SETTINGS ACTIONS ====================
  
  async gotoProfile() {
    await this.goto(this.routes.profile);
  }

  async getFullName() {
    const input = this.page.locator(this.fullNameInput).first();
    return await input.inputValue();
  }

  async getEmail() {
    const input = this.page.locator(this.emailInput).first();
    return await input.inputValue();
  }

  async getPhone() {
    const input = this.page.locator(this.phoneInput).first();
    return await input.inputValue();
  }

  async updateFullName(newName) {
    await this.page.fill(this.fullNameInput, newName);
  }

  async updatePhone(newPhone) {
    await this.page.fill(this.phoneInput, newPhone);
  }

  async clickUpdateProfile() {
    await this.clickElement(this.updateProfileBtn);
    await this.page.waitForTimeout(2000);
  }

  async isActiveAccountBadgeVisible() {
    return await this.elementExists(this.activeAccountBadge);
  }

  async isSecurityNoticeVisible() {
    return await this.elementExists(this.securityNotice);
  }

  async assertProfilePageLoaded() {
    await this.waitForElement(this.accountSettingsHeading);
    expect(await this.elementExists(this.fullNameInput)).toBeTruthy();
    expect(await this.elementExists(this.emailInput)).toBeTruthy();
    expect(await this.elementExists(this.phoneInput)).toBeTruthy();
  }

  // ==================== JOBS PAGE ACTIONS ====================
  
  async gotoJobs() {
    await this.goto(this.routes.jobs);
  }

  async searchJobs(keyword) {
    await this.fillInput(this.jobSearchInput, keyword);
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(2000);
  }

  async getJobCount() {
    return await this.page.locator(this.jobCard).count();
  }

  async clickFirstJobApply() {
    const applyButtons = await this.page.locator(this.applyButton).all();
    if (applyButtons.length > 0) {
      await applyButtons[0].click();
      await this.page.waitForTimeout(2000);
    }
  }

  async getFirstJobTitle() {
    const title = this.page.locator(this.jobTitle).first();
    return await title.innerText();
  }

  // ==================== RESUME UPLOAD ACTIONS ====================

  async gotoResumeUpload() {
    await this.goto('/candidate/resume');
  }

  async uploadResume(filePath) {
    const [fileChooser] = await Promise.all([
      this.page.waitForEvent('filechooser'),
      this.page.click('.relative.h-80.border-2') // Click the dropzone
    ]);
    await fileChooser.setFiles(filePath);
    await this.clickElement(this.resumeUploadBtn);
  }

  async assertResumeAnalyzed() {
    await this.waitForElement(this.resumeAnalysisHeading, { timeout: 120000 });
    const skillsCount = await this.page.locator(this.skillsBadge).count();
    expect(skillsCount).toBeGreaterThan(0);
  }

  // ==================== INTERVIEW ACTIONS ====================

  async gotoInterviews() {
    await this.goto('/candidate/interviews');
  }

  async joinFirstInterview() {
    await this.clickElement(this.joinInterviewBtn);
  }

  async answerQuestion(answer) {
    await this.fillInput(this.answerTextArea, answer);
    if (await this.page.locator(this.nextQuestionBtn).isVisible()) {
      await this.clickElement(this.nextQuestionBtn);
    } else {
      await this.clickElement(this.submitInterviewBtn);
      if (await this.page.locator(this.confirmSubmitBtn).isVisible()) {
        await this.clickElement(this.confirmSubmitBtn);
      }
    }
  }

  async assertInterviewComplete() {
    await this.waitForElement(this.assessmentCompleteHeading);
    const scoreText = await this.getText(this.aiScoreValue);
    expect(scoreText).toMatch(/\d+%/);
  }

  // ==================== APPLICATIONS PAGE ACTIONS ====================
  
  async gotoApplications() {
    await this.goto(this.routes.applications);
  }

  async getApplicationCount() {
    return await this.page.locator(this.applicationCard).count();
  }

  async getFirstApplicationStatus() {
    const status = this.page.locator(this.statusBadge).first();
    return await status.innerText();
  }

  async clickWithdrawFirstApplication() {
    const withdrawBtn = this.page.locator(this.withdrawButton).first();
    if (await withdrawBtn.isVisible()) {
      await withdrawBtn.click();
      await this.page.waitForTimeout(2000);
    }
  }

  // ==================== NAVIGATION ACTIONS ====================
  
  async clickLogout() {
    await this.clickElement(this.logoutButton);
    await this.page.waitForTimeout(2000);
  }

  async isNotificationBellVisible() {
    return await this.elementExists(this.notificationBell);
  }

  async clickNotificationBell() {
    await this.clickElement(this.notificationBell);
    await this.page.waitForTimeout(1000);
  }

  // ==================== SESSION TESTING ====================
  
  async testSessionPersistence() {
    const initialUrl = await this.getCurrentUrl();
    
    // Refresh 3 times
    for (let i = 0; i < 3; i++) {
      await this.refreshPage();
      const currentUrl = await this.getCurrentUrl();
      
      // Should not redirect to login
      expect(currentUrl).not.toContain('/login');
    }
  }
}

module.exports = { CandidatePage };
