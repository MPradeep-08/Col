import { useState, useEffect } from 'react'
import api from '../services/api'

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [loading, setLoading] = useState(false)

  const unreadCount = (notifications || []).filter(n => !n.is_read).length

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications')
      const data = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
      setNotifications(data)
    } catch (e) {
      console.error('Failed to fetch notifications')
      setNotifications([])
    }
  }

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`)
      setNotifications((notifications || []).map(n => n.id === id ? { ...n, is_read: true } : n))
    } catch (e) {
      console.error('Failed to mark as read')
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      <button 
        onClick={() => setShowDropdown(!showDropdown)}
        style={{ 
          background: 'none', border: 'none', cursor: 'pointer', position: 'relative',
          padding: '8px', borderRadius: '50%', transition: 'background 0.2s'
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#F1F5F9'}
        onMouseLeave={e => e.currentTarget.style.background = 'none'}
      >
        <span style={{ fontSize: '20px' }}>🔔</span>
        {unreadCount > 0 && (
          <span style={{ 
            position: 'absolute', top: '4px', right: '4px', background: '#DC2626', 
            color: 'white', fontSize: '10px', fontWeight: '700', padding: '2px 5px', 
            borderRadius: '10px', border: '2px solid white' 
          }}>{unreadCount}</span>
        )}
      </button>

      {showDropdown && (
        <>
          <div 
            onClick={() => setShowDropdown(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 40 }}
          />
          <div style={{ 
            position: 'absolute', top: '100%', right: 0, marginTop: '8px', width: '360px', 
            background: 'white', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)', 
            border: '1px solid #E2E8F0', zIndex: 50, overflow: 'hidden' 
          }}>
            <div style={{ padding: '16px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0F172A', margin: 0 }}>Notifications</h3>
              <button style={{ fontSize: '12px', color: '#1E40AF', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '500' }}>Mark all read</button>
            </div>
            
            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {(notifications || []).length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', marginBottom: '8px', opacity: 0.5 }}>🔔</div>
                  <p style={{ fontSize: '13px', color: '#64748B', margin: 0 }}>No new notifications</p>
                </div>
              ) : (
                (notifications || []).map(n => (
                  <div 
                    key={n.id} 
                    onClick={() => markAsRead(n.id)}
                    style={{ 
                      padding: '16px', borderBottom: '1px solid #F1F5F9', cursor: 'pointer',
                      background: n.is_read ? 'white' : '#F8FAFC', transition: 'background 0.2s',
                      display: 'flex', gap: '12px'
                    }}
                  >
                    {!n.is_read && <div style={{ width: '8px', height: '8px', background: '#3B82F6', borderRadius: '50%', marginTop: '4px', flexShrink: 0 }}></div>}
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: n.is_read ? '500' : '600', color: '#0F172A', marginBottom: '4px' }}>{n.title}</div>
                      <div style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.4' }}>{n.message}</div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '6px' }}>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div style={{ padding: '12px', textAlign: 'center', borderTop: '1px solid #F1F5F9', background: '#F8FAFC' }}>
              <button style={{ fontSize: '12px', color: '#475569', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '600' }}>View all notifications</button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
