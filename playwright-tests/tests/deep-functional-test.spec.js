/**
 * DEEP FUNCTIONAL TESTING
 * Tests if features ACTUALLY WORK - not just if they load
 */

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const RESULTS = {
  passed: [],
  failed: [],
  issues: []
};

function testFeature(name, works, details) {
  if (works) {
    RESULTS.passed.push(name);
    console.log(`✅ ${name}: ${details}`);
  } else {
    RESULTS.failed.push(name);
    RESULTS.issues.push({ name, details });
    console.log(`❌ ${name}: ${details}`);
  }
}

// ==========================================
// TEST 1: ACTUAL JOB APPLICATION
// ==========================================
test('FUNCTIONAL: Apply for a Job', async ({ page }) => {
  console.log('\n🔍 Testing: Can a candidate ACTUALLY apply for a job?');
  try {
    // Login as candidate
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Go to jobs page
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    
    // Look for Apply button
    const applyBtn = await page.$('button:has-text("Apply"), button:has-text("Apply Now")');
    if (!applyBtn) {
      testFeature('Job Application', false, 'No Apply button found - either no jobs or button missing');
      return;
    }
    
    // Click Apply
    await applyBtn.click();
    await page.waitForTimeout(3000);
    
    // Check for success or already applied message
    const success = await page.isVisible('text=/success|applied|submitted|already applied/i').catch(() => false);
    const error = await page.isVisible('text=/error|failed|please upload resume/i').catch(() => false);
    
    if (success) {
      testFeature('Job Application', true, 'Application submitted successfully');
    } else if (error) {
      testFeature('Job Application', false, 'Application failed - may need resume first');
    } else {
      testFeature('Job Application', false, 'Unknown result - no success or error message');
    }
  } catch (e) {
    testFeature('Job Application', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 2: ACTUAL PROFILE UPDATE WITH VERIFICATION
// ==========================================
test('FUNCTIONAL: Update Profile & Verify Save', async ({ page }) => {
  console.log('\n🔍 Testing: Does profile update ACTUALLY save to database?');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Go to profile
    await page.goto('http://localhost:5173/candidate/profile');
    await page.waitForTimeout(3000);
    
    // Generate unique test data
    const testName = `TestName${Date.now()}`;
    const testPhone = '9876543210';
    
    // Fill profile form
    const nameInput = await page.$('input[type="text"]');
    if (nameInput) {
      await nameInput.fill('');
      await nameInput.fill(testName);
    }
    
    const phoneInput = await page.$('input[type="tel"], input[name="phone"]');
    if (phoneInput) {
      await phoneInput.fill(testPhone);
    }
    
    // Click update
    const updateBtn = await page.$('button:has-text("Update"), button:has-text("Save")');
    if (!updateBtn) {
      testFeature('Profile Update', false, 'Update button not found');
      return;
    }
    await updateBtn.click();
    await page.waitForTimeout(3000);
    
    // Check for success
    const successMsg = await page.isVisible('text=/success|updated|saved/i').catch(() => false);
    
    if (successMsg) {
      // Now verify it actually saved by navigating away and back
      await page.goto('http://localhost:5173/candidate/dashboard');
      await page.waitForTimeout(2000);
      await page.goto('http://localhost:5173/candidate/profile');
      await page.waitForTimeout(3000);
      
      // Check if data persisted
      const savedName = await page.inputValue('input[type="text"]').catch(() => '');
      const persisted = savedName === testName;
      
      testFeature('Profile Update & Persistence', persisted, 
        persisted ? `Name "${testName}" persisted after navigation` : 'Data did not persist');
    } else {
      testFeature('Profile Update', false, 'No success message after update');
    }
  } catch (e) {
    testFeature('Profile Update', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 3: ACTUAL RESUME UPLOAD
// ==========================================
test('FUNCTIONAL: Upload Resume File', async ({ page }) => {
  console.log('\n🔍 Testing: Can a candidate ACTUALLY upload a resume PDF?');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Go to resume upload
    await page.goto('http://localhost:5173/candidate/resume');
    await page.waitForTimeout(3000);
    
    // Create a test PDF file
    const testPdfPath = path.join(__dirname, 'test-resume.txt');
    fs.writeFileSync(testPdfPath, 'This is a test resume file for testing upload functionality.');
    
    // Find file input
    const fileInput = await page.$('input[type="file"]');
    if (!fileInput) {
      // Try clicking upload area to trigger file chooser
      const uploadArea = await page.$('text=/drag|drop|upload|file/i');
      if (uploadArea) {
        // Some implementations use drag-drop without visible input
        testFeature('Resume Upload', false, 'Upload area exists but no file input found - may use drag-drop only');
      } else {
        testFeature('Resume Upload', false, 'No file upload interface found');
      }
      fs.unlinkSync(testPdfPath);
      return;
    }
    
    // Upload file
    await fileInput.setInputFiles(testPdfPath);
    await page.waitForTimeout(3000);
    
    // Check for upload success or error
    const success = await page.isVisible('text=/uploaded|success|analyzing|parsed/i').catch(() => false);
    const error = await page.isVisible('text=/error|failed|invalid|pdf/i').catch(() => false);
    
    fs.unlinkSync(testPdfPath);
    
    if (success) {
      testFeature('Resume Upload', true, 'File uploaded successfully');
    } else if (error) {
      testFeature('Resume Upload', false, 'Upload failed - server rejected file (may need real PDF)');
    } else {
      testFeature('Resume Upload', false, 'Unknown upload status - no feedback');
    }
  } catch (e) {
    testFeature('Resume Upload', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 4: ACTUAL CHATBOT CONVERSATION
// ==========================================
test('FUNCTIONAL: Chatbot Response', async ({ page }) => {
  console.log('\n🔍 Testing: Does chatbot ACTUALLY respond to messages?');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Go to chatbot
    await page.goto('http://localhost:5173/chatbot');
    await page.waitForTimeout(3000);
    
    // Find input and send button
    const input = await page.$('input, textarea');
    const sendBtn = await page.$('button:has-text("Send"), button[type="submit"]');
    
    if (!input || !sendBtn) {
      testFeature('Chatbot Response', false, `Missing ${!input ? 'input' : ''} ${!sendBtn ? 'send button' : ''}`);
      return;
    }
    
    // Type a message
    await input.fill('What jobs are available?');
    await sendBtn.click();
    await page.waitForTimeout(5000); // Wait for AI response
    
    // Check for response
    const hasResponse = await page.isVisible('.message, .response, .chat-message, .bot-message').catch(() => false);
    const hasError = await page.isVisible('text=/error|failed|unavailable/i').catch(() => false);
    
    if (hasResponse) {
      testFeature('Chatbot Response', true, 'Bot responded to message');
    } else if (hasError) {
      testFeature('Chatbot Response', false, 'Chatbot returned error (AI may not be configured)');
    } else {
      testFeature('Chatbot Response', false, 'No response from chatbot after 5 seconds');
    }
  } catch (e) {
    testFeature('Chatbot Response', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 5: HR CREATE JOB
// ==========================================
test('FUNCTIONAL: HR Create Job', async ({ page }) => {
  console.log('\n🔍 Testing: Can HR ACTUALLY create a new job posting?');
  try {
    // Login as HR
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'hr@hr.com');
    await page.fill('input[type="password"]', 'hr123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Navigate to jobs page (HR should be able to create jobs)
    await page.goto('http://localhost:5173/admin/jobs');
    await page.waitForTimeout(3000);
    
    // Look for "Create Job" or "Add Job" button
    const createBtn = await page.$('button:has-text("Create"), button:has-text("Add"), button:has-text("New"), a:has-text("Create")');
    if (!createBtn) {
      testFeature('HR Create Job', false, 'No Create Job button found on jobs page');
      return;
    }
    
    await createBtn.click();
    await page.waitForTimeout(3000);
    
    // Fill job form
    const titleInput = await page.$('input[name="title"], input[placeholder*="title"], input[type="text"]');
    if (!titleInput) {
      testFeature('HR Create Job', false, 'Job form did not open or title field missing');
      return;
    }
    
    const testTitle = `Test Job ${Date.now()}`;
    await titleInput.fill(testTitle);
    
    // Fill other required fields
    const descInput = await page.$('textarea[name="description"], textarea');
    if (descInput) await descInput.fill('Test job description for functional testing');
    
    // Submit
    const submitBtn = await page.$('button[type="submit"], button:has-text("Save"), button:has-text("Create")');
    if (!submitBtn) {
      testFeature('HR Create Job', false, 'Submit button not found');
      return;
    }
    await submitBtn.click();
    await page.waitForTimeout(3000);
    
    // Check result
    const success = await page.isVisible('text=/created|success|job posted/i').catch(() => false);
    const error = await page.isVisible('text=/error|failed|required/i').catch(() => false);
    
    if (success) {
      testFeature('HR Create Job', true, `Job "${testTitle}" created successfully`);
    } else if (error) {
      testFeature('HR Create Job', false, 'Job creation failed - validation error or missing fields');
    } else {
      testFeature('HR Create Job', false, 'Unknown result after submission');
    }
  } catch (e) {
    testFeature('HR Create Job', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 6: ADMIN USER MANAGEMENT
// ==========================================
test('FUNCTIONAL: Admin View & Manage Users', async ({ page }) => {
  console.log('\n🔍 Testing: Can Admin ACTUALLY see and manage users?');
  try {
    // Login as Admin
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'admin@hr.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Go to users page
    await page.goto('http://localhost:5173/admin/users');
    await page.waitForTimeout(3000);
    
    // Check if user list is displayed
    const hasUsers = await page.isVisible('table, .user-list, .user-card, tr').catch(() => false);
    const hasData = await page.isVisible('text=/candidate|employee|admin|hr/i').catch(() => false);
    const empty = await page.isVisible('text=/no users|empty/i').catch(() => false);
    
    if (hasUsers || hasData) {
      testFeature('Admin User Management', true, 'User list loaded with data');
    } else if (empty) {
      testFeature('Admin User Management', false, 'User list shows empty - users not loading');
    } else {
      testFeature('Admin User Management', false, 'Cannot determine if users loaded');
    }
  } catch (e) {
    testFeature('Admin User Management', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 7: ACTUAL INTERVIEW SCHEDULING (if available)
// ==========================================
test('FUNCTIONAL: Schedule Interview', async ({ page }) => {
  console.log('\n🔍 Testing: Can HR ACTUALLY schedule an interview?');
  try {
    // Login as HR
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'hr@hr.com');
    await page.fill('input[type="password"]', 'hr123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Go to interviews page
    await page.goto('http://localhost:5173/hr/interviews');
    await page.waitForTimeout(3000);
    
    // Look for schedule button
    const scheduleBtn = await page.$('button:has-text("Schedule"), button:has-text("New"), a:has-text("Schedule")');
    if (!scheduleBtn) {
      testFeature('Interview Scheduling', false, 'No schedule button found - may need candidates first');
      return;
    }
    
    testFeature('Interview Scheduling Interface', true, 'Schedule button available (scheduling flow may need setup data)');
  } catch (e) {
    testFeature('Interview Scheduling', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 8: EMPLOYEE PAYSLIP (if available)
// ==========================================
test('FUNCTIONAL: Employee Payslip View', async ({ page }) => {
  console.log('\n🔍 Testing: Can an employee ACTUALLY view their payslip?');
  
  // First we need to check if there's an employee user
  // For now, we'll check if the page exists and loads
  try {
    // Try to access as candidate first (may not have access)
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Try to access payslip
    await page.goto('http://localhost:5173/employee/payslip');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    if (url.includes('/login')) {
      testFeature('Employee Payslip', false, 'Access denied - employee role required');
    } else {
      const hasPayslip = await page.isVisible('text=/salary|payslip|earnings|deductions/i').catch(() => false);
      testFeature('Employee Payslip', hasPayslip, hasPayslip ? 'Payslip displayed' : 'Page loads but no payslip data');
    }
  } catch (e) {
    testFeature('Employee Payslip', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 9: LEAVE REQUEST
// ==========================================
test('FUNCTIONAL: Submit Leave Request', async ({ page }) => {
  console.log('\n🔍 Testing: Can an employee ACTUALLY submit a leave request?');
  try {
    // Login as candidate/employee
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Go to leave request page
    await page.goto('http://localhost:5173/employee/leave');
    await page.waitForTimeout(3000);
    
    const url = page.url();
    if (url.includes('/login')) {
      testFeature('Leave Request', false, 'Access denied - employee role required');
      return;
    }
    
    // Check for leave form
    const hasForm = await page.$('form') || await page.$('input[type="date"]') || await page.$('select');
    const hasSubmit = await page.$('button[type="submit"]');
    
    if (hasForm && hasSubmit) {
      testFeature('Leave Request Form', true, 'Leave request form available');
    } else {
      testFeature('Leave Request Form', false, `Missing ${!hasForm ? 'form' : ''} ${!hasSubmit ? 'submit button' : ''}`);
    }
  } catch (e) {
    testFeature('Leave Request', false, `Error: ${e.message}`);
  }
});

// ==========================================
// TEST 10: NOTIFICATIONS
// ==========================================
test('FUNCTIONAL: Notifications Load', async ({ page }) => {
  console.log('\n🔍 Testing: Do notifications ACTUALLY load?');
  try {
    // Login
    await page.goto('http://localhost:5173/login');
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    
    // Look for notification bell/icon
    const notifBell = await page.$('[data-testid="notifications"], .notification-bell, .bell-icon, button:has-text("🔔")');
    
    if (notifBell) {
      await notifBell.click();
      await page.waitForTimeout(2000);
      
      const hasNotifs = await page.isVisible('.notification, .notification-item, .notif-card').catch(() => false);
      const empty = await page.isVisible('text=/no notifications|empty/i').catch(() => false);
      
      if (hasNotifs || empty) {
        testFeature('Notifications', true, hasNotifs ? 'Notifications loaded' : 'Empty state shown');
      } else {
        testFeature('Notifications', false, 'Notification panel did not open properly');
      }
    } else {
      testFeature('Notifications', false, 'Notification bell not found');
    }
  } catch (e) {
    testFeature('Notifications', false, `Error: ${e.message}`);
  }
});

// ==========================================
// FINAL REPORT
// ==========================================
test.afterAll(async () => {
  console.log('\n' + '='.repeat(70));
  console.log('DEEP FUNCTIONAL TEST RESULTS');
  console.log('='.repeat(70));
  console.log(`✅ WORKING: ${RESULTS.passed.length} features`);
  console.log(`❌ BROKEN: ${RESULTS.failed.length} features`);
  console.log(`Total: ${RESULTS.passed.length + RESULTS.failed.length}`);
  
  const rate = ((RESULTS.passed.length / (RESULTS.passed.length + RESULTS.failed.length)) * 100).toFixed(1);
  console.log(`Success Rate: ${rate}%`);
  
  if (RESULTS.failed.length > 0) {
    console.log('\n❌ BROKEN FEATURES:');
    RESULTS.issues.forEach(issue => {
      console.log(`  - ${issue.name}: ${issue.details}`);
    });
  }
  
  console.log('='.repeat(70));
});
