import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts'
import { Activity, Users, Zap, ShieldCheck, Filter, Download, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'

const COLORS = ['#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#f43f5e'];

export default function AdminAnalytics() {
  const [timeRange, setTimeRange] = useState('30d')
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin-analytics-full', timeRange],
    queryFn: async () => api.get(`/admin/analytics?range=${timeRange}`)
  })

  // Real data from backend API
  const roleData = data?.role_distribution || [];
  const deptData = data?.department_stats || [];
  const systemMetrics = data?.system_metrics || null;

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-outfit">Platform Analytics</h1>
            <p className="text-slate-500 font-medium">Deep dive into system-wide performance and engagement metrics.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
               {['7d', '30d', '90d', 'all'].map((range) => (
                 <button
                   key={range}
                   onClick={() => setTimeRange(range)}
                   className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                     timeRange === range ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:text-slate-900'
                   }`}
                 >
                   {range}
                 </button>
               ))}
            </div>
            <button 
              onClick={() => { refetch(); toast.success('Analytics data refreshed') }}
              disabled={isFetching}
              className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl hover:border-blue-500 hover:text-blue-600 transition-all shadow-sm"
              title="Refresh Data"
            >
              <RefreshCw size={20} className={isFetching ? 'animate-spin' : ''} />
            </button>
            <button 
              onClick={() => toast.success('Exporting analytics report...')}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 text-sm"
            >
              <Download size={18} />
              Export
            </button>
          </div>
        </header>

        {/* Top Cards - Real system metrics from backend */}
        {systemMetrics ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { label: 'System Uptime', value: systemMetrics.uptime || 'N/A', icon: <Zap size={20} />, color: 'text-amber-500', bg: 'bg-amber-50' },
              { label: 'Active Sessions', value: systemMetrics.active_sessions || 'N/A', icon: <Activity size={20} />, color: 'text-blue-500', bg: 'bg-blue-50' },
              { label: 'Security Score', value: systemMetrics.security_score || 'N/A', icon: <ShieldCheck size={20} />, color: 'text-emerald-500', bg: 'bg-emerald-50' },
              { label: 'Response Time', value: systemMetrics.response_time || 'N/A', icon: <Zap size={20} />, color: 'text-purple-500', bg: 'bg-purple-50' },
            ].map(item => (
              <div key={item.label} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className={`p-3 ${item.bg} ${item.color} rounded-xl`}>{item.icon}</div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{item.label}</p>
                  <p className="text-xl font-bold text-slate-900">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-6">
            <p className="text-amber-800 text-sm font-medium">
              System metrics monitoring is not configured. Contact your system administrator to enable real-time analytics.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* User Growth */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">User Acquisition</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.trends || []}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} />
                  <Area type="monotone" dataKey="hired" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Role Distribution */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">User Distribution by Role</h3>
            {roleData.length > 0 ? (
              <div className="h-80 flex items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={roleData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {roleData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-3">
                  {roleData.map((role, i) => (
                    <div key={role.name} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }}></div>
                      <span className="text-sm font-medium text-slate-600">{role.name}</span>
                      <span className="text-sm font-bold text-slate-900 ml-auto">{role.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center bg-slate-50 rounded-2xl">
                <p className="text-slate-500 text-center px-8">
                  No role distribution data available.<br />
                  <span className="text-sm">Data will appear as users are added to the system.</span>
                </p>
              </div>
            )}
          </div>

          {/* Department Stats */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm lg:col-span-2">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Department Resource Allocation</h3>
            {deptData.length > 0 ? (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '12px', border: 'none'}} />
                    <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center bg-slate-50 rounded-2xl">
                <p className="text-slate-500 text-center px-8">
                  No department data available yet.<br />
                  <span className="text-sm">Data will appear as jobs and employees are assigned to departments.</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
