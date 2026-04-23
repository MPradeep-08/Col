import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts'
import { TrendingUp, Users, Calendar, Award, Filter } from 'lucide-react'

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

export default function HRReports() {
  const { data: report, isLoading } = useQuery({
    queryKey: ['hr-reports-full'],
    queryFn: async () => api.get('/hr/reports/hiring')
  })

  const funnelData = [
    { name: 'Applied', value: report?.funnel?.applied || 120 },
    { name: 'Interviewed', value: report?.funnel?.interviewed || 45 },
    { name: 'Offered', value: report?.funnel?.offered || 12 },
    { name: 'Hired', value: report?.hired_last_30_days || 8 },
  ];

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Recruitment Analytics</h1>
            <p className="text-slate-500">Comprehensive report on hiring efficiency and pipeline performance.</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm">
            <Filter size={18} />
            Filter Data
          </button>
        </header>

        {/* Funnel Visualization */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="text-blue-500" size={20} />
              Recruitment Funnel
            </h3>
            <div className="flex gap-4">
              {funnelData.map((item, i) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }}></div>
                  <span className="text-xs font-bold text-slate-500 uppercase">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="h-64 flex items-end gap-1 px-4">
            {funnelData.map((step, i) => {
              const height = (step.value / funnelData[0].value) * 100
              const conversion = i > 0 ? ((step.value / funnelData[i-1].value) * 100).toFixed(1) : null
              
              return (
                <div key={step.name} className="flex-1 flex flex-col items-center gap-4 group">
                  <div className="relative w-full flex flex-col items-center">
                    {conversion && (
                       <div className="absolute -left-1/2 top-1/2 -translate-y-1/2 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full z-10 shadow-lg">
                         {conversion}%
                       </div>
                    )}
                    <div 
                      className="w-full rounded-2xl transition-all duration-500 group-hover:opacity-80" 
                      style={{ 
                        height: `${height}%`, 
                        background: `linear-gradient(to bottom, ${COLORS[i]}, ${COLORS[i]}dd)`,
                        minHeight: '20px'
                      }}
                    ></div>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold text-slate-900">{step.value}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{step.name}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Department Breakdown */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Hiring by Department</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report?.department_breakdown || [{name: 'Eng', count: 12}]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Efficiency Metrics */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Efficiency KPIs</h3>
            <div className="space-y-6">
              {[
                { label: 'Time to Hire', value: '18 Days', icon: <Calendar size={18} />, color: 'bg-emerald-50 text-emerald-600' },
                { label: 'Quality of Hire', value: '84%', icon: <Award size={18} />, color: 'bg-blue-50 text-blue-600' },
                { label: 'Application Growth', value: '+12%', icon: <Users size={18} />, color: 'bg-purple-50 text-purple-600' },
              ].map(kpi => (
                <div key={kpi.label} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 ${kpi.color} rounded-xl`}>{kpi.icon}</div>
                    <span className="font-bold text-slate-700">{kpi.label}</span>
                  </div>
                  <span className="text-xl font-bold text-slate-900">{kpi.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
