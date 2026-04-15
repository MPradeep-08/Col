import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { LogIn, UserPlus, Shield, Zap, Layout as LayoutIcon, Loader2 } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [welcomeMsg, setWelcomeMsg] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post(`/auth/login?remember_me=${rememberMe}`, { 
        email: email.toLowerCase().trim(), 
        password 
      });
      
      console.log('Login response:', res);
      const user = res?.user || res;
      
      if (!user || !user.role) {
        throw new Error('Invalid response from server');
      } 
      
      const welcomeMap = {
        admin: "Welcome back, Admin. System systems are optimal.",
        hr: "Welcome back. New talent is waiting for review.",
        candidate: "Welcome back. Track your application status.",
        employee: "Welcome back. Access your workspace tools."
      };
      setWelcomeMsg(welcomeMap[user.role] || `Welcome back, ${user.full_name}!`);

      setTimeout(() => {
        login(user);
        const redirectMap = {
          admin: '/admin/dashboard',
          hr: '/hr/dashboard',
          candidate: '/candidate/dashboard',
          employee: '/employee/dashboard'
        };
        const redirectUrl = redirectMap[user.role] || '/login';
        console.log('Redirecting to:', redirectUrl);
        navigate(redirectUrl, { replace: true });
        // Fallback: force redirect if navigate fails
        window.location.href = redirectUrl;
      }, 800);

    } catch (err) {
      let msg = typeof err === 'string' ? err : 'Login failed';
      if (err.response?.data?.detail) msg = err.response.data.detail;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Sign In | AI Virtual HR";
  }, []);

  if (welcomeMsg) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-2xl max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto text-4xl animate-bounce">
            👋
          </div>
          <h2 className="text-3xl font-bold text-slate-900">Sign In Success</h2>
          <p className="text-slate-500 font-medium leading-relaxed">{welcomeMsg}</p>
          <div className="flex justify-center py-4">
             <Loader2 className="animate-spin text-blue-600" size={32} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Visual Side */}
      <div className="hidden lg:flex flex-1 relative bg-slate-900 p-12 overflow-hidden items-center justify-center">
        {/* Background Gradients */}
        <div className="absolute top-0 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-0 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px]"></div>
        
        <div className="relative z-10 max-w-lg space-y-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-500/20 ring-4 ring-blue-500/10 mb-12">
            <Shield size={32} />
          </div>
          <div className="space-y-4">
            <h1 className="text-5xl font-extrabold text-white leading-tight">
              AI Driven <br />
              <span className="text-blue-500">Virtual HR</span> Platform
            </h1>
            <p className="text-xl text-slate-400 leading-relaxed font-medium">
              Standardizing recruitment and operations with state-of-the-art automation and intelligent analytics.
            </p>
          </div>
          
          <div className="grid grid-cols-2 gap-4 pt-8">
            <div className="p-4 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10">
               <Zap className="text-amber-400 mb-2" size={20} />
               <p className="text-sm font-bold text-white">Instant Feedback</p>
               <p className="text-xs text-slate-400">AI-powered scoring system</p>
            </div>
            <div className="p-4 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10">
               <LayoutIcon className="text-blue-400 mb-2" size={20} />
               <p className="text-sm font-bold text-white">Unified Hub</p>
               <p className="text-xs text-slate-400">Centralized HR management</p>
            </div>
          </div>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-[1.2] flex items-center justify-center p-8 md:p-12 lg:p-24 bg-white">
        <div className="max-w-md w-full space-y-10">
          <div className="space-y-4">
            <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Portal Access</h2>
            <p className="text-slate-500 font-medium">Authorized credentials required for system entry.</p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 animate-shake">
              <div className="mt-0.5 text-red-600"><Shield size={18} /></div>
              <p className="text-sm font-bold text-red-600 leading-tight">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Credentials</label>
              <div className="relative group">
                <input 
                  required 
                  type="email" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium placeholder:text-slate-400" 
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center pr-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Key Security</label>
                <Link to="/forgot-password" size={13} className="text-xs font-bold text-blue-600 hover:text-blue-700">Restore access</Link>
              </div>
              <input 
                required 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium placeholder:text-slate-400" 
              />
            </div>

            <div className="flex items-center gap-3 select-none">
              <input 
                id="remember"
                type="checkbox" 
                checked={rememberMe} 
                onChange={e => setRememberMe(e.target.checked)}
                className="w-5 h-5 rounded-lg accent-blue-600 border-slate-300 transition-all cursor-pointer" 
              />
              <label htmlFor="remember" className="text-sm font-bold text-slate-600 cursor-pointer">Extended session (7 days)</label>
            </div>

            <button 
              disabled={loading} 
              type="submit" 
              className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 disabled:opacity-70 disabled:grayscale"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <LogIn size={20} />
              )}
              {loading ? 'Validating...' : 'Secure Sign In'}
            </button>

            <div className="pt-4 text-center">
              <p className="text-slate-500 font-bold">
                New to the platform? <Link to="/register" className="text-blue-600 hover:underline">Request account</Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
