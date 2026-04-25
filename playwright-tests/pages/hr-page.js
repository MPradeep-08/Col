// HR Page Object Model
const { BasePage } = require('./base-page');
const { expect } = require('@playwright/test');

class HRPage extends BasePage {
  constructor(page) {
    super(page);
    
    this.routes = {
      dashboard: '/hr/dashboard',
      candidates: '/hr/candidates',
      interviews: '/hr/interviews',
      jobs: '/hr/jobs'
    };
    
    // Dashboard
    this.dashboardHeading = 'h1:has-text("HR Dashboard"), h2:has-text("HR")';
    this.candidateStats = 'text=/candidates/i';
    this.interviewStats = 'text=/interviews?/i';
    
    // Candidates page
    this.candidateList = '.candidate, .candidate-card, [class*="candidate"]';
    this.searchCandidateInput = 'input[type="search"], input[placeholder*="search" i]';
    this.filterByStatus = 'select[name*="status" i]';
    this.scheduleInterviewBtn = 'button:has-text("Schedule"), a:has-text("Schedule")';
    this.viewCandidateBtn = 'button:has-text("View"), a:has-text("View")';
    
    // Interviews page
    this.interviewList = '.interview, .interview-card';
    this.upcomingInterviews = 'text=/upcoming/i';
    this.completedInterviews = 'text=/completed/i';
    this.rescheduleBtn = 'button:has-text("Reschedule"), a:has-text("Reschedule")';
    
    // Jobs management
    this.createJobBtn = 'button:has-text("Create Job"), a:has-text("Post Job")';
    this.jobTitleInput = 'input[name*="title" i]';
    this.jobDescriptionInput = 'textarea[name*="description" i]';
    this.jobRequirementsInput = 'textarea[name*="requirements" i]';
    this.publishJobBtn = 'button:has-text("Publish"), button:has-text("Post")';
    this.editJobBtn = 'button:has-text("Edit"), a:has-text("Edit")';
    this.deleteJobBtn = 'button:has-text("Delete"), a:has-text("Delete")';
  }

  async gotoDashboard() {
    await this.goto(this.routes.dashboard);
  }

  async gotoCandidates() {
    await this.goto(this.routes.candidates);
  }

  async gotoInterviews() {
    await this.goto(this.routes.interviews);
  }

  async gotoJobs() {
    await this.goto(this.routes.jobs);
  }

  async searchCandidate(query) {
    await this.fillInput(this.searchCandidateInput, query);
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(2000);
  }

  async filterCandidatesByStatus(status) {
    await this.selectDropdown(this.filterByStatus, status);
    await this.page.waitForTimeout(1500);
  }

  async viewFirstCandidate() {
    await this.clickElement(this.viewCandidateBtn);
    await this.page.waitForTimeout(2000);
  }

  async scheduleInterviewForFirstCandidate() {
    await this.clickElement(this.scheduleInterviewBtn);
    await this.page.waitForTimeout(2000);
  }

  async createJobPosting(title, description, requirements) {
    await this.gotoJobs();
    
    await this.clickElement(this.createJobBtn);
    await this.page.waitForTimeout(1000);
    
    await this.fillInput(this.jobTitleInput, title);
    await this.fillInput(this.jobDescriptionInput, description);
    await this.fillInput(this.jobRequirementsInput, requirements);
    
    await this.clickElement(this.publishJobBtn);
    await this.page.waitForTimeout(2000);
  }

  async editFirstJob() {
    await this.gotoJobs();
    await this.clickElement(this.editJobBtn);
    await this.page.waitForTimeout(2000);
  }

  async deleteFirstJob() {
    await this.gotoJobs();
    await this.clickElement(this.deleteJobBtn);
    await this.page.waitForTimeout(2000);
  }

  async getCandidateCount() {
    return await this.page.locator(this.candidateList).count();
  }

  async getInterviewCount() {
    return await this.page.locator(this.interviewList).count();
  }

  async assertHRDashboardLoaded() {
    await this.waitForElement(this.dashboardHeading);
    expect(await this.elementExists(this.candidateStats)).toBeTruthy();
  }
}

module.exports = { HRPage };
