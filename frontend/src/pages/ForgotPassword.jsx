import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Mail, ArrowLeft, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/auth/reset-password-request', { email });
      setSuccess('Recovery protocol initiated. If your email is registered in our secure database, you will receive a transformation link shortly.');
    } catch (err) {
      setError(typeof err === 'string' ? err : 'We could not dispatch the recovery payload. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Account Recovery | AI Virtual HR";
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Left Panel: Aesthetic */}
      <div className="hidden lg:flex flex-1 relative bg-slate-900 p-16 overflow-hidden items-center">
         <div className="absolute top-0 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-[120px]"></div>
         <div className="absolute bottom-0 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px]"></div>
         
         <div className="relative z-10 space-y-12 max-w-lg">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-blue-500/30">
               <ShieldCheck size={32} />
            </div>
            <div className="space-y-6">
               <h1 className="text-5xl font-black text-white leading-[1.1] tracking-tight">
                  Secure <br />
                  <span className="text-blue-500 text-6xl">Recovery</span>
               </h1>
               <p className="text-xl text-slate-400 font-medium leading-relaxed">
                  Lost access? Don't worry. Our automated security protocols are here to restore your identity.
               </p>
            </div>
         </div>
      </div>

      {/* Right Panel: Form */}
      <div className="flex-[1.2] p-6 md:p-12 lg:p-20 bg-white flex flex-col justify-center">
        <div className="max-w-md mx-auto w-full space-y-10">
          <Link to="/login" className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-900 font-bold transition-colors group text-sm uppercase tracking-widest">
             <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Authentication
          </Link>

          <div className="space-y-3">
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">Recover Account</h2>
            <p className="text-slate-500 font-bold">Initiate password transformation protocol.</p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3">
               <AlertCircle className="text-red-600 shrink-0" size={20} />
               <p className="text-sm font-bold text-red-600 leading-tight">{error}</p>
            </div>
          )}

          {success && (
            <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl space-y-4">
               <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-emerald-600 shrink-0" size={24} />
                  <p className="text-sm font-black text-emerald-900 uppercase tracking-wide">Success</p>
               </div>
               <p className="text-sm font-bold text-emerald-700 leading-relaxed">{success}</p>
            </div>
          )}

          {!success && (
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                   <Mail size={14} className="text-slate-300" /> Registered Email
                </label>
                <input 
                  required type="email" 
                  placeholder="name@company.com" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium placeholder:text-slate-400 shadow-sm" 
                />
              </div>

              <button
                disabled={loading}
                type="submit"
                className={`
                  w-full h-16 rounded-[1.5rem] font-black text-white transition-all shadow-2xl flex items-center justify-center gap-4 text-lg tracking-tight
                  bg-blue-600 hover:bg-blue-700 shadow-blue-600/30
                `}
              >
                {loading ? <Loader2 className="animate-spin" size={24} /> : <ShieldCheck size={24} />}
                {loading ? 'Dispatched Link...' : 'Dispatch Recovery Link'}
              </button>
            </form>
          )}

          <div className="pt-10 border-t border-slate-100 text-center">
             <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">
                Protected by Enterprise Bio-ID Protocols
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
