import React from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Users, Briefcase, ClipboardList, TrendingUp, 
  ArrowUpRight, ArrowDownRight, Clock, Mail, Brain, Database, AlertCircle, CheckCircle2
} from 'lucide-react'
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts'

const StatCard = ({ title, value, icon, trend, trendValue }) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
    <div className="flex items-center justify-between mb-4">
      <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
        {icon}
      </div>
      {trend && (
        <span className={`flex items-center text-xs font-bold px-2 py-1 rounded-full ${
          trend === 'up' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
        }`}>
          {trend === 'up' ? <ArrowUpRight size={14} className="mr-1" /> : <ArrowDownRight size={14} className="mr-1" />}
          {trendValue}%
        </span>
      )}
    </div>
    <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
    <p className="text-2xl font-bold text-slate-900">{value}</p>
  </div>
)

const StatusItem = ({ icon, label, status, message, configured }) => (
  <div className="flex items-start gap-3 py-3 border-b border-slate-800 last:border-0">
    <div className={`p-2 rounded-lg shrink-0 ${
      status === 'green' ? 'bg-emerald-500/20 text-emerald-400' :
      status === 'amber' ? 'bg-amber-500/20 text-amber-400' :
      'bg-red-500/20 text-red-400'
    }`}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <span className="text-slate-300 text-sm font-medium">{label}</span>
        {status === 'green' ? (
          <CheckCircle2 size={14} className="text-emerald-400" />
        ) : (
          <AlertCircle size={14} className={status === 'amber' ? 'text-amber-400' : 'text-red-400'} />
        )}
      </div>
      <p className="text-slate-500 text-xs mt-1 leading-relaxed">{message}</p>
    </div>
  </div>
)

export default function AdminDashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => api.get('/admin/analytics')
  })
  
  const { data: systemStatus, isLoading: statusLoading } = useQuery({
    queryKey: ['admin-system-status'],
    queryFn: async () => api.get('/admin/system-status')
  })

  if (isLoading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-slate-200 rounded-2xl" />)}
          </div>
          <div className="h-96 bg-slate-200 rounded-2xl" />
        </div>
      </Layout>
    )
  }

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-96 space-y-4">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center">
            <TrendingUp size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Unable to load dashboard</h2>
          <p className="text-slate-500">We could not retrieve your system analytics. Please refresh the page or try again in a moment.</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all"
          >
            Try Again
          </button>
        </div>
      </Layout>
    )
  }

  const { stats, trends } = data || { 
    stats: { users: 0, jobs: 0, applications: 0, hired: 0 }, 
    trends: []
  }

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">System Dashboard</h1>
            <p className="text-slate-500">Welcome back, administrator. Here's what's happening today.</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 shadow-sm">
            <Clock size={16} className="text-slate-400" />
            Last updated: {new Date().toLocaleTimeString()}
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard 
            title="Total Users" 
            value={stats.users || 0} 
            icon={<Users size={20} />} 
            trend="up" 
            trendValue="12" 
          />
          <StatCard 
            title="Active Jobs" 
            value={stats.jobs || 0} 
            icon={<Briefcase size={20} />} 
          />
          <StatCard 
            title="Pending Applications" 
            value={stats.applications || 0} 
            icon={<ClipboardList size={20} />} 
            trend="down" 
            trendValue="5" 
          />
          <StatCard 
            title="Total Hired" 
            value={stats.hired || 0} 
            icon={<TrendingUp size={20} />} 
            trend="up" 
            trendValue="18" 
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <TrendingUp size={20} className="text-blue-600" />
              Hiring Performance
            </h2>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="colorHired" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#64748b', fontSize: 12}} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#64748b', fontSize: 12}} 
                    dx={-10}
                  />
                  <Tooltip 
                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="hired" 
                    stroke="#3b82f6" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorHired)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* System Configuration Status */}
          <div className="bg-slate-900 rounded-2xl p-8 text-white relative overflow-hidden flex flex-col">
            <div className="relative z-10 flex-1">
              <h2 className="text-xl font-bold mb-1">System Configuration</h2>
              <p className="text-slate-400 text-sm mb-6">
                Real-time status of integrated services and features.
              </p>
              
              {statusLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 bg-slate-800/50 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : systemStatus ? (
                <div className="space-y-1">
                  <StatusItem
                    icon={<Mail size={18} />}
                    label="Email Notifications"
                    status={systemStatus.email_notifications?.status}
                    message={systemStatus.email_notifications?.message}
                    configured={systemStatus.email_notifications?.configured}
                  />
                  <StatusItem
                    icon={<Brain size={18} />}
                    label="AI Features"
                    status={systemStatus.ai_features?.status}
                    message={systemStatus.ai_features?.message}
                    configured={systemStatus.ai_features?.configured}
                  />
                  <StatusItem
                    icon={<Database size={18} />}
                    label="Database"
                    status={systemStatus.database?.status}
                    message={systemStatus.database?.message}
                    configured={systemStatus.database?.connected}
                  />
                </div>
              ) : (
                <div className="text-center py-8">
                  <AlertCircle size={32} className="text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">Unable to load system status</p>
                </div>
              )}
            </div>
            
            <div className="relative z-10 mt-6 pt-6 border-t border-slate-800">
              <p className="text-slate-500 text-xs">
                Last checked: {systemStatus?.timestamp ? new Date(systemStatus.timestamp).toLocaleString() : 'Just now'}
              </p>
            </div>
            
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
