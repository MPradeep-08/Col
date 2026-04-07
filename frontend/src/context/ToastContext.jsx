import React, { useState, useEffect, createContext, useContext } from 'react';

const ToastContext = createContext();

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div style={{
        position: 'fixed',
        bottom: '80px',
        right: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        zIndex: 9999,
        pointerEvents: 'none'
      }}>
        {toasts.map(toast => (
          <Toast 
            key={toast.id} 
            {...toast} 
            onClose={() => removeToast(toast.id)} 
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function Toast({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: { background: '#DCFCE7', color: '#15803D', border: '1px solid #BBF7D0', icon: '✅' },
    error: { background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA', icon: '❌' },
    info: { background: '#DBEAFE', color: '#1D4ED8', border: '1px solid #BFDBFE', icon: 'ℹ️' },
    warning: { background: '#FEF3C7', color: '#D97706', border: '1px solid #FDE68A', icon: '⚠️' }
  };

  const currentStyle = styles[type] || styles.info;

  return (
    <div style={{
      ...currentStyle,
      padding: '12px 16px',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      minWidth: '280px',
      maxWidth: '400px',
      pointerEvents: 'auto',
      animation: 'slideIn 0.3s ease-out'
    }}>
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
      <span style={{ fontSize: '18px' }}>{currentStyle.icon}</span>
      <p style={{ fontSize: '14px', fontWeight: '500', margin: 0, flex: 1 }}>{message}</p>
      <button 
        onClick={onClose}
        style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '16px', padding: '4px', opacity: 0.6 }}
      >✕</button>
    </div>
  );
}
