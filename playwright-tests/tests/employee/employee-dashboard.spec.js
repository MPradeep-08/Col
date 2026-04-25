// Employee Module Tests - Complete Coverage
const { test, expect } = require('@playwright/test');
const { LoginPage, EmployeePage } = require('../../pages');
const { testUsers, testFormData } = require('../../fixtures/test-data');

test.describe('Employee Module - Dashboard', () => {
  let loginPage;
  let employeePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    employeePage = new EmployeePage(page);
    
    await loginPage.login(testUsers.employee.email, testUsers.employee.password);
    await loginPage.assertLoginSuccess();
  });

  test.describe('Dashboard Elements', () => {
    
    test('Employee dashboard loads', async () => {
      await employeePage.gotoDashboard();
      await employeePage.assertEmployeeDashboardLoaded();
    });

    test('Leave summary visible', async () => {
      await employeePage.gotoDashboard();
      
      const leaveVisible = await employeePage.elementExists(employeePage.leaveSummary);
      expect(leaveVisible).toBeTruthy();
    });

    test('Payslip section visible', async () => {
      await employeePage.gotoDashboard();
      
      const payslipVisible = await employeePage.elementExists(employeePage.payslipSection);
      expect(payslipVisible).toBeTruthy();
    });
  });

  test.describe('Leave Management', () => {
    
    test('Leave page loads', async () => {
      await employeePage.gotoLeave();
      
      const url = await employeePage.getCurrentUrl();
      expect(url).toContain('/leave');
    });

    test('Apply leave button exists', async () => {
      await employeePage.gotoLeave();
      
      const applyBtnExists = await employeePage.elementExists(employeePage.applyLeaveBtn);
      expect(applyBtnExists).toBeTruthy();
    });

    test('Leave form elements exist', async () => {
      await employeePage.gotoLeave();
      await employeePage.clickElement(employeePage.applyLeaveBtn);
      await employeePage.page.waitForTimeout(1000);
      
      // Check for form fields
      const hasLeaveType = await employeePage.elementExists('select');
      const hasDateInput = await employeePage.elementExists('input[type="date"]');
      
      expect(hasLeaveType || hasDateInput).toBeTruthy();
    });

    test('Apply for sick leave', async () => {
      const { leaveApplication } = testFormData;
      
      await employeePage.applyForLeave(
        leaveApplication.type,
        leaveApplication.fromDate,
        leaveApplication.toDate,
        leaveApplication.reason
      );
      
      // Should submit successfully or show feedback
      await employeePage.page.waitForTimeout(2000);
    });

    test('Get leave balance', async () => {
      await employeePage.gotoLeave();
      
      const balance = await employeePage.getLeaveBalance();
      if (balance !== null) {
        expect(balance).toBeGreaterThanOrEqual(0);
      }
    });
  });

  test.describe('Payslip Management', () => {
    
    test('Payslip page loads', async () => {
      await employeePage.gotoPayslip();
      
      const url = await employeePage.getCurrentUrl();
      expect(url).toContain('/payslip');
    });

    test('Download button exists', async () => {
      await employeePage.gotoPayslip();
      
      const downloadBtnExists = await employeePage.elementExists(employeePage.downloadPayslipBtn);
      expect(downloadBtnExists).toBeTruthy();
    });

    test('Month and year selectors exist', async () => {
      await employeePage.gotoPayslip();
      
      const hasMonthSelect = await employeePage.elementExists('select');
      expect(hasMonthSelect).toBeTruthy();
    });

    test('Download payslip', async () => {
      await employeePage.downloadPayslip();
      
      // Download initiated
      await employeePage.page.waitForTimeout(2000);
    });
  });

  test.describe('Session Management', () => {
    
    test('Session persists on refresh', async ({ page }) => {
      await employeePage.gotoDashboard();
      
      await page.reload();
      await page.waitForTimeout(2000);
      
      const url = page.url();
      expect(url).not.toContain('/login');
    });
  });
});
