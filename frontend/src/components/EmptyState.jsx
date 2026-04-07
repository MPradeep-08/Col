import React from 'react';
import Button from './Button';

export default function EmptyState({ icon, title, description, actionLabel, onAction }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '64px 32px',
      textAlign: 'center',
      background: 'white',
      borderRadius: '12px',
      border: '1px solid #E2E8F0'
    }}>
      <div style={{ fontSize: '64px', marginBottom: '24px' }}>{icon}</div>
      <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#0F172A', marginBottom: '8px' }}>{title}</h3>
      <p style={{ fontSize: '14px', color: '#64748B', maxWidth: '320px', margin: '0 0 32px 0', lineHeight: '1.6' }}>
        {description}
      </p>
      {actionLabel && (
        <Button onClick={onAction} style={{ minWidth: '160px' }}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
