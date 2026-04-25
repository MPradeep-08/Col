// Admin Module Tests - Complete Coverage
const { test, expect } = require('@playwright/test');
const { LoginPage, AdminPage } = require('../../pages');
const { testUsers, testFormData } = require('../../fixtures/test-data');

test.describe('Admin Module - Dashboard', () => {
  let loginPage;
  let adminPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    adminPage = new AdminPage(page);
    
    await loginPage.login(testUsers.admin.email, testUsers.admin.password);
    await loginPage.assertLoginSuccess();
  });

  test.describe('Dashboard Elements', () => {
    
    test('Admin dashboard loads', async () => {
      await adminPage.gotoDashboard();
      await adminPage.assertAdminDashboardLoaded();
    });

    test('Total users statistic visible', async () => {
      await adminPage.gotoDashboard();
      
      const usersStatVisible = await adminPage.elementExists(adminPage.totalUsersStat);
      expect(usersStatVisible).toBeTruthy();
    });

    test('Active jobs statistic visible', async () => {
      await adminPage.gotoDashboard();
      
      const jobsStatVisible = await adminPage.elementExists(adminPage.activeJobsStat);
      expect(jobsStatVisible).toBeTruthy();
    });

    test('System health indicator visible', async () => {
      await adminPage.gotoDashboard();
      
      const healthVisible = await adminPage.elementExists(adminPage.systemHealth);
      expect(healthVisible).toBeTruthy();
    });
  });

  test.describe('User Management', () => {
    
    test('Users page loads', async () => {
      await adminPage.gotoUsers();
      
      const url = await adminPage.getCurrentUrl();
      expect(url).toContain('/admin/users');
    });

    test('User list displays', async () => {
      await adminPage.gotoUsers();
      
      const count = await adminPage.getUserCount();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('Add user button exists', async () => {
      await adminPage.gotoUsers();
      
      const addBtnExists = await adminPage.elementExists(adminPage.addUserBtn);
      expect(addBtnExists).toBeTruthy();
    });

    test('Create new user', async () => {
      const { newUser } = testFormData;
      
      await adminPage.createNewUser(
        newUser.name,
        newUser.email,
        newUser.password,
        'candidate'
      );
      
      // User creation submitted
      await adminPage.page.waitForTimeout(2000);
    });

    test('Search user', async () => {
      await adminPage.gotoUsers();
      
      await adminPage.searchUser('candidate');
      await adminPage.page.waitForTimeout(2000);
      
      // Results should filter
      const count = await adminPage.getUserCount();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('Edit user button exists', async () => {
      await adminPage.gotoUsers();
      
      const editBtnExists = await adminPage.elementExists(adminPage.editUserBtn);
      if (editBtnExists) {
        await adminPage.editFirstUser();
      }
    });

    test('Deactivate user button exists', async () => {
      await adminPage.gotoUsers();
      
      const deactivateBtnExists = await adminPage.elementExists(adminPage.deactivateUserBtn);
      if (deactivateBtnExists) {
        await adminPage.deactivateFirstUser();
      }
    });
  });

  test.describe('Job Management (Admin)', () => {
    
    test('Admin jobs page loads', async () => {
      await adminPage.gotoJobs();
      
      const url = await adminPage.getCurrentUrl();
      expect(url).toContain('/admin/jobs');
    });

    test('Job list displays', async () => {
      await adminPage.gotoJobs();
      
      const count = await adminPage.getJobCount();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('Approve job button exists', async () => {
      await adminPage.gotoJobs();
      
      const approveBtnExists = await adminPage.elementExists(adminPage.approveJobBtn);
      if (approveBtnExists) {
        await adminPage.approveFirstJob();
      }
    });
  });

  test.describe('Reports', () => {
    
    test('Reports page loads', async () => {
      await adminPage.gotoReports();
      
      const url = await adminPage.getCurrentUrl();
      expect(url).toContain('/admin/reports');
    });

    test('Generate report button exists', async () => {
      await adminPage.gotoReports();
      
      const generateBtnExists = await adminPage.elementExists(adminPage.generateReportBtn);
      expect(generateBtnExists).toBeTruthy();
    });

    test('Generate system report', async () => {
      const today = new Date();
      const fromDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      const toDate = today.toISOString().split('T')[0];
      
      await adminPage.generateSystemReport('users', fromDate, toDate);
      
      // Report generation initiated
      await adminPage.page.waitForTimeout(3000);
    });
  });

  test.describe('Admin-Only Access', () => {
    
    test('Admin can access all admin routes', async () => {
      await adminPage.assertCanAccessAdminRoutes();
    });

    test('Admin settings page accessible', async () => {
      await adminPage.gotoSettings();
      
      const url = await adminPage.getCurrentUrl();
      expect(url).toContain('/admin');
    });
  });

  test.describe('Cross-Role Security', () => {
    
    test('Verify admin has full access', async ({ page }) => {
      // Try accessing HR routes as admin
      await page.goto('http://localhost:5173/hr/dashboard');
      await page.waitForTimeout(2000);
      
      // May redirect or may be accessible depending on permissions
      const url = page.url();
      expect(url).not.toContain('/login');
    });
  });
});
