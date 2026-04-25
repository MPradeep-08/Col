// Employee Page Object Model
const { BasePage } = require('./base-page');
const { expect } = require('@playwright/test');

class EmployeePage extends BasePage {
  constructor(page) {
    super(page);
    
    this.routes = {
      dashboard: '/employee/dashboard',
      leave: '/employee/leave',
      payslip: '/employee/payslip',
      profile: '/employee/profile'
    };
    
    // Dashboard
    this.dashboardHeading = 'h1:has-text("Dashboard"), h2:has-text("Employee Dashboard")';
    this.leaveSummary = 'text=/leave balance/i';
    this.payslipSection = 'text=/payslip/i';
    
    // Leave page
    this.applyLeaveBtn = 'button:has-text("Apply Leave"), a:has-text("Apply Leave")';
    this.leaveTypeSelect = 'select[name*="leave-type" i], select[name*="type" i]';
    this.fromDateInput = 'input[type="date"]:nth-of-type(1), input[name*="from" i]';
    this.toDateInput = 'input[type="date"]:nth-of-type(2), input[name*="to" i]';
    this.leaveReasonInput = 'textarea[name*="reason" i], input[name*="reason" i]';
    this.submitLeaveBtn = 'button:has-text("Submit"), button[type="submit"]';
    
    // Payslip
    this.downloadPayslipBtn = 'button:has-text("Download"), a:has-text("Download"), button:has-text("View")';
    this.monthSelect = 'select[name*="month" i]';
    this.yearSelect = 'select[name*="year" i]';
  }

  async gotoDashboard() {
    await this.goto(this.routes.dashboard);
  }

  async gotoLeave() {
    await this.goto(this.routes.leave);
  }

  async gotoPayslip() {
    await this.goto(this.routes.payslip);
  }

  async applyForLeave(leaveType, fromDate, toDate, reason) {
    await this.gotoLeave();
    
    await this.clickElement(this.applyLeaveBtn);
    await this.page.waitForTimeout(1000);
    
    await this.selectDropdown(this.leaveTypeSelect, leaveType);
    await this.fillInput(this.fromDateInput, fromDate);
    await this.fillInput(this.toDateInput, toDate);
    await this.fillInput(this.leaveReasonInput, reason);
    
    await this.clickElement(this.submitLeaveBtn);
    await this.page.waitForTimeout(2000);
  }

  async getLeaveBalance() {
    const text = await this.getText(this.leaveSummary);
    const match = text.match(/(\d+)\s*days?/i);
    return match ? parseInt(match[1]) : null;
  }

  async downloadPayslip(month, year) {
    await this.gotoPayslip();
    
    if (month) await this.selectDropdown(this.monthSelect, month);
    if (year) await this.selectDropdown(this.yearSelect, year);
    
    await this.clickElement(this.downloadPayslipBtn);
    await this.page.waitForTimeout(2000);
  }

  async assertEmployeeDashboardLoaded() {
    await this.waitForElement(this.dashboardHeading);
  }
}

module.exports = { EmployeePage };
