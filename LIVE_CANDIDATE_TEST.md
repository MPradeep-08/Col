# LIVE CANDIDATE MODULE TESTING
## Real-time verification of every feature

---

## TEST 1: LOGIN (Starting Point)
**Action:** Navigate to login, enter credentials, submit
**Expected:** Redirect to dashboard
**Test:** Check if user is authenticated

## TEST 2: DASHBOARD - Profile Completion Display
**Action:** View dashboard, check profile % shown
**Expected:** Shows real completion % based on resume_text
**Test:** Verify matches what backend calculates

## TEST 3: DASHBOARD - Stats Display  
**Action:** Check stats section
**Expected:** Shows total applications, interviews scheduled
**Test:** Verify numbers match database

## TEST 4: DASHBOARD - Navigation Links
**Action:** Click all sidebar links
**Expected:** Navigate to correct pages
**Test:** Each link works

## TEST 5: PROFILE PAGE - View Data
**Action:** Open profile page
**Expected:** Shows current user data
**Test:** Data loads from API

## TEST 6: PROFILE PAGE - Update Data
**Action:** Update phone number, click save
**Expected:** Success message, data persists
**Test:** Refresh and verify saved

## TEST 7: RESUME UPLOAD - Upload File
**Action:** Select PDF file, upload
**Expected:** File saved, parsed, resume_text populated
**Test:** Check if can apply for jobs after

## TEST 8: JOBS - Browse Listings
**Action:** Open jobs page
**Expected:** Job cards display
**Test:** Jobs load from API

## TEST 9: JOBS - Apply with Resume
**Action:** Click Apply on job (after resume uploaded)
**Expected:** Application submits, success message
**Test:** Check My Applications shows it

## TEST 10: JOBS - Apply without Resume
**Action:** Try apply without resume
**Expected:** Error message about resume required
**Test:** Cannot apply until resume uploaded

## TEST 11: MY APPLICATIONS - View List
**Action:** Open My Applications
**Expected:** Shows applied jobs with status
**Test:** Data matches applications table

## TEST 12: INTERVIEWS - View List
**Action:** Open Interviews
**Expected:** Shows scheduled interviews or empty state
**Test:** HR can schedule, candidate can see

## TEST 13: INTERVIEWS - Join Interview
**Action:** Click Join on scheduled interview
**Expected:** Opens interview page with questions
**Test:** Can view and answer questions

## TEST 14: CHATBOT - Send Message
**Action:** Type message, send
**Expected:** Bot responds
**Test:** Response appears in chat

## TEST 15: LOGOUT
**Action:** Click logout
**Expected:** Redirect to login, session cleared
**Test:** Cannot access protected pages

---

## VERIFICATION CHECKLIST

- [ ] Login works
- [ ] Profile completion % is accurate
- [ ] Stats are real (not hardcoded)
- [ ] Profile updates save
- [ ] Resume uploads work
- [ ] Can apply for jobs after resume
- [ ] Applications appear in My Applications
- [ ] Interviews visible if scheduled
- [ ] Chatbot responds
- [ ] Logout works

**Status:** ⏳ TESTING IN PROGRESS
