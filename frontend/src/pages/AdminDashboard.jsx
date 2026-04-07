import React from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Users, Briefcase, ClipboardList, TrendingUp, 
  ArrowUpRight, ArrowDownRight, Clock 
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

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => api.get('/admin/analytics')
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

  const { stats, trends } = data || { stats: {}, trends: [] }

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

          <div className="bg-slate-900 rounded-2xl p-8 text-white relative overflow-hidden flex flex-col justify-between">
            <div className="relative z-10">
              <h2 className="text-xl font-bold mb-2">AI Insights</h2>
              <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                Candidate matching efficiency is up by 24% this month thanks to the improved llama-3.3 engine.
              </p>
              <div className="space-y-4">
                {[
                  { label: 'Resume Parser Accuracy', value: '98.5%' },
                  { label: 'Evaluation Confidence', value: 'High' },
                  { label: 'System Health', value: 'Optimal' }
                ].map(item => (
                  <div key={item.label} className="flex justify-between items-center py-3 border-b border-slate-800">
                    <span className="text-slate-400 text-sm">{item.label}</span>
                    <span className="text-blue-400 font-bold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <button className="relative z-10 mt-8 w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20">
              View Detailed Analytics
            </button>
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
