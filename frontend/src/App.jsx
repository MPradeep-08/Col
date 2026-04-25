import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import ErrorBoundary from './components/ErrorBoundary'

const queryClient = new QueryClient()

import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import Terms from './pages/Terms'
import AdminDashboard from './pages/AdminDashboard'
import AdminUsers from './pages/AdminUsers'
import AdminJobs from './pages/AdminJobs'
import AdminSettings from './pages/AdminSettings'
import AdminAnalytics from './pages/AdminAnalytics'
import HRDashboard from './pages/HRDashboard'
import HRCandidates from './pages/HRCandidates'
import HRInterviews from './pages/HRInterviews'
import HRReports from './pages/HRReports'
import HRJobApplications from './pages/HRJobApplications'
import CandidateDashboard from './pages/CandidateDashboard'
import CandidateProfile from './pages/CandidateProfile'
import MyApplications from './pages/MyApplications'
import MyInterviews from './pages/MyInterviews'
import ResumeUpload from './pages/ResumeUpload'
import JobListings from './pages/JobListings'
import EmployeeDashboard from './pages/EmployeeDashboard'
import LeaveRequest from './pages/LeaveRequest'
import Payslip from './pages/Payslip'
import AuditLogsPage from './pages/AuditLogsPage'
import Chatbot from './pages/Chatbot'
import InterviewPage from './pages/InterviewPage'
import EmployeeOrgChart from './pages/EmployeeOrgChart'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/terms" element={<Terms />} />
            
            {/* Role base redirects */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/hr" element={<Navigate to="/hr/dashboard" replace />} />
            <Route path="/candidate" element={<Navigate to="/candidate/dashboard" replace />} />
            <Route path="/employee" element={<Navigate to="/employee/dashboard" replace />} />
            <Route path="/jobs" element={<Navigate to="/candidate/jobs" replace />} />
            
            <Route path="/admin/dashboard" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
            <Route path="/admin/jobs" element={<ProtectedRoute roles={['admin', 'hr']}><AdminJobs /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute roles={['admin']}><AdminSettings /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute roles={['admin']}><AdminAnalytics /></ProtectedRoute>} />
            <Route path="/audit" element={<ProtectedRoute roles={['admin']}><AuditLogsPage /></ProtectedRoute>} />
            {/* HR Routes */}
            <Route path="/hr/dashboard" element={<ProtectedRoute roles={['hr', 'admin']}><HRDashboard /></ProtectedRoute>} />
            <Route path="/hr/candidates" element={<ProtectedRoute roles={['hr', 'admin']}><HRCandidates /></ProtectedRoute>} />
            <Route path="/hr/interviews" element={<ProtectedRoute roles={['hr', 'admin']}><HRInterviews /></ProtectedRoute>} />
            <Route path="/hr/reports" element={<ProtectedRoute roles={['hr', 'admin']}><HRReports /></ProtectedRoute>} />
            <Route path="/hr/job/:jobId/applications" element={<ProtectedRoute roles={['hr', 'admin']}><HRJobApplications /></ProtectedRoute>} />
            {/* Candidate Routes */}
            <Route path="/candidate/dashboard" element={<ProtectedRoute roles={['candidate', 'admin']}><CandidateDashboard /></ProtectedRoute>} />
            <Route path="/candidate/applications" element={<ProtectedRoute roles={['candidate', 'admin']}><MyApplications /></ProtectedRoute>} />
            <Route path="/candidate/interviews" element={<ProtectedRoute roles={['candidate', 'admin']}><MyInterviews /></ProtectedRoute>} />
            <Route path="/candidate/profile" element={<ProtectedRoute roles={['candidate', 'admin']}><CandidateProfile /></ProtectedRoute>} />
            <Route path="/candidate/resume" element={<ProtectedRoute roles={['candidate', 'admin']}><ResumeUpload /></ProtectedRoute>} />
            <Route path="/candidate/jobs" element={<ProtectedRoute roles={['candidate', 'admin']}><JobListings /></ProtectedRoute>} />
            {/* Employee Routes */}
            <Route path="/employee/dashboard" element={<ProtectedRoute roles={['employee', 'admin', 'hr']}><EmployeeDashboard /></ProtectedRoute>} />
            <Route path="/employee/leave" element={<ProtectedRoute roles={['employee', 'admin', 'hr']}><LeaveRequest /></ProtectedRoute>} />
            <Route path="/employee/payslip" element={<ProtectedRoute roles={['employee', 'admin', 'hr']}><Payslip /></ProtectedRoute>} />
            <Route path="/employee/org" element={<ProtectedRoute roles={['employee', 'admin', 'hr']}><EmployeeOrgChart /></ProtectedRoute>} />
            {/* Shared */}
            <Route path="/chatbot" element={<ProtectedRoute roles={['candidate', 'employee', 'hr', 'admin']}><Chatbot /></ProtectedRoute>} />
            <Route path="/interview/:candidateId" element={<ProtectedRoute roles={['candidate', 'hr', 'admin']}><InterviewPage /></ProtectedRoute>} />
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
    </QueryClientProvider>
  )
}
