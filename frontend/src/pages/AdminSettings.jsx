import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import api from '../services/api'

export default function AdminSettings() {
  const [health, setHealth] = useState({ version: '1.0.0', status: 'Healthy', db_connected: true })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/health')
      .then(res => setHealth(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
    document.title = "Settings | Admin | HR Platform"
  }, [])

  const navLinks = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: '⊞' },
    { to: '/admin/users', label: 'User Management', icon: '👥' },
    { to: '/admin/jobs', label: 'Job Postings', icon: '💼' },
    { to: '/hr/candidates', label: 'Candidates', icon: '👤' },
    { to: '/hr/interviews', label: 'Interviews', icon: '📅' },
    { to: '/hr/reports', label: 'Reports', icon: '📊' },
    { to: '/audit', label: 'Audit Logs', icon: '📋' },
    { to: '/admin/settings', label: 'Settings', icon: '⚙️' },
  ]

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    alert('Copied to clipboard!')
  }

  return (
    <Layout title="System Settings" navLinks={navLinks}>
      <div style={{ maxWidth: '900px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#0F172A', marginBottom: '32px' }}>System Settings</h2>

        {/* Section 1: Platform Info */}
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '32px', marginBottom: '32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0F172A', marginBottom: '24px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>Platform Info</h3>
          <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>Platform Name</dt>
              <dd style={{ fontSize: '15px', fontWeight: '600', color: '#0F172A', margin: 0 }}>AI HR Recruitment Platform</dd>
            </div>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>Version</dt>
              <dd style={{ fontSize: '15px', fontWeight: '600', color: '#0F172A', margin: 0 }}>{health.version}</dd>
            </div>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>Environment</dt>
              <dd style={{ fontSize: '15px', fontWeight: '600', color: '#059669', margin: 0 }}>Development</dd>
            </div>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>Database Status</dt>
              <dd style={{ fontSize: '15px', fontWeight: '600', color: health.db_connected ? '#059669' : '#DC2626', margin: 0 }}>
                {health.db_connected ? 'Connected' : 'Disconnected'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Section 2: Security Settings */}
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '32px', marginBottom: '32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0F172A', marginBottom: '24px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>Security Settings</h3>
          <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>JWT Expiry</dt>
              <dd style={{ fontSize: '14px', color: '#0F172A', margin: 0 }}>15 minutes</dd>
            </div>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>Refresh Token</dt>
              <dd style={{ fontSize: '14px', color: '#0F172A', margin: 0 }}>7 days</dd>
            </div>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>MFA Status</dt>
              <dd style={{ fontSize: '14px', color: '#0F172A', margin: 0 }}>Available for Admin/HR roles</dd>
            </div>
            <div>
              <dt style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>Password Policy</dt>
              <dd style={{ fontSize: '14px', color: '#0F172A', margin: 0 }}>Min 8 characters</dd>
            </div>
          </dl>
        </div>

        {/* Section 3: Test Accounts */}
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', overflow: 'hidden', marginBottom: '32px' }}>
          <div style={{ padding: '24px', borderBottom: '1px solid #F1F5F9' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0F172A', margin: 0 }}>Test Accounts (Development)</h3>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#F8FAFC' }}>
              <tr>
                <th style={{ padding: '12px 24px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Role</th>
                <th style={{ padding: '12px 24px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Email</th>
                <th style={{ padding: '12px 24px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Password</th>
                <th style={{ padding: '12px 24px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {[
                { role: 'admin', email: 'admin@hr.com', pass: 'Admin123!', status: 'Active' },
                { role: 'hr', email: 'hr@company.com', pass: 'password123', status: 'Active' },
                { role: 'candidate', email: 'john@example.com', pass: 'password123', status: 'Active' },
                { role: 'employee', email: 'jane@company.com', pass: 'password123', status: 'Active' }
              ].map((acc) => (
                <tr key={acc.role} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '16px 24px', fontSize: '13px', fontWeight: '700', color: '#0F172A', textTransform: 'capitalize' }}>{acc.role}</td>
                  <td style={{ padding: '16px 24px', fontSize: '13px', color: '#64748B' }}>{acc.email}</td>
                  <td style={{ padding: '16px 24px', fontSize: '13px', color: '#64748B' }}><code>{acc.pass}</code></td>
                  <td style={{ padding: '16px 24px' }}>
                    <span style={{ padding: '2px 8px', background: '#DCFCE7', color: '#15803D', borderRadius: '12px', fontSize: '11px', fontWeight: '700' }}>{acc.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Section 4: API Information */}
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0F172A', marginBottom: '24px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>API Information</h3>
          <div style={{ display: 'grid', gap: '20px' }}>
            {[
              { label: 'API Base URL', value: 'http://localhost:8001/api' },
              { label: 'Docs URL', value: 'http://localhost:8001/api/docs' },
              { label: 'Health Endpoint', value: 'http://localhost:8001/api/health' }
            ].map((api) => (
              <div key={api.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>{api.label}</div>
                  <div style={{ fontSize: '14px', color: '#0F172A' }}>{api.value}</div>
                </div>
                <button 
                  onClick={() => copyToClipboard(api.value)}
                  style={{ padding: '6px 12px', background: '#F1F5F9', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', color: '#1E40AF', cursor: 'pointer' }}
                >Copy</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}
