import { useState, useRef, useEffect } from 'react'
import api from '../services/api'

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Hello! I am your HR Assistant. How can I help you today?', time: new Date() }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const scrollRef = useRef()

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMsg = { role: 'user', text: input, time: new Date() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    setError('')

    try {
      const res = await api.post('/chatbot/chat', { message: input })
      const botMsg = { role: 'bot', text: res.response || res.message || "I'm here to help! What would you like to know about our hiring process?", time: new Date() }
      setMessages(prev => [...prev, botMsg])
      setError('')
    } catch (err) {
      console.error('Chatbot error:', err)
      setError('AI service is temporarily unavailable. Please try again later.')
      // Add fallback message so user knows something happened
      const fallbackMsg = { 
        role: 'bot', 
        text: "I'm having trouble connecting right now. Please try again in a moment, or contact our HR team directly for assistance.", 
        time: new Date(),
        isError: true
      }
      setMessages(prev => [...prev, fallbackMsg])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 100, fontFamily: 'Inter, sans-serif' }}>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          width: '56px', height: '56px', borderRadius: '50%', background: '#1E40AF', 
          color: 'white', border: 'none', cursor: 'pointer', display: 'flex', 
          alignItems: 'center', justifyContent: 'center', fontSize: '24px',
          boxShadow: '0 4px 12px rgba(30, 64, 175, 0.3)', transition: 'transform 0.2s'
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        {isOpen ? '✕' : '💬'}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div style={{ 
          position: 'absolute', bottom: '72px', right: 0, width: '360px', height: '520px', 
          background: 'white', borderRadius: '16px', border: '1px solid #E2E8F0', 
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{ background: '#0F172A', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '8px', height: '8px', background: '#10B981', borderRadius: '50%' }}></div>
              <span style={{ color: 'white', fontWeight: '600', fontSize: '14px' }}>HR Assistant</span>
            </div>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', fontSize: '18px' }}>✕</button>
          </div>

          {/* Messages Area */}
          <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', background: '#F8FAFC' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ 
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%'
              }}>
                <div style={{ 
                  padding: '12px 16px', borderRadius: '12px', fontSize: '13px', lineHeight: '1.5',
                  background: m.role === 'user' ? '#1E40AF' : m.isError ? '#FEF2F2' : 'white',
                  color: m.role === 'user' ? 'white' : m.isError ? '#DC2626' : '#0F172A',
                  border: m.role === 'bot' ? `1px solid ${m.isError ? '#FEE2E2' : '#E2E8F0'}` : 'none',
                  boxShadow: m.role === 'bot' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  borderBottomRightRadius: m.role === 'user' ? '2px' : '12px',
                  borderBottomLeftRadius: m.role === 'bot' ? '2px' : '12px',
                }}>
                  {m.text}
                </div>
                <div style={{ fontSize: '10px', color: '#94A3B8', marginTop: '4px', textAlign: m.role === 'user' ? 'right' : 'left' }}>
                  {m.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ alignSelf: 'flex-start', background: 'white', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <div className="dot" style={{ width: '4px', height: '4px', background: '#94A3B8', borderRadius: '50%' }}></div>
                  <div className="dot" style={{ width: '4px', height: '4px', background: '#94A3B8', borderRadius: '50%' }}></div>
                  <div className="dot" style={{ width: '4px', height: '4px', background: '#94A3B8', borderRadius: '50%' }}></div>
                </div>
              </div>
            )}
            {error && (
              <div style={{ padding: '8px 12px', background: '#FEF2F2', border: '1px solid #FEE2E2', color: '#DC2626', borderRadius: '8px', fontSize: '12px', textAlign: 'center' }}>
                {error}
              </div>
            )}
          </div>

          {/* Input Area */}
          <form onSubmit={handleSend} style={{ padding: '16px', borderTop: '1px solid #E2E8F0', background: 'white', display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              placeholder="Ask a question..." 
              value={input}
              onChange={e => setInput(e.target.value)}
              style={{ flex: 1, height: '40px', padding: '0 16px', border: '1px solid #E2E8F0', borderRadius: '20px', fontSize: '13px', outline: 'none' }}
            />
            <button 
              type="submit" 
              disabled={!input.trim() || loading}
              style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#1E40AF', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: !input.trim() ? 0.5 : 1 }}
            >
              ➤
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
