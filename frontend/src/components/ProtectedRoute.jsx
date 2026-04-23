import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated } = useAuth()
  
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
