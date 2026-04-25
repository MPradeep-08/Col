import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PageSkeleton from './PageSkeleton'

export default function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated, loading } = useAuth()
  
  // Wait for auth check to complete before deciding to redirect
  if (loading) {
    return <PageSkeleton />
  }
  
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }
  
  if (roles && !roles.includes(user.role)) {
    const redirects = {
      admin: '/admin/dashboard',
      hr: '/hr/dashboard',
      candidate: '/candidate/dashboard',
      employee: '/employee/dashboard'
    }
    return <Navigate to={redirects[user?.role] || '/login'} replace />
  }
  
  return children
}
