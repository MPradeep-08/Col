import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

export default function PasswordReset() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password-confirm', { token, new_password: password });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(typeof err === 'string' ? err : "Reset failed. Token might be invalid or expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'white', fontFamily: 'Inter, sans-serif' }}>
      {/* Left Panel: Brand */}
      <div style={{
        flex: 1,
        background: '#0F172A',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '80px',
        color: 'white'
      }} className="hidden md:flex">
        <div style={{ width: '48px', height: '48px', background: '#3B82F6', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '32px' }}>
          <span style={{ fontSize: '24px', fontWeight: 'bold' }}>H</span>
        </div>
        <h1 style={{ fontSize: '40px', fontWeight: '700', marginBottom: '16px', fontFamily: 'Outfit, sans-serif' }}>Secure Reset</h1>
        <p style={{ fontSize: '18px', color: '#94A3B8', marginBottom: '48px', lineHeight: '1.6' }}>
          Your security is our priority. Please choose a strong, unique password to protect your account.
        </p>
      </div>

      {/* Right Panel: Form */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '40px', background: '#F8FAFC' }}>
        <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }}>
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ fontSize: '28px', fontWeight: '700', color: '#0F172A', marginBottom: '8px', fontFamily: 'Outfit, sans-serif' }}>Set New Password</h2>
            <p style={{ color: '#64748B', fontSize: '14px' }}>Enter your new secure password below</p>
          </div>

          {error && (
            <div style={{ padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FEE2E2', color: '#DC2626', borderRadius: '8px', fontSize: '14px', marginBottom: '24px' }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{ padding: '12px 16px', background: '#ECFDF5', border: '1px solid #D1FAE5', color: '#059669', borderRadius: '8px', fontSize: '14px', marginBottom: '24px' }}>
              Password reset successful! Redirecting to login...
            </div>
          )}

          {!success && (
            <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>New Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{
                    width: '100%',
                    height: '44px',
                    padding: '0 16px',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>Confirm New Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  style={{
                    width: '100%',
                    height: '44px',
                    padding: '0 16px',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  height: '44px',
                  background: '#1E40AF',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  opacity: loading ? 0.7 : 1,
                  transition: 'background 0.2s',
                  marginTop: '8px'
                }}
              >
                {loading ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div style={{ marginTop: '32px', textAlign: 'center', fontSize: '14px', color: '#64748B' }}>
            <Link to="/login" style={{ color: '#1E40AF', textDecoration: 'none', fontWeight: '600' }}>Back to Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
