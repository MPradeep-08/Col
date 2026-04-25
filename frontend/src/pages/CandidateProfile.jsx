import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { User, Mail, Phone, Shield, Save, Loader2, AlertCircle, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CandidateProfile() {
  const { user, updateUser, logout } = useAuth()
  const [form, setForm] = useState({ full_name: '', email: '', phone: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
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
        if (updateUser) updateUser(profileData)
      })
      .catch(e => {
        const msg = typeof e === 'string' ? e : (e.response?.data?.detail || 'Failed to load profile')
        setError(msg)
      })
      .finally(() => setLoading(false))
    document.title = "My Profile | AI Virtual HR"
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    const cleanPhone = form.phone.replace(/\D/g, '')
    if (cleanPhone && cleanPhone.length !== 10) {
      setError('Phone number must be exactly 10 digits')
      setSaving(false)
      return
    }

    try {
      const emailChanged = form.email.toLowerCase().trim() !== user?.email?.toLowerCase()
      await api.put('/candidate/profile', {
        ...form,
        phone: cleanPhone
      })
      
      if (emailChanged) {
         toast.success('Profile updated! Re-authentication required.')
         setTimeout(() => {
           logout()
         }, 2000)
         return
       }

      if (updateUser) updateUser({ ...form, phone: cleanPhone })
      toast.success('Profile updated successfully!')
    } catch (e) {
      setError(typeof e === 'string' ? e : (e.response?.data?.detail || 'Failed to save changes'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout>
      <div className="max-w-4xl space-y-8">
        <header>
          <h1 className="text-2xl font-bold text-slate-900 font-outfit">Account Settings</h1>
          <p className="text-slate-500 font-medium">Manage your personal information and security preferences.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar Info */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm text-center">
              <div className="w-24 h-24 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl font-bold font-outfit">
                {form.full_name?.charAt(0) || 'U'}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{form.full_name || 'Guest User'}</h3>
              <p className="text-sm text-slate-500 mb-6">{form.email}</p>
              <div className="pt-6 border-t border-slate-50">
                 <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-widest rounded-full">Active Account</span>
              </div>
            </div>

            <div className="bg-slate-900 p-6 rounded-3xl text-white relative overflow-hidden">
               <div className="relative z-10">
                 <div className="flex items-center gap-2 mb-4">
                   <Shield size={18} className="text-blue-400" />
                   <h4 className="font-bold text-sm uppercase tracking-wider">Privacy Note</h4>
                 </div>
                 <p className="text-xs text-slate-400 leading-relaxed">Your personal data is encrypted and only visible to authorized HR managers during active applications.</p>
               </div>
               <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
            </div>
          </div>

          {/* Main Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              {loading ? (
                <div className="p-12 space-y-6">
                   <div className="h-12 bg-slate-50 animate-pulse rounded-xl" />
                   <div className="h-12 bg-slate-50 animate-pulse rounded-xl" />
                   <div className="h-12 bg-slate-50 animate-pulse rounded-xl" />
                </div>
              ) : (
                <form onSubmit={handleSave} className="p-8 space-y-6">
                  {error && (
                    <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm font-medium animate-in fade-in slide-in-from-top-2">
                      <AlertCircle size={18} />
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                          type="text" 
                          name="full_name"
                          data-testid="profile-name-input"
                          required
                          className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium text-slate-700"
                          value={form.full_name}
                          onChange={e => setForm({...form, full_name: e.target.value})}
                          placeholder="John Doe"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                          type="email" 
                          name="email"
                          data-testid="profile-email-input"
                          required
                          className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium text-slate-700"
                          value={form.email}
                          onChange={e => setForm({...form, email: e.target.value})}
                          placeholder="john@example.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                          type="text" 
                          name="phone"
                          data-testid="profile-phone-input"
                          className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium text-slate-700"
                          value={form.phone}
                          onChange={e => setForm({...form, phone: e.target.value})}
                          placeholder="1234567890"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                    <p className="text-xs text-amber-700 font-medium leading-relaxed">
                      <strong>Security Notice:</strong> Updating your email address will invalidate your current session. You will be logged out and required to sign in again with your new credentials.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-50 flex justify-end">
                    <button 
                      type="submit" 
                      disabled={saving}
                      data-testid="profile-update-button"
                      className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-70"
                    >
                      {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={18} />}
                      {saving ? 'Saving...' : 'Update Profile'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
