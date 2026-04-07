import React from 'react';

export default function Button({ loading, children, onClick, variant, disabled, type = 'button', style = {} }) {
  const getStyles = () => {
    const base = {
      padding: '10px 20px',
      borderRadius: '6px',
      cursor: loading || disabled ? 'not-allowed' : 'pointer',
      opacity: loading || disabled ? 0.7 : 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      fontSize: '14px',
      fontWeight: '600',
      transition: 'all 0.2s',
      outline: 'none',
      ...style
    };

    switch (variant) {
      case 'danger':
        return { ...base, background: '#DC2626', color: 'white', border: 'none' };
      case 'outline':
        return { ...base, background: 'transparent', color: '#1E40AF', border: '1px solid #1E40AF' };
      case 'success':
        return { ...base, background: '#059669', color: 'white', border: 'none' };
      default:
        return { ...base, background: '#1E40AF', color: 'white', border: 'none' };
    }
  };

  return (
    <button 
      type={type}
      onClick={onClick} 
      disabled={loading || disabled} 
      style={getStyles()}
    >
      {loading && (
        <span style={{ 
          width: '14px', height: '14px', 
          border: '2px solid rgba(255,255,255,0.3)', 
          borderTop: '2px solid white', 
          borderRadius: '50%', 
          animation: 'spin 0.8s linear infinite', 
          display: 'inline-block' 
        }}></span>
      )}
      <span>{loading ? 'Loading...' : children}</span>
    </button>
  );
}
