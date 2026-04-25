/**
 * COMPLETE JOB APPLICATION → INTERVIEW FLOW
 * Captures screenshots at every step
 */

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Ensure screenshots directory exists
const screenshotDir = path.join(__dirname, '../screenshots/interview-flow');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

let step = 0;
async function captureStep(page, name) {
  step++;
  const fileName = `${String(step).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ 
    path: path.join(screenshotDir, fileName),
    fullPage: true 
  });
  console.log(`📸 Screenshot: ${fileName}`);
  return fileName;
}

test.describe('🎯 COMPLETE JOB APPLICATION → INTERVIEW FLOW', () => {
  
  test('Full Flow: Login → Apply → Interview', async ({ page }) => {
    console.log('\n🚀 Starting Complete Flow Test...\n');
    
    // ========== STEP 1: LOGIN ==========
    console.log('Step 1: Candidate Login');
    await page.goto('http://localhost:5173/login');
    await page.waitForLoadState('networkidle');
    await captureStep(page, '01-login-page');
    
    // Fill credentials
    await page.fill('input[type="email"]', 'candidate@test.com');
    await page.fill('input[type="password"]', 'candidate123');
    await captureStep(page, '02-login-filled');
    
    // Click login
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);
    await captureStep(page, '03-dashboard-after-login');
    
    // Check if logged in
    const url = page.url();
    if (url.includes('/login')) {
      console.log('❌ Login failed - cannot proceed with flow test');
      return;
    }
    console.log('✅ Login successful\n');
    
    // ========== STEP 2: CHECK PROFILE COMPLETION ==========
    console.log('Step 2: Check Profile Status');
    const profileCompletion = await page.textContent('text=/complete/i').catch(() => 'unknown');
    console.log(`Profile completion: ${profileCompletion}`);
    
    // If profile not complete, go to profile first
    if (profileCompletion.includes('30') || profileCompletion.includes('60')) {
      console.log('⚠️ Profile incomplete - adding phone number...');
      await page.goto('http://localhost:5173/candidate/profile');
      await page.waitForTimeout(2000);
      await captureStep(page, '04-profile-page');
      
      const phoneInput = await page.$('input[type="tel"], input[name="phone"]');
      if (phoneInput) {
        await phoneInput.fill('9876543210');
        await captureStep(page, '05-profile-phone-filled');
        
        const saveBtn = await page.$('button:has-text("Save"), button:has-text("Update")');
        if (saveBtn) {
          await saveBtn.click();
          await page.waitForTimeout(3000);
          await captureStep(page, '06-profile-saved');
        }
      }
    }
    
    // ========== STEP 3: BROWSE JOBS ==========
    console.log('\nStep 3: Browse Jobs');
    await page.goto('http://localhost:5173/candidate/jobs');
    await page.waitForTimeout(3000);
    await captureStep(page, '07-jobs-listing');
    
    // Check if jobs exist
    const jobCards = await page.$$('button:has-text("Apply"), button:has-text("Apply Now")');
    console.log(`Found ${jobCards.length} jobs with Apply buttons`);
    
    if (jobCards.length === 0) {
      console.log('⚠️ No jobs available to apply - checking for empty state...');
      const emptyState = await page.isVisible('text=/no jobs|empty/i').catch(() => false);
      if (emptyState) {
        console.log('❌ No jobs in system - cannot test application flow');
        await captureStep(page, '08-no-jobs-empty');
        return;
      }
    }
    
    // ========== STEP 4: APPLY FOR JOB ==========
    console.log('\nStep 4: Apply for First Job');
    const firstApplyBtn = jobCards[0];
    
    // Get job title before clicking
    const jobTitle = await page.$eval('h3, .job-title, [class*="title"]', el => el.textContent).catch(() => 'Unknown Job');
    console.log(`Applying for: ${jobTitle}`);
    
    await firstApplyBtn.click();
    await page.waitForTimeout(3000);
    await captureStep(page, '09-after-apply-click');
    
    // Check result
    const successMsg = await page.isVisible('text=/success|applied|submitted/i').catch(() => false);
    const errorMsg = await page.isVisible('text=/error|failed|resume|upload/i').catch(() => false);
    const alreadyApplied = await page.isVisible('text=/already applied/i').catch(() => false);
    
    if (successMsg) {
      console.log('✅ Application submitted successfully');
    } else if (alreadyApplied) {
      console.log('ℹ️ Already applied for this job (acceptable)');
    } else if (errorMsg) {
      console.log('⚠️ Application failed - may need resume upload');
      
      // Try to upload resume
      await page.goto('http://localhost:5173/candidate/resume');
      await page.waitForTimeout(2000);
      await captureStep(page, '10-resume-upload-page');
      
      // Create test file
      const testFile = path.join(__dirname, 'test-resume.txt');
      fs.writeFileSync(testFile, 'Test resume content for job application flow testing.');
      
      const fileInput = await page.$('input[type="file"]');
      if (fileInput) {
        await fileInput.setInputFiles(testFile);
        await page.waitForTimeout(2000);
        await captureStep(page, '11-resume-file-selected');
        
        // Look for upload button
        const uploadBtn = await page.$('button:has-text("Upload"), button:has-text("Submit")');
        if (uploadBtn) {
          await uploadBtn.click();
          await page.waitForTimeout(3000);
          await captureStep(page, '12-resume-uploaded');
        }
      }
      fs.unlinkSync(testFile);
      
      // Go back to jobs and try again
      await page.goto('http://localhost:5173/candidate/jobs');
      await page.waitForTimeout(2000);
      
      const applyBtns = await page.$$('button:has-text("Apply"), button:has-text("Apply Now")');
      if (applyBtns.length > 0) {
        await applyBtns[0].click();
        await page.waitForTimeout(3000);
        await captureStep(page, '13-reapply-after-resume');
      }
    }
    
    // ========== STEP 5: CHECK MY APPLICATIONS ==========
    console.log('\nStep 5: Check My Applications');
    await page.goto('http://localhost:5173/candidate/applications');
    await page.waitForTimeout(3000);
    await captureStep(page, '14-my-applications');
    
    const hasApplications = await page.isVisible('text=/applied|pending|reviewing/i').catch(() => false);
    console.log(hasApplications ? '✅ Application found in list' : '⚠️ No applications visible');
    
    // ========== STEP 6: CHECK INTERVIEWS ==========
    console.log('\nStep 6: Check My Interviews');
    await page.goto('http://localhost:5173/candidate/interviews');
    await page.waitForTimeout(3000);
    await captureStep(page, '15-my-interviews');
    
    const hasInterviews = await page.isVisible('text=/scheduled|interview|join/i').catch(() => false);
    const noInterviews = await page.isVisible('text=/no interviews|empty/i').catch(() => false);
    
    if (hasInterviews) {
      console.log('✅ Interview found!');
      
      // Try to join interview
      const joinBtn = await page.$('button:has-text("Join"), a:has-text("Join"), button:has-text("Start")');
      if (joinBtn) {
        await joinBtn.click();
        await page.waitForTimeout(3000);
        await captureStep(page, '16-interview-page');
        
        // Check for interview questions
        const hasQuestions = await page.isVisible('text=/question|answer|submit/i').catch(() => false);
        if (hasQuestions) {
          console.log('✅ Interview questions loaded');
          
          // Try to answer a question
          const answerInput = await page.$('textarea, input[type="text"]');
          if (answerInput) {
            await answerInput.fill('This is my answer to the interview question. I have experience with this technology.');
            await captureStep(page, '17-question-answered');
            
            const submitBtn = await page.$('button:has-text("Submit"), button:has-text("Next")');
            if (submitBtn) {
              await submitBtn.click();
              await page.waitForTimeout(2000);
              await captureStep(page, '18-answer-submitted');
            }
          }
        }
      }
    } else if (noInterviews) {
      console.log('ℹ️ No interviews scheduled yet (HR needs to schedule)');
    }
    
    // ========== STEP 7: CHATBOT ==========
    console.log('\nStep 7: Test Chatbot');
    await page.goto('http://localhost:5173/chatbot');
    await page.waitForTimeout(2000);
    await captureStep(page, '19-chatbot-page');
    
    const chatInput = await page.$('input, textarea');
    const sendBtn = await page.$('button:has-text("Send"), button[type="submit"]');
    
    if (chatInput && sendBtn) {
      await chatInput.fill('What is the status of my job application?');
      await captureStep(page, '20-chatbot-message-typed');
      
      await sendBtn.click();
      await page.waitForTimeout(5000);
      await captureStep(page, '21-chatbot-response');
      
      const hasResponse = await page.isVisible('.message, .response, .chat-message').catch(() => false);
      console.log(hasResponse ? '✅ Chatbot responded' : '⚠️ No chatbot response visible');
    }
    
    // ========== FINAL SUMMARY ==========
    console.log('\n' + '='.repeat(50));
    console.log('📸 SCREENSHOTS CAPTURED:');
    console.log('='.repeat(50));
    const screenshots = fs.readdirSync(screenshotDir).filter(f => f.endsWith('.png'));
    screenshots.forEach((file, i) => {
      console.log(`${i + 1}. ${file}`);
    });
    console.log('='.repeat(50));
    console.log(`Total: ${screenshots.length} screenshots`);
    console.log(`Location: ${screenshotDir}`);
    console.log('='.repeat(50));
  });
});
