import { useState, useEffect } from 'react'
import { Bell } from 'lucide-react'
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

  const markAllAsRead = async () => {
    try {
      await api.post('/notifications/mark-all-read')
      setNotifications((notifications || []).map(n => ({ ...n, is_read: true })))
    } catch (e) {
      console.error('Failed to mark all as read')
    }
  }

  return (
    <div className="relative">
      <button 
        onClick={() => setShowDropdown(!showDropdown)}
        className="p-2.5 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors relative"
        aria-label="View notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full border-2 border-white flex items-center justify-center px-1">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          <div 
            onClick={() => setShowDropdown(false)}
            className="fixed inset-0 z-40"
          />
          <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
              {unreadCount > 0 && (
                <button 
                  onClick={() => markAllAsRead()}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  Mark all read
                </button>
              )}
            </div>
            
            <div className="max-h-80 overflow-y-auto">
              {(notifications || []).length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <div className="text-3xl mb-2 opacity-50">🔔</div>
                  <p className="text-sm text-slate-500">No new notifications</p>
                </div>
              ) : (
                (notifications || []).map(n => (
                  <div 
                    key={n.id} 
                    onClick={() => markAsRead(n.id)}
                    className={`px-4 py-4 border-b border-slate-100 cursor-pointer transition-colors flex gap-3 ${
                      n.is_read ? 'bg-white' : 'bg-slate-50'
                    }`}
                  >
                    {!n.is_read && <div className="w-2 h-2 bg-blue-500 rounded-full mt-1 flex-shrink-0"></div>}
                    <div className="flex-1">
                      <div className={`text-sm mb-1 ${n.is_read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'}`}>
                        {n.title}
                      </div>
                      <div className="text-xs text-slate-500 leading-relaxed">{n.message}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="px-3 py-3 text-center border-t border-slate-100 bg-slate-50">
              <button className="text-xs text-slate-600 hover:text-slate-800 font-semibold">
                View all notifications
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
