/**
 * DEEP LIVE CANDIDATE TESTING
 * Tests every feature by ACTUALLY using it
 * Reports what works and what doesn't
 */

const { test, expect } = require('@playwright/test');

const TEST_RESULTS = {
  passed: [],
  failed: [],
  details: []
};

function log(testName, passed, details) {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  TEST_RESULTS[passed ? 'passed' : 'failed'].push(testName);
  TEST_RESULTS.details.push({ test: testName, passed, details });
  console.log(`${status}: ${testName}`);
  if (details) console.log(`   ${details}`);
}

test.describe('🔴 DEEP LIVE CANDIDATE TESTING', () => {
  
  test('Complete Deep Test', async ({ page }) => {
    console.log('\n' + '='.repeat(70));
    console.log('STARTING DEEP LIVE CANDIDATE TESTING');
    console.log('='.repeat(70) + '\n');
    
    // ==========================================
    // TEST 1: LOGIN
    // ==========================================
    console.log('\n📍 TEST 1: Login');
    try {
      await page.goto('http://localhost:5173/login');
      await page.waitForTimeout(2000);
      
      // Fill credentials
      await page.fill('input[type="email"]', 'candidate@test.com');
      await page.fill('input[type="password"]', 'candidate123');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(3000);
      
      const url = page.url();
      const passed = !url.includes('/login');
      log('Login', passed, passed ? `Redirected to ${url}` : 'Still on login page');
      
      if (!passed) {
        console.log('❌ Cannot continue - login failed');
        return;
      }
    } catch (e) {
      log('Login', false, e.message);
      return;
    }
    
    // ==========================================
    // TEST 2: Dashboard - Profile Completion
    // ==========================================
    console.log('\n📍 TEST 2: Dashboard Profile Completion %');
    try {
      const completionText = await page.textContent('text=/\\d+% complete/i').catch(() => null);
      
      if (completionText) {
        const percentage = completionText.match(/(\d+)%/)?.[1];
        log('Profile Completion Display', true, `Shows ${percentage}% complete`);
        
        // Store for later comparison
        global.profileCompletion = parseInt(percentage);
      } else {
        log('Profile Completion Display', false, 'No completion % found on dashboard');
      }
    } catch (e) {
      log('Profile Completion Display', false, e.message);
    }
    
    // ==========================================
    // TEST 3: Dashboard - Stats
    // ==========================================
    console.log('\n📍 TEST 3: Dashboard Stats');
    try {
      const statsSection = await page.isVisible('text=/applications|interviews|stats/i').catch(() => false);
      log('Dashboard Stats', statsSection, statsSection ? 'Stats section visible' : 'Stats not found');
    } catch (e) {
      log('Dashboard Stats', false, e.message);
    }
    
    // ==========================================
    // TEST 4: Profile Page - View & Update
    // ==========================================
    console.log('\n📍 TEST 4: Profile Page');
    try {
      await page.goto('http://localhost:5173/candidate/profile');
      await page.waitForTimeout(3000);
      
      // Check if profile loads
      const hasNameField = await page.isVisible('input[type="text"]').catch(() => false);
      const hasEmailField = await page.isVisible('input[type="email"]').catch(() => false);
      
      if (hasNameField && hasEmailField) {
        log('Profile Page Load', true, 'Form fields visible');
        
        // Try to update phone
        const phoneInput = await page.$('input[type="tel"], input[name="phone"]');
        if (phoneInput) {
          const testPhone = '9876543210';
          await phoneInput.fill(testPhone);
          
          const saveBtn = await page.$('button:has-text("Save"), button:has-text("Update")');
          if (saveBtn) {
            await saveBtn.click();
            await page.waitForTimeout(3000);
            
            const successMsg = await page.isVisible('text=/success|updated|saved/i').catch(() => false);
            log('Profile Update', successMsg, successMsg ? 'Update saved successfully' : 'No success message');
          } else {
            log('Profile Update', false, 'Save button not found');
          }
        } else {
          log('Profile Update', false, 'Phone field not found');
        }
      } else {
        log('Profile Page Load', false, 'Form fields not visible');
      }
    } catch (e) {
      log('Profile Page', false, e.message);
    }
    
    // ==========================================
    // TEST 5: Resume Upload
    // ==========================================
    console.log('\n📍 TEST 5: Resume Upload');
    let resumeUploaded = false;
    try {
      await page.goto('http://localhost:5173/candidate/resume');
      await page.waitForTimeout(3000);
      
      const fileInput = await page.$('input[type="file"]');
      if (fileInput) {
        log('Resume Upload Page', true, 'File input found');
        
        // Create a simple test file
        const fs = require('fs');
        const path = require('path');
        const testFile = path.join(__dirname, 'test-resume-live.txt');
        fs.writeFileSync(testFile, 'Software Engineer with 5 years experience in Python, React, and Node.js. Bachelor degree in Computer Science.');
        
        await fileInput.setInputFiles(testFile);
        await page.waitForTimeout(2000);
        
        const uploadBtn = await page.$('button:has-text("Upload"), button:has-text("Submit")');
        if (uploadBtn) {
          await uploadBtn.click();
          await page.waitForTimeout(4000);
          
          const success = await page.isVisible('text=/success|uploaded|analyzing|parsed/i').catch(() => false);
          const error = await page.isVisible('text=/error|failed/i').catch(() => false);
          
          if (success) {
            resumeUploaded = true;
            log('Resume Upload', true, 'Upload successful');
          } else if (error) {
            log('Resume Upload', false, 'Upload failed - may need real PDF');
          } else {
            log('Resume Upload', false, 'Unknown status');
          }
        } else {
          log('Resume Upload', false, 'Upload button not found');
        }
        
        fs.unlinkSync(testFile);
      } else {
        log('Resume Upload Page', false, 'No file input found');
      }
    } catch (e) {
      log('Resume Upload', false, e.message);
    }
    
    // ==========================================
    // TEST 6: Browse Jobs
    // ==========================================
    console.log('\n📍 TEST 6: Browse Jobs');
    try {
      await page.goto('http://localhost:5173/candidate/jobs');
      await page.waitForTimeout(3000);
      
      const jobCards = await page.$$('button:has-text("Apply"), button:has-text("Apply Now")');
      const hasJobs = jobCards.length > 0;
      
      log('Job Listings', hasJobs, hasJobs ? `${jobCards.length} jobs found` : 'No jobs available');
      
      global.jobsAvailable = hasJobs;
      global.applyButtons = jobCards;
    } catch (e) {
      log('Job Listings', false, e.message);
      global.jobsAvailable = false;
    }
    
    // ==========================================
    // TEST 7: Apply for Job
    // ==========================================
    console.log('\n📍 TEST 7: Apply for Job');
    if (global.jobsAvailable && global.applyButtons?.length > 0) {
      try {
        await global.applyButtons[0].click();
        await page.waitForTimeout(3000);
        
        const pageText = await page.textContent('body');
        
        if (pageText.includes('success') || pageText.includes('submitted') || pageText.includes('applied')) {
          log('Job Application', true, 'Application submitted successfully');
          global.applicationSubmitted = true;
        } else if (pageText.includes('already applied')) {
          log('Job Application', true, 'Already applied (acceptable)');
          global.applicationSubmitted = true;
        } else if (pageText.includes('resume') || pageText.includes('profile')) {
          log('Job Application', false, 'Blocked - resume required');
          global.applicationSubmitted = false;
        } else {
          log('Job Application', false, 'Unknown result');
          global.applicationSubmitted = false;
        }
      } catch (e) {
        log('Job Application', false, e.message);
        global.applicationSubmitted = false;
      }
    } else {
      log('Job Application', false, 'No jobs available to apply');
    }
    
    // ==========================================
    // TEST 8: My Applications
    // ==========================================
    console.log('\n📍 TEST 8: My Applications');
    try {
      await page.goto('http://localhost:5173/candidate/applications');
      await page.waitForTimeout(3000);
      
      const hasApps = await page.isVisible('text=/applied|pending|reviewed|interview/i').catch(() => false);
      const emptyState = await page.isVisible('text=/no applications|empty/i').catch(() => false);
      
      if (hasApps) {
        log('My Applications', true, 'Applications list visible');
      } else if (emptyState) {
        log('My Applications', true, 'Empty state shown (no applications yet)');
      } else {
        log('My Applications', false, 'Cannot determine status');
      }
    } catch (e) {
      log('My Applications', false, e.message);
    }
    
    // ==========================================
    // TEST 9: Interviews
    // ==========================================
    console.log('\n📍 TEST 9: Interviews');
    try {
      await page.goto('http://localhost:5173/candidate/interviews');
      await page.waitForTimeout(3000);
      
      const hasInterviews = await page.isVisible('text=/scheduled|interview|join/i').catch(() => false);
      const emptyState = await page.isVisible('text=/no interviews|empty/i').catch(() => false);
      
      if (hasInterviews) {
        log('Interviews', true, 'Interviews visible');
        
        // Try to join
        const joinBtn = await page.$('button:has-text("Join"), a:has-text("Join")');
        if (joinBtn) {
          await joinBtn.click();
          await page.waitForTimeout(3000);
          
          const hasQuestions = await page.isVisible('text=/question|answer/i').catch(() => false);
          log('Interview Questions', hasQuestions, hasQuestions ? 'Questions loaded' : 'No questions');
        }
      } else if (emptyState) {
        log('Interviews', true, 'Empty state (HR needs to schedule)');
      } else {
        log('Interviews', false, 'Cannot determine status');
      }
    } catch (e) {
      log('Interviews', false, e.message);
    }
    
    // ==========================================
    // TEST 10: Chatbot
    // ==========================================
    console.log('\n📍 TEST 10: Chatbot');
    try {
      await page.goto('http://localhost:5173/chatbot');
      await page.waitForTimeout(3000);
      
      const chatInput = await page.$('input, textarea');
      const sendBtn = await page.$('button[type="submit"], button:has-text("Send")');
      
      if (chatInput && sendBtn) {
        await chatInput.fill('What is my application status?');
        await sendBtn.click();
        await page.waitForTimeout(5000);
        
        const hasResponse = await page.isVisible('.message, .response, .chat-message, .bot-message').catch(() => false);
        log('Chatbot', hasResponse, hasResponse ? 'Bot responded' : 'No response');
      } else {
        log('Chatbot', false, 'Chat interface not found');
      }
    } catch (e) {
      log('Chatbot', false, e.message);
    }
    
    // ==========================================
    // TEST 11: Logout
    // ==========================================
    console.log('\n📍 TEST 11: Logout');
    try {
      const logoutBtn = await page.$('button:has-text("Logout"), a:has-text("Logout")');
      if (logoutBtn) {
        await logoutBtn.click();
        await page.waitForTimeout(3000);
        
        const url = page.url();
        const loggedOut = url.includes('/login');
        log('Logout', loggedOut, loggedOut ? 'Redirected to login' : 'Still logged in');
      } else {
        log('Logout', false, 'Logout button not found');
      }
    } catch (e) {
      log('Logout', false, e.message);
    }
    
    // ==========================================
    // FINAL SUMMARY
    // ==========================================
    console.log('\n' + '='.repeat(70));
    console.log('DEEP LIVE CANDIDATE TEST RESULTS');
    console.log('='.repeat(70));
    console.log(`✅ PASSED: ${TEST_RESULTS.passed.length}`);
    console.log(`❌ FAILED: ${TEST_RESULTS.failed.length}`);
    console.log(`Total: ${TEST_RESULTS.passed.length + TEST_RESULTS.failed.length}`);
    
    const rate = ((TEST_RESULTS.passed.length / (TEST_RESULTS.passed.length + TEST_RESULTS.failed.length)) * 100).toFixed(1);
    console.log(`Success Rate: ${rate}%`);
    
    if (TEST_RESULTS.failed.length > 0) {
      console.log('\n❌ FAILED TESTS:');
      TEST_RESULTS.details.filter(d => !d.passed).forEach(d => {
        console.log(`  - ${d.test}: ${d.details}`);
      });
    }
    
    console.log('\n✅ PASSED TESTS:');
    TEST_RESULTS.details.filter(d => d.passed).forEach(d => {
      console.log(`  - ${d.test}: ${d.details}`);
    });
    
    console.log('='.repeat(70));
  });
});
