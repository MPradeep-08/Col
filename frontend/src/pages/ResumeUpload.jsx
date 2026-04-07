import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import api from '../services/api'
import HelpTooltip from '../components/HelpTooltip'
import Button from '../components/Button'

export default function ResumeUpload() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [parsedData, setParsedData] = useState(null)
  const [error, setError] = useState('')
  const [showTips, setShowTips] = useState(false)

  useEffect(() => {
    document.title = "Upload Resume | HR Platform"
  }, [])

  const handleFileChange = (e) => {
    const selected = e.target.files[0]
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
    if (selected && allowedTypes.includes(selected.type)) {
      setFile(selected)
      setError('')
    } else if (selected) {
      setError('Please select a valid PDF or Word (DOC/DOCX) file.')
    }
  }

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await api.post('/candidate/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setParsedData(res)
    } catch (e) {
      setError(typeof e === 'string' ? e : 'Upload failed')
    } finally {
      setLoading(false)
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
    <Layout title="Resume Management" navLinks={navLinks}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#0F172A', margin: 0 }}>Resume Management</h2>
        <HelpTooltip text="Upload a PDF or Word resume. Our AI will automatically extract your skills and experience." />
      </div>

      {/* Step-by-Step Guide */}
      {!parsedData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {[
            { step: 1, title: 'Prepare', desc: 'PDF or Word format' },
            { step: 2, title: 'Size', desc: 'Under 5MB' },
            { step: 3, title: 'Upload', desc: 'Drag & drop or click' },
            { step: 4, title: 'AI Parse', desc: 'Skills extracted automatically' },
          ].map((s, i) => (
            <div key={i} style={{ padding: '16px', background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#EFF6FF', color: '#1E40AF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', flexShrink: 0 }}>{s.step}</div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>{s.title}</div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
        {/* Left: Upload Section */}
        <div style={{ flex: 1, minWidth: '320px' }}>
          <div 
            style={{ 
              height: '300px', border: '2px dashed #E2E8F0', borderRadius: '12px',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              background: '#F8FAFC', cursor: 'pointer', transition: 'border-color 0.2s',
              textAlign: 'center', padding: '20px'
            }}
            onClick={() => document.getElementById('file-input').click()}
            onMouseEnter={e => e.currentTarget.style.borderColor = '#3B82F6'}
            onMouseLeave={e => e.currentTarget.style.borderColor = '#E2E8F0'}
          >
            <input id="file-input" type="file" hidden onChange={handleFileChange} accept=".pdf,.doc,.docx" />
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📄</div>
            <p style={{ fontSize: '14px', fontWeight: '500', color: '#0F172A', margin: 0 }}>{file ? file.name : 'Click to upload or drag & drop'}</p>
            <p style={{ fontSize: '12px', color: '#64748B', marginTop: '8px' }}>PDF, DOC, DOCX • Max 5MB</p>
          </div>

          {error && <div style={{ marginTop: '16px', color: '#DC2626', fontSize: '13px', padding: '12px', background: '#FEF2F2', borderRadius: '6px' }}>{error}</div>}

          <Button 
            onClick={handleUpload}
            loading={loading}
            disabled={!file}
            style={{ width: '100%', marginTop: '24px' }}
          >
            Upload & Parse Resume
          </Button>

          {/* Tips Section */}
          <div style={{ marginTop: '32px' }}>
            <button 
              onClick={() => setShowTips(!showTips)}
              style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'none', border: '1px solid #E2E8F0', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#475569' }}
            >
              <span>Tips for better AI parsing</span>
              <span>{showTips ? '▲' : '▼'}</span>
            </button>
            {showTips && (
              <div style={{ padding: '16px', border: '1px solid #E2E8F0', borderTop: 'none', borderRadius: '0 0 8px 8px', background: '#F8FAFC', fontSize: '13px', color: '#64748B', lineHeight: '1.6' }}>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  <li>Use standard section headers: Experience, Education, Skills</li>
                  <li>Include job titles and company names</li>
                  <li>List skills clearly in a dedicated section</li>
                  <li>Avoid images, tables, and complex formatting</li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right: Parsed Results */}
        <div style={{ flex: 1, minWidth: '320px' }}>
          <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '24px', minHeight: '300px' }}>
            {parsedData ? (
              <div className="page-enter">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#059669', marginBottom: '24px' }}>
                  <span style={{ fontSize: '20px' }}>✅</span>
                  <span style={{ fontSize: '15px', fontWeight: '700' }}>Resume uploaded! Here's what we found:</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  <div>
                    <h4 style={{ fontSize: '12px', fontWeight: '600', color: '#64748B', textTransform: 'uppercase', marginBottom: '12px' }}>Extracted Skills</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {(parsedData.skills || []).length > 0 ? parsedData.skills.map(skill => (
                        <span key={skill} style={{ padding: '4px 12px', background: '#EFF6FF', color: '#1D4ED8', borderRadius: '16px', fontSize: '12px', fontWeight: '500' }}>{skill}</span>
                      )) : <span style={{ fontSize: '12px', color: '#94A3B8' }}>No skills extracted.</span>}
                    </div>
                  </div>
                  
                  <div>
                    <h4 style={{ fontSize: '12px', fontWeight: '600', color: '#64748B', textTransform: 'uppercase', marginBottom: '12px' }}>Summary</h4>
                    <div style={{ fontSize: '13px', color: '#475569', background: '#F8FAFC', padding: '16px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                      <p style={{ margin: 0 }}>{parsedData.summary || 'Resume parsed without summary.'}</p>
                    </div>
                  </div>

                  {parsedData.experience && parsedData.experience.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: '12px', fontWeight: '600', color: '#64748B', textTransform: 'uppercase', marginBottom: '12px' }}>Experience</h4>
                      <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#475569' }}>
                        {parsedData.experience.map((exp, i) => <li key={i} style={{ marginBottom: '4px' }}>{exp}</li>)}
                      </ul>
                    </div>
                  )}

                  <div style={{ padding: '12px', background: '#FFF7ED', border: '1px solid #FFEDD5', borderRadius: '8px', color: '#9A3412', fontSize: '12px' }}>
                    <strong>Note:</strong> AI Parsing is currently using optimized fallback logic for high speed.
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', paddingTop: '80px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }}>🔍</div>
                <p style={{ fontSize: '14px', color: '#64748B', maxWidth: '240px', margin: '0 auto' }}>Upload your resume to see AI-extracted information here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
