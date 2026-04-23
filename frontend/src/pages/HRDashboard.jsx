import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../services/api'

import Layout from '../components/Layout'
import { 
  Users, Briefcase, Calendar, CheckCircle, 
  Clock, ArrowRight, UserCheck, UserPlus, Zap
} from 'lucide-react'
import { format } from 'date-fns'

const FunnelStep = ({ label, count, icon, color }) => (
  <div className="flex-1 flex flex-col items-center p-6 bg-white rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
    <div className={`p-3 ${color} rounded-2xl mb-4 transition-transform group-hover:scale-110`}>
      {icon}
    </div>
    <p className="text-2xl font-bold text-slate-900 mb-1">{count}</p>
    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{label}</p>
    <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-full -mr-12 -mt-12 -z-10"></div>
  </div>
)

export default function HRDashboard() {
  const { data: report, isLoading: reportLoading, error: reportError } = useQuery({
    queryKey: ['hr-report'],
    queryFn: async () => api.get('/hr/reports/hiring')
  })

  const { data: pendingCandidates, isLoading: candidatesLoading, error: candidatesError } = useQuery({
    queryKey: ['hr-pending-candidates'],
    queryFn: async () => api.get('/hr/candidates?status_filter=pending')
  })

  const funnel = report?.funnel || {}
  const hiringCount = report?.hired_last_30_days || report?.hired_count || 0

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Recruitment Overview</h1>
            <p className="text-slate-500">Track your hiring funnel and manage candidate pipeline.</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20">
              <UserPlus size={18} />
              Add Candidate
            </button>
          </div>
        </header>

        {/* Funnel Section */}
        <div className="flex flex-col md:flex-row gap-6">
          <FunnelStep 
            label="Applied" 
            count={funnel.applied || 0} 
            icon={<Briefcase size={20} />} 
            color="bg-blue-50 text-blue-600" 
          />
          <FunnelStep 
            label="Interviewed" 
            count={funnel.interviewed || 0} 
            icon={<Calendar size={20} />} 
            color="bg-purple-50 text-purple-600" 
          />
          <FunnelStep 
            label="Offered" 
            count={funnel.offered || 0} 
            icon={<UserCheck size={20} />} 
            color="bg-amber-50 text-amber-600" 
          />
          <FunnelStep 
            label="Hired" 
            count={hiringCount} 
            icon={<CheckCircle size={20} />} 
            color="bg-emerald-50 text-emerald-600" 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Pipeline */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Pending Review</h2>
                <span className="bg-blue-50 text-blue-600 text-xs font-bold px-3 py-1 rounded-full">{pendingCandidates?.length || 0} New</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <tbody className="divide-y divide-slate-50">
                    {candidatesLoading ? (
                      [1, 2, 3].map(i => <tr key={i} className="animate-pulse h-16 bg-slate-50"></tr>)
                    ) : candidatesError ? (
                      <tr>
                        <td colSpan="4" className="px-6 py-8 text-center">
                          <div className="text-red-500 font-medium">We could not load the candidate list. Please check your connection and try again.</div>
                        </td>
                      </tr>
                    ) : pendingCandidates?.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="px-6 py-12 text-center">
                          <Users size={48} className="mx-auto text-slate-200 mb-4" />
                          <p className="text-slate-500 font-medium mb-2">No candidates awaiting review</p>
                          <p className="text-slate-400 text-sm">You are all caught up. New applications will appear here when candidates apply.</p>
                        </td>
                      </tr>
                    ) : pendingCandidates?.map((candidate) => (
                      <tr key={candidate.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-sm font-semibold text-slate-700">{candidate.full_name}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{candidate.domain}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                             <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-500" style={{ width: '85%' }}></div>
                             </div>
                             <span className="text-xs font-bold text-blue-600">85% Match</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link 
                            to="/hr/candidates" 
                            className="text-blue-600 hover:text-blue-700 font-bold text-sm bg-blue-50 px-4 py-1.5 rounded-lg transition-all inline-block"
                          >
                            Review Candidate
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Side Info */}
          <div className="space-y-6">
            <div className="bg-slate-900 rounded-3xl p-8 text-white">
              <div className="flex items-center gap-3 mb-6">
                <Zap className="text-blue-400" size={24} />
                <h2 className="text-xl font-bold">AI Recruiter Assistant</h2>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                I've analyzed all 12 recent resumes. Sarah Jenkins and Michael Wu are high-probability matches for the Senior Frontend Engineer role.
              </p>
              <button className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
                Open AI Chat <ArrowRight size={18} />
              </button>
            </div>
            
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Today's Schedule</h2>
              <div className="space-y-4">
                {[
                  { time: '10:00 AM', name: 'Alice Smith', dev: 'Python Dev' },
                  { time: '02:30 PM', name: 'Robert Lee', dev: 'UI/UX Lead' }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-2xl transition-all">
                    <div className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">{item.time}</div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.name}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">{item.dev}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
