// Admin Page Object Model
const { BasePage } = require('./base-page');
const { expect } = require('@playwright/test');

class AdminPage extends BasePage {
  constructor(page) {
    super(page);
    
    this.routes = {
      dashboard: '/admin/dashboard',
      users: '/admin/users',
      jobs: '/admin/jobs',
      settings: '/admin/settings',
      reports: '/admin/reports'
    };
    
    // Dashboard
    this.dashboardHeading = 'h1:has-text("Admin Dashboard"), h2:has-text("Admin")';
    this.totalUsersStat = 'text=/total users/i';
    this.activeJobsStat = 'text=/active jobs/i';
    this.systemHealth = 'text=/system health/i';
    
    // Users management
    this.userList = '.user, .user-card, [class*="user-item"]';
    this.searchUserInput = 'input[type="search"], input[placeholder*="search user" i]';
    this.addUserBtn = 'button:has-text("Add User"), a:has-text("Add User")';
    this.editUserBtn = 'button:has-text("Edit"), a:has-text("Edit")';
    this.deleteUserBtn = 'button:has-text("Delete"), a:has-text("Delete")';
    this.deactivateUserBtn = 'button:has-text("Deactivate"), button:has-text("Disable")';
    this.roleSelect = 'select[name*="role" i]';
    
    // Create user form
    this.newUserNameInput = 'input[name*="fullName" i], input[name*="name" i]';
    this.newUserEmailInput = 'input[name*="email" i]:not([disabled])';
    this.newUserPasswordInput = 'input[type="password"][name*="password" i]';
    this.newUserRoleSelect = 'select[name*="role" i]';
    this.createUserBtn = 'button:has-text("Create"), button:has-text("Save"), button[type="submit"]';
    
    // Jobs management
    this.allJobsList = '.job, .job-card';
    this.approveJobBtn = 'button:has-text("Approve"), a:has-text("Approve")';
    this.rejectJobBtn = 'button:has-text("Reject"), a:has-text("Reject")';
    this.featureJobBtn = 'button:has-text("Feature"), a:has-text("Feature")';
    
    // Reports
    this.generateReportBtn = 'button:has-text("Generate"), a:has-text("Generate Report")';
    this.reportTypeSelect = 'select[name*="report" i]';
    this.dateRangeFrom = 'input[type="date"]:nth-of-type(1), input[name*="from" i]';
    this.dateRangeTo = 'input[type="date"]:nth-of-type(2), input[name*="to" i]';
    this.downloadReportBtn = 'button:has-text("Download"), a:has-text("Export")';
  }

  async gotoDashboard() {
    await this.goto(this.routes.dashboard);
  }

  async gotoUsers() {
    await this.goto(this.routes.users);
  }

  async gotoJobs() {
    await this.goto(this.routes.jobs);
  }

  async gotoSettings() {
    await this.goto(this.routes.settings);
  }

  async gotoReports() {
    await this.goto(this.routes.reports);
  }

  async createNewUser(name, email, password, role) {
    await this.gotoUsers();
    
    await this.clickElement(this.addUserBtn);
    await this.page.waitForTimeout(1000);
    
    await this.fillInput(this.newUserNameInput, name);
    await this.fillInput(this.newUserEmailInput, email);
    await this.fillInput(this.newUserPasswordInput, password);
    await this.selectDropdown(this.newUserRoleSelect, role);
    
    await this.clickElement(this.createUserBtn);
    await this.page.waitForTimeout(2000);
  }

  async searchUser(query) {
    await this.fillInput(this.searchUserInput, query);
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(2000);
  }

  async editFirstUser() {
    await this.gotoUsers();
    await this.clickElement(this.editUserBtn);
    await this.page.waitForTimeout(2000);
  }

  async deleteFirstUser() {
    await this.gotoUsers();
    await this.clickElement(this.deleteUserBtn);
    await this.page.waitForTimeout(2000);
    // Handle confirmation dialog if present
    try {
      await this.page.locator('button:has-text("Confirm"), button:has-text("Yes")').click();
      await this.page.waitForTimeout(1000);
    } catch (e) {
      // No confirmation dialog
    }
  }

  async deactivateFirstUser() {
    await this.gotoUsers();
    await this.clickElement(this.deactivateUserBtn);
    await this.page.waitForTimeout(2000);
  }

  async approveFirstJob() {
    await this.gotoJobs();
    await this.clickElement(this.approveJobBtn);
    await this.page.waitForTimeout(2000);
  }

  async generateSystemReport(reportType, fromDate, toDate) {
    await this.gotoReports();
    
    await this.selectDropdown(this.reportTypeSelect, reportType);
    await this.fillInput(this.dateRangeFrom, fromDate);
    await this.fillInput(this.dateRangeTo, toDate);
    
    await this.clickElement(this.generateReportBtn);
    await this.page.waitForTimeout(3000);
    
    // Download if button appears
    const hasDownload = await this.elementExists(this.downloadReportBtn);
    if (hasDownload) {
      await this.clickElement(this.downloadReportBtn);
      await this.page.waitForTimeout(2000);
    }
  }

  async getUserCount() {
    return await this.page.locator(this.userList).count();
  }

  async getJobCount() {
    return await this.page.locator(this.allJobsList).count();
  }

  async assertAdminDashboardLoaded() {
    await this.waitForElement(this.dashboardHeading);
    expect(await this.elementExists(this.totalUsersStat)).toBeTruthy();
  }

  async assertCanAccessAdminRoutes() {
    // Verify admin-only routes are accessible
    await this.gotoUsers();
    expect(await this.getCurrentUrl()).toContain('/admin');
    
    await this.gotoJobs();
    expect(await this.getCurrentUrl()).toContain('/admin');
  }
}

module.exports = { AdminPage };
