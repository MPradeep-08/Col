import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { 
  User, Briefcase, GraduationCap, 
  ShieldCheck, ArrowRight, Loader2, 
  CheckCircle2, AlertCircle, Info,
  Mail, Lock, UserCheck, Building
} from 'lucide-react';

export default function Register() {
  const [role, setRole] = useState('candidate'); // candidate, hr, employee
  const [formData, setFormData] = useState({ 
    full_name: '', email: '', password: '', confirmPassword: '',
    company_name: '', job_title: '', phone: '', department: '', employee_id: ''
  });
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  const passwordRules = [
    { label: 'Minimum 8 characters', check: (p) => p.length >= 8 },
    { label: 'At least one uppercase letter', check: (p) => /[A-Z]/.test(p) },
    { label: 'At least one number', check: (p) => /[0-9]/.test(p) },
    { label: 'Passwords match', check: (p) => p === formData.confirmPassword && p !== '' }
  ];

  const roleData = {
    candidate: { label: 'Candidate', icon: <GraduationCap size={24} />, description: 'Apply for jobs and track applications' },
    hr: { label: 'HR Admin', icon: <Briefcase size={24} />, description: 'Post jobs and manage recruitment' },
    employee: { label: 'Employee', icon: <User size={24} />, description: 'Access portal and workplace tools' }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!agreed) return;
    
    // Final password check
    for (const rule of passwordRules) {
      if (!rule.check(formData.password)) {
        setError(`Please satisfy: ${rule.label}`);
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/auth/register', {
        ...formData,
        role,
        email: formData.email.toLowerCase().trim()
      });
      
      setSuccessMsg("Registration successful! Redirecting to login portal...");
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      let msg = typeof err === 'string' ? err : 'We could not create your account. Please check your information and try again.';
      if (err.response?.data?.detail) msg = err.response.data.detail;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Join AI Virtual HR Platform";
  }, []);

  if (successMsg) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-12 rounded-[2.5rem] border border-slate-200 shadow-2xl max-w-lg w-full text-center space-y-8">
          <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mx-auto text-5xl animate-pulse ring-8 ring-emerald-50/50">
            <CheckCircle2 size={48} />
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Onboarding Initiated</h2>
            <p className="text-slate-500 font-medium leading-relaxed">{successMsg}</p>
          </div>
          <button 
            onClick={() => navigate('/login')} 
            className="w-full h-14 bg-blue-600 text-white rounded-2xl font-bold hover:shadow-xl hover:shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
          >
            Access Login <ArrowRight size={20} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Left Panel: Brand */}
      <div className="hidden lg:flex flex-1 relative bg-slate-900 p-16 overflow-hidden items-center">
         <div className="absolute top-0 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-[120px]"></div>
         <div className="absolute bottom-0 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px]"></div>
         
         <div className="relative z-10 space-y-12 max-w-lg">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-blue-500/30">
               <ShieldCheck size={32} />
            </div>
            <div className="space-y-6">
               <h1 className="text-5xl font-black text-white leading-[1.1] tracking-tight">
                  Join the Future <br />
                  <span className="text-blue-500 text-6xl">of HR</span>
               </h1>
               <p className="text-xl text-slate-400 font-medium leading-relaxed">
                  Enterprise-grade talent platform powered by intelligent automation.
               </p>
            </div>
            
            <div className="space-y-6 pt-10 border-t border-white/10">
               {[
                 { label: 'Smart Evaluation', text: 'AI-powered resume & candidate scoring', icon: <CheckCircle2 size={18} className="text-blue-400" /> },
                 { label: 'Unified Operations', text: 'Centralized tools for the whole team', icon: <CheckCircle2 size={18} className="text-blue-400" /> },
                 { label: 'Bank-Grade Security', text: 'Secure data management & protocols', icon: <CheckCircle2 size={18} className="text-blue-400" /> },
               ].map((f, i) => (
                 <div key={i} className="flex gap-4">
                    <div className="mt-1 p-1 bg-white/5 rounded-lg border border-white/10">{f.icon}</div>
                    <div>
                       <p className="text-white font-bold text-sm tracking-wide uppercase">{f.label}</p>
                       <p className="text-slate-500 text-sm">{f.text}</p>
                    </div>
                 </div>
               ))}
            </div>
         </div>
      </div>

      {/* Right Panel: Form */}
      <div className="flex-[1.5] p-6 md:p-12 lg:p-20 bg-white overflow-y-auto custom-scrollbar">
        <div className="max-w-2xl mx-auto space-y-12">
          <div className="flex items-center justify-between">
            <div className="space-y-3">
              <h2 className="text-4xl font-black text-slate-900 tracking-tight">Account Setup</h2>
              <p className="text-slate-500 font-bold">Register your credentials for terminal access.</p>
            </div>
            <Link to="/login" className="px-6 py-3 bg-slate-50 text-slate-600 font-bold rounded-2xl border border-slate-200 hover:bg-slate-100 transition-all text-sm">
               Already joined?
            </Link>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3">
               <AlertCircle className="text-red-600 shrink-0" size={20} />
               <p className="text-sm font-bold text-red-600 leading-tight">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-10">
            {/* Role Selection */}
            <div className="space-y-6">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Selecting Role Profile</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(roleData).map(([key, data]) => (
                  <button
                    key={key} type="button" onClick={() => setRole(key)}
                    className={`
                      relative p-6 rounded-3xl border-2 transition-all text-left space-y-4 group
                      ${role === key ? 'border-blue-600 bg-blue-50 shadow-lg shadow-blue-600/10' : 'border-slate-100 bg-slate-50/50 hover:border-slate-200'}
                    `}
                  >
                    <div className={`
                       w-12 h-12 rounded-2xl flex items-center justify-center transition-all
                       ${role === key ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20 scale-110' : 'bg-white text-slate-400 group-hover:bg-slate-100'}
                    `}>
                      {data.icon}
                    </div>
                    <div>
                       <div className={`text-base font-black tracking-tight ${role === key ? 'text-blue-600' : 'text-slate-700'}`}>{data.label}</div>
                       <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{data.description}</div>
                    </div>
                    {role === key && <div className="absolute top-4 right-4"><CheckCircle2 size={16} className="text-blue-600" /></div>}
                  </button>
                ))}
              </div>
            </div>

            {/* Core Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                   <UserCheck size={14} className="text-slate-300" /> Identity
                </label>
                <input required type="text" placeholder="John Smith" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium placeholder:text-slate-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                   <Mail size={14} className="text-slate-300" /> Contact
                </label>
                <input required type="email" placeholder="name@company.com" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium placeholder:text-slate-400" />
              </div>
            </div>

            {/* Role-specific fields */}
            {role === 'hr' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-slideIn">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                     <Building size={14} className="text-slate-300" /> Organization
                  </label>
                  <input required type="text" value={formData.company_name} onChange={e => setFormData({...formData, company_name: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                     <Briefcase size={14} className="text-slate-300" /> Designation
                  </label>
                  <input required type="text" value={formData.job_title} onChange={e => setFormData({...formData, job_title: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Primary Access</label>
                  <input required type="text" placeholder="Phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium" />
                </div>
              </div>
            )}

            {role === 'employee' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-slideIn">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Badge ID (Optional)</label>
                  <input type="text" placeholder="EMP-1234" value={formData.employee_id} onChange={e => setFormData({...formData, employee_id: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                     <Building size={14} className="text-slate-300" /> Division
                  </label>
                  <input required type="text" placeholder="Research & Development" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium" />
                </div>
              </div>
            )}

            {/* Security */}
            <div className="space-y-6 pt-4 border-t border-slate-100">
               <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                  <Lock size={14} className="text-slate-300" /> Security Protocol
               </label>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <input required type="password" placeholder="Passphrase" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium placeholder:text-slate-400" />
                 <input required type="password" placeholder="Verify Passphrase" value={formData.confirmPassword} onChange={e => setFormData({...formData, confirmPassword: e.target.value})} className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-900 font-medium placeholder:text-slate-400" />
               </div>

               {/* Password Validation Live */}
               <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                 {passwordRules.map((rule, idx) => {
                   const isValid = rule.check(formData.password)
                   return (
                     <div key={idx} className={`flex items-center gap-3 text-xs font-bold transition-colors ${isValid ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {isValid ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                        <span className="uppercase tracking-wider font-black">{rule.label}</span>
                     </div>
                   )
                 })}
               </div>
            </div>

            <div className="pt-6">
              <label className="flex items-start gap-4 cursor-pointer group p-4 bg-slate-50/50 rounded-2xl border border-slate-50 hover:border-slate-200 transition-all select-none">
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-1 w-5 h-5 rounded-lg accent-blue-600 cursor-pointer" />
                <span className="text-sm font-bold text-slate-600 leading-relaxed">
                   Authorized acceptance of the <Link to="/terms" className="text-blue-600 hover:underline">Service Terms</Link> and <Link to="/privacy" className="text-blue-600 hover:underline">Privacy Protocols</Link>.
                </span>
              </label>
            </div>

            <button
              disabled={loading || !agreed}
              type="submit"
              className={`
                w-full h-16 rounded-[1.5rem] font-black text-white transition-all shadow-2xl flex items-center justify-center gap-4 text-lg tracking-tight
                ${agreed ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30' : 'bg-slate-300 shadow-none cursor-not-allowed grayscale'}
              `}
            >
              {loading ? <Loader2 className="animate-spin" size={24} /> : <UserCheck size={24} />}
              {loading ? 'Processing Protocol...' : 'Finalize Registration'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
