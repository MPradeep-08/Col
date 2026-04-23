import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import api from '../services/api'
import { 
  Settings, Database, ShieldCheck, 
  Server, Globe, Cpu, RefreshCw, 
  Key, FileText, Activity
} from 'lucide-react'

export default function AdminSettings() {
  const [health, setHealth] = useState({ version: '1.0.0', status: 'Healthy', database: 'connected' })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/health')
      .then(res => setHealth(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
    document.title = "System Settings | Admin"
  }, [])

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    alert('System property copied to clipboard!')
  }

  return (
    <Layout>
      <div className="max-w-5xl space-y-8">
        <header>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <Settings className="text-blue-600" size={28} />
            System Control Center
          </h1>
          <p className="text-slate-500 font-medium">Global platform configuration and infrastructure monitoring.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Section 1: Platform Info */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
               <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                 <Server size={20} className="text-slate-400" /> Platform Infrastructure
               </h3>
               <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider">Live</span>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Architecture</p>
                <p className="text-sm font-bold text-slate-700">AI-Hybrid Modular</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Version</p>
                <p className="text-sm font-bold text-slate-700">{health.version || '1.0.0-PROD'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Environment</p>
                <p className="text-sm font-bold text-blue-600">Development Alpha</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">DB Connection</p>
                <div className="flex items-center gap-1.5">
                   <div className={`w-2 h-2 rounded-full ${health.database === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></div>
                   <p className="text-sm font-bold text-slate-700">{health.database === 'connected' ? 'Established' : 'Disconnected'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Security Policy */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
               <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                 <ShieldCheck size={20} className="text-slate-400" /> Security Protocol
               </h3>
               <Key size={18} className="text-slate-300" />
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Token TTL</p>
                <p className="text-sm font-bold text-slate-700">15 Minutes</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">MFA Status</p>
                <p className="text-sm font-bold text-emerald-600">Available (HR/Admin)</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Audit Level</p>
                <p className="text-sm font-bold text-slate-700">Full Traceability</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Session Lock</p>
                <p className="text-sm font-bold text-slate-700">7 Days Idle</p>
              </div>
            </div>
          </div>

          {/* Section 3: API Integration */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden md:col-span-2">
             <div className="p-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Globe size={20} className="text-slate-400" /> API Gateway Information
                </h3>
                <button className="text-[10px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                   <RefreshCw size={12} /> Sync Endpoints
                </button>
             </div>
             <div className="divide-y divide-slate-100">
                {[
                  { label: 'Primary API Gateway', value: 'http://localhost:8000/api', icon: <Cpu size={16} /> },
                  { label: 'Documentation Portal', value: 'http://localhost:8000/docs', icon: <FileText size={16} /> },
                  { label: 'Health Monitoring', value: 'http://localhost:8000/api/health', icon: <Activity size={16} /> }
                ].map((item) => (
                  <div key={item.label} className="p-6 flex items-center justify-between group hover:bg-slate-50/50 transition-all">
                    <div className="flex items-center gap-4">
                       <div className="p-2 bg-slate-100 text-slate-400 rounded-lg group-hover:text-blue-600 transition-colors">{item.icon}</div>
                       <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.label}</p>
                          <p className="text-sm font-bold text-slate-700 font-mono mt-0.5">{item.value}</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => copyToClipboard(item.value)}
                      className="px-4 py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:border-blue-500 hover:text-blue-600 transition-all"
                    >
                      Copy URI
                    </button>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

