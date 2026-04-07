import React, { useState } from 'react';

export default function HelpTooltip({ text, position = 'top' }) {
  const [show, setShow] = useState(false);

  const getPositionStyles = () => {
    switch (position) {
      case 'right': return { left: '100%', top: '50%', transform: 'translateY(-50%)', marginLeft: '8px' };
      case 'bottom': return { top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: '8px' };
      case 'left': return { right: '100%', top: '50%', transform: 'translateY(-50%)', marginRight: '8px' };
      default: return { bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: '8px' };
    }
  };

  return (
    <div 
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: '6px' }}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <div style={{
        width: '16px', height: '16px', borderRadius: '50%', background: '#94A3B8',
        color: 'white', fontSize: '11px', fontWeight: 'bold', display: 'flex',
        alignItems: 'center', justifyContent: 'center', cursor: 'help',
        transition: 'background 0.2s'
      }}>?</div>

      {show && (
        <div style={{
          position: 'absolute',
          background: '#0F172A',
          color: 'white',
          padding: '8px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          lineHeight: '1.4',
          width: 'max-content',
          maxWidth: '200px',
          zIndex: 1000,
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          pointerEvents: 'none',
          ...getPositionStyles()
        }}>
          {text}
        </div>
      )}
    </div>
  );
}
