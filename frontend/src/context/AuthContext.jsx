import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // 1. Session Restoration on Mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const userData = await api.get('/auth/me')
        setUser(userData)
      } catch (err) {
        // Not logged in or expired
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    restoreSession()
  }, [])

  const login = (userData) => {
    setUser(userData)
    toast.success('Access Granted')
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
      setUser(null)
      toast.success('Session Terminated')
    } catch (err) {
      setUser(null)
    } finally {
       window.location.href = '/login'
    }
  }

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      isAuthenticated: !!user,
      loading,
      isAdmin: user?.role === 'admin',
      isHR: user?.role === 'hr',
      isCandidate: user?.role === 'candidate',
      isEmployee: user?.role === 'employee'
    }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
