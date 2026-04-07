import React from 'react';

const SkeletonItem = ({ width, height, borderRadius = '4px', marginBottom = '12px' }) => (
  <div style={{
    width,
    height,
    background: '#F1F5F9',
    borderRadius,
    marginBottom,
    animation: 'pulse 1.5s infinite ease-in-out'
  }}></div>
);

export default function PageSkeleton({ type = 'table' }) {
  const PulseStyle = (
    <style>{`
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }
    `}</style>
  );

  switch (type) {
    case 'dashboard':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {PulseStyle}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{ padding: '24px', background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                <SkeletonItem width="100px" height="14px" />
                <SkeletonItem width="120px" height="32px" marginBottom="0" />
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
            <div style={{ padding: '24px', background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <SkeletonItem width="140px" height="20px" marginBottom="20px" />
              {[...Array(5)].map((_, i) => (
                <SkeletonItem key={i} width="100%" height="40px" marginBottom="12px" />
              ))}
            </div>
            <div style={{ padding: '24px', background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <SkeletonItem width="140px" height="20px" marginBottom="20px" />
              {[...Array(5)].map((_, i) => (
                <SkeletonItem key={i} width="100%" height="40px" marginBottom="12px" />
              ))}
            </div>
          </div>
        </div>
      );
    case 'form':
      return (
        <div style={{ maxWidth: '600px', padding: '32px', background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          {PulseStyle}
          {[...Array(4)].map((_, i) => (
            <div key={i} style={{ marginBottom: '24px' }}>
              <SkeletonItem width="100px" height="14px" marginBottom="8px" />
              <SkeletonItem width="100%" height="40px" marginBottom="0" />
            </div>
          ))}
          <SkeletonItem width="120px" height="44px" marginBottom="0" />
        </div>
      );
    case 'profile':
      return (
        <div style={{ display: 'flex', gap: '40px', padding: '32px', background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          {PulseStyle}
          <SkeletonItem width="120px" height="120px" borderRadius="50%" />
          <div style={{ flex: 1 }}>
            <SkeletonItem width="200px" height="24px" marginBottom="12px" />
            <SkeletonItem width="150px" height="16px" marginBottom="32px" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              {[...Array(4)].map((_, i) => (
                <div key={i}>
                  <SkeletonItem width="80px" height="12px" marginBottom="8px" />
                  <SkeletonItem width="100%" height="36px" marginBottom="0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    default: // table
      return (
        <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
          {PulseStyle}
          <div style={{ padding: '16px 20px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
            <SkeletonItem width="100%" height="20px" marginBottom="0" />
          </div>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{ padding: '16px 20px', borderBottom: i === 4 ? 'none' : '1px solid #F1F5F9' }}>
              <div style={{ display: 'flex', gap: '24px' }}>
                <SkeletonItem width="30%" height="16px" marginBottom="0" />
                <SkeletonItem width="20%" height="16px" marginBottom="0" />
                <SkeletonItem width="20%" height="16px" marginBottom="0" />
                <SkeletonItem width="30%" height="16px" marginBottom="0" />
              </div>
            </div>
          ))}
        </div>
      );
  }
}
