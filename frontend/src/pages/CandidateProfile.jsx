import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function CandidateProfile() {
  const { user, updateUser, logout } = useAuth()
    const [form, setForm] = useState({ full_name: '', email: '', phone: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/candidate/profile')
      .then(r => {
        const profileData = {
          full_name: r.full_name || '',
          email: r.email || '',
          phone: r.phone || ''
        }
        setForm(profileData)
        // Also ensure AuthContext is in sync with latest profile
        updateUser(profileData)
      })
      .catch(e => setError(typeof e === 'string' ? e : 'Failed to load profile'))
      .finally(() => setLoading(false))
    document.title = "Profile | HR Platform"
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    // Phone validation
    const cleanPhone = form.phone.replace(/\D/g, '')
    if (cleanPhone && cleanPhone.length !== 10) {
      setError('Phone number must be exactly 10 digits')
      setSaving(false)
      return
    }

    try {
      const emailChanged = form.email !== user.email
      await api.put('/candidate/profile', {
        ...form,
        phone: cleanPhone
      })
      
      if (emailChanged) {
         setSuccess('Profile updated! Please login with your new email.')
         setTimeout(() => {
           logout()
           window.location.href = '/login'
         }, 2000)
         return
       }

      updateUser({ ...form, full_name: form.full_name, phone: cleanPhone })
      setSuccess('Profile updated successfully!')
      setForm({ ...form, phone: cleanPhone })
    } catch (e) {
      setError(typeof e === 'string' ? e : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const navLinks = [
    { to: '/candidate/dashboard', label: 'Dashboard', icon: '⊞' },
    { to: '/candidate/profile', label: 'My Profile', icon: '👤' },
    { to: '/candidate/resume', label: 'Resume', icon: '📄' },
    { to: '/candidate/jobs', label: 'Browse Jobs', icon: '🔍' },
    { to: '/candidate/applications', label: 'My Applications', icon: '📋' },
    { to: '/candidate/interviews', label: 'Interviews', icon: '📅' },
  ]

  return (
    <Layout title="My Profile" navLinks={navLinks}>
      <div style={{ maxWidth: '600px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#0F172A', marginBottom: '24px' }}>Account Settings</h2>
        
        {loading ? (
          <div style={{ background: 'white', padding: '32px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
            <div style={{ height: '40px', background: '#F1F5F9', borderRadius: '6px', marginBottom: '20px' }} className="animate-pulse"></div>
            <div style={{ height: '40px', background: '#F1F5F9', borderRadius: '6px', marginBottom: '20px' }} className="animate-pulse"></div>
            <div style={{ height: '40px', background: '#F1F5F9', borderRadius: '6px' }} className="animate-pulse"></div>
          </div>
        ) : (
          <div style={{ background: 'white', padding: '32px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
            {success && <div style={{ marginBottom: '20px', padding: '12px', background: '#ECFDF5', border: '1px solid #D1FAE5', color: '#065F46', borderRadius: '8px', fontSize: '14px' }}>{success}</div>}
            {error && <div style={{ marginBottom: '20px', padding: '12px', background: '#FEF2F2', border: '1px solid #FEE2E2', color: '#991B1B', borderRadius: '8px', fontSize: '14px' }}>{error}</div>}
            
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>FULL NAME</label>
                <input 
                  type="text" 
                  value={form.full_name}
                  onChange={e => setForm({...form, full_name: e.target.value})}
                  style={{ width: '100%', height: '44px', padding: '0 16px', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '14px', outline: 'none' }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>EMAIL ADDRESS</label>
                <input 
                  type="email" 
                  value={form.email}
                  onChange={e => setForm({...form, email: e.target.value})}
                  style={{ width: '100%', height: '44px', padding: '0 16px', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '14px', outline: 'none' }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>PHONE NUMBER</label>
                <input 
                  type="text" 
                  placeholder="+1 (555) 000-0000"
                  value={form.phone}
                  onChange={e => setForm({...form, phone: e.target.value})}
                  style={{ width: '100%', height: '44px', padding: '0 16px', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '14px', outline: 'none' }}
                />
              </div>

              <div style={{ marginTop: '8px', padding: '16px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.5' }}>
                  Updating your email address will change your login credentials. You will need to sign in again after saving.
                </div>
              </div>

              <button 
                type="submit" 
                disabled={saving}
                style={{ 
                  height: '44px', background: '#1E40AF', color: 'white', border: 'none', 
                  borderRadius: '8px', fontSize: '14px', fontWeight: '600', cursor: 'pointer',
                  opacity: saving ? 0.7 : 1, transition: 'background 0.2s'
                }}
              >
                {saving ? 'Saving Changes...' : 'Save Profile'}
              </button>
            </form>
          </div>
        )}
      </div>
    </Layout>
  )
}
