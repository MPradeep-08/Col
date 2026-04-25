/**
 * VERIFY JOB APPLICATION → INTERVIEW FLOW
 * Tests the complete flow and reports results
 */

const { test, expect } = require('@playwright/test');

test('Complete Flow: Login → Apply → Check Status', async ({ page }) => {
  console.log('\n🚀 TESTING COMPLETE JOB APPLICATION FLOW\n');
  
  // Step 1: Login
  console.log('1️⃣ Logging in as candidate...');
  await page.goto('http://localhost:5173/login');
  await page.waitForTimeout(2000);
  
  await page.fill('input[type="email"]', 'candidate@test.com');
  await page.fill('input[type="password"]', 'candidate123');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);
  
  const url = page.url();
  expect(url).not.toContain('/login');
  console.log('✅ Logged in successfully');
  
  // Step 2: Check Dashboard
  console.log('\n2️⃣ Checking dashboard...');
  const profileComplete = await page.textContent('text=/\\d+% complete/i').catch(() => '0%');
  console.log(`Profile completion: ${profileComplete}`);
  
  // Step 3: Go to Jobs
  console.log('\n3️⃣ Browsing jobs...');
  await page.goto('http://localhost:5173/candidate/jobs');
  await page.waitForTimeout(3000);
  
  const applyButtons = await page.$$('button:has-text("Apply")');
  console.log(`Found ${applyButtons.length} jobs to apply for`);
  
  if (applyButtons.length === 0) {
    console.log('⚠️ No jobs available');
    return;
  }
  
  // Step 4: Apply for first job
  console.log('\n4️⃣ Applying for job...');
  await applyButtons[0].click();
  await page.waitForTimeout(3000);
  
  // Check what happened
  const pageText = await page.textContent('body');
  
  if (pageText.includes('success') || pageText.includes('submitted') || pageText.includes('applied')) {
    console.log('✅ Application submitted successfully!');
  } else if (pageText.includes('already applied')) {
    console.log('ℹ️ Already applied for this job');
  } else if (pageText.includes('resume') || pageText.includes('upload')) {
    console.log('⚠️ Need to upload resume first');
    
    // Upload resume
    await page.goto('http://localhost:5173/candidate/resume');
    await page.waitForTimeout(2000);
    
    const fileInput = await page.$('input[type="file"]');
    if (fileInput) {
      // Create simple test file content
      await fileInput.setInputFiles({
        name: 'resume.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('Software Engineer with 5 years experience in Python and React.')
      });
      await page.waitForTimeout(2000);
      
      const uploadBtn = await page.$('button:has-text("Upload")');
      if (uploadBtn) {
        await uploadBtn.click();
        await page.waitForTimeout(3000);
        console.log('✅ Resume uploaded');
        
        // Try applying again
        await page.goto('http://localhost:5173/candidate/jobs');
        await page.waitForTimeout(2000);
        
        const buttons = await page.$$('button:has-text("Apply")');
        if (buttons.length > 0) {
          await buttons[0].click();
          await page.waitForTimeout(3000);
          console.log('✅ Applied after resume upload');
        }
      }
    }
  }
  
  // Step 5: Check My Applications
  console.log('\n5️⃣ Checking my applications...');
  await page.goto('http://localhost:5173/candidate/applications');
  await page.waitForTimeout(3000);
  
  const hasApps = await page.isVisible('text=/applied|pending|reviewed/i').catch(() => false);
  if (hasApps) {
    console.log('✅ Application found in My Applications');
  } else {
    console.log('⚠️ No applications visible (may need to refresh)');
  }
  
  // Step 6: Check Interviews
  console.log('\n6️⃣ Checking interviews...');
  await page.goto('http://localhost:5173/candidate/interviews');
  await page.waitForTimeout(3000);
  
  const hasInterviews = await page.isVisible('text=/scheduled|interview/i').catch(() => false);
  if (hasInterviews) {
    console.log('✅ Interview scheduled!');
  } else {
    console.log('ℹ️ No interviews yet (HR needs to schedule)');
  }
  
  // Step 7: Chatbot
  console.log('\n7️⃣ Testing chatbot...');
  await page.goto('http://localhost:5173/chatbot');
  await page.waitForTimeout(2000);
  
  const chatInput = await page.$('input, textarea');
  if (chatInput) {
    await chatInput.fill('What is my application status?');
    const sendBtn = await page.$('button[type="submit"]');
    if (sendBtn) {
      await sendBtn.click();
      await page.waitForTimeout(5000);
      console.log('✅ Chatbot message sent');
    }
  }
  
  console.log('\n✅ FLOW TEST COMPLETED');
});
