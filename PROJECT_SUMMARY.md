# AI Virtual HR Management System - Project Summary

## What This Application Does

This is a complete Human Resources management platform that helps companies hire and manage employees using AI-powered tools. It connects job seekers with employers and streamlines the entire recruitment process.

## User Types and Their Capabilities

### 1. Candidates (Job Seekers)
- Create an account and build a profile
- Upload their resume (PDF/DOCX) - AI automatically extracts skills and experience
- Browse available job listings
- Apply for jobs with one click
- Track application status (Applied → Under Review → Shortlisted → Interview → Hired/Rejected)
- Take AI-powered video interviews with generated questions
- View upcoming interview schedules
- Chat with an AI assistant for career advice

### 2. HR Managers
- View all candidates and their applications in a pipeline
- Review AI-generated resume scores for each applicant
- Shortlist or reject candidates
- Schedule interviews with automated email notifications
- Conduct or review AI-evaluated video interviews
- Generate hiring reports and analytics
- View department statistics and hiring funnel metrics

### 3. Admins
- Everything HR can do, plus:
- Manage all user accounts (create, edit roles, delete, activate/deactivate)
- Create and edit job postings
- View system-wide analytics and audit logs
- Configure system settings
- Export job data to CSV
- Monitor all system activity

### 4. Employees (Hired Staff)
- View their employee dashboard
- Request time off/leave
- View and download payslips
- See company organizational chart
- Access employee-only resources

## Main Pages and Features

**Public Pages:**
- Login / Register / Forgot Password

**Candidate Pages:**
- Dashboard (application stats, upcoming interviews, profile completion)
- Job Listings (browse and filter open positions)
- My Applications (track all submitted applications)
- My Interviews (scheduled interviews with preparation materials)
- Profile (edit personal details)
- Resume Upload (AI-powered parsing and scoring)
- AI Chatbot (career guidance)

**HR Pages:**
- Dashboard (hiring metrics, pending reviews)
- Candidates Pipeline (manage all applicants)
- Interviews (schedule and manage interviews)
- Reports (hiring analytics, department stats)
- Job Applications (view applications per job)

**Admin Pages:**
- Dashboard (system-wide statistics)
- User Management (all user accounts)
- Job Management (create/edit/delete jobs, AI-generated descriptions)
- Analytics (detailed system metrics)
- Audit Logs (track all system actions)
- Settings (system configuration)

**Employee Pages:**
- Dashboard (employee-specific info)
- Leave Requests (request and track time off)
- Payslips (view and download salary slips)
- Organization Chart (view company structure)

## User Journey (Candidate Example)

1. **Landing**: User visits the site and sees login/register options
2. **Registration**: Creates a candidate account (immediately active)
3. **Profile Setup**: Uploads resume → AI extracts skills and calculates match scores
4. **Job Search**: Browses open positions, filters by department/location
5. **Application**: Clicks "Apply" on a job → One-click application with resume
6. **Tracking**: Views "My Applications" to see status updates
7. **Interview**: If shortlisted, receives AI-generated interview questions
8. **Completion**: Takes video interview → AI evaluates responses → HR reviews
9. **Result**: Receives hiring decision via status update

## Technical Stack

- **Frontend**: React 18, Vite, React Router, TanStack Query, Tailwind CSS, Recharts
- **Backend**: FastAPI, SQLAlchemy, PostgreSQL, Redis (caching), JWT authentication
- **AI Features**: Resume parsing, skill extraction, interview question generation, interview evaluation
- **Security**: XSS protection, SQL injection protection, rate limiting, audit logging
