import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  ClipboardList, Clock, CheckCircle, 
  XCircle, Filter, Search, ChevronRight,
  Info, ExternalLink, Calendar, MessageCircle
} from 'lucide-react'
import { format } from 'date-fns'

const StatusTag = ({ status }) => {
  const styles = {
    pending: 'bg-blue-50 text-blue-600',
    reviewed: 'bg-amber-50 text-amber-600',
    interviewed: 'bg-purple-50 text-purple-600',
    accepted: 'bg-emerald-50 text-emerald-600',
    rejected: 'bg-red-50 text-red-600'
  }
  return (
    <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${styles[status?.toLowerCase()] || 'bg-slate-100 text-slate-500'}`}>
      {status}
    </span>
  )
}

export default function MyApplications() {
  const [searchTerm, setSearchTerm] = useState('')

  const { data: applications, isLoading } = useQuery({
    queryKey: ['my-applications-full'],
    queryFn: async () => api.get('/candidate/my-applications')
  })

  const filteredApps = applications?.filter(app => {
    const title = app.job_title || app.job?.title || '';
    const dept = app.job?.department || '';
    return title.toLowerCase().includes(searchTerm.toLowerCase()) || 
           dept.toLowerCase().includes(searchTerm.toLowerCase());
  })

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="text-blue-600" size={28} />
              My Applications
            </h1>
            <p className="text-slate-500">Track your progress and updates for all applied roles.</p>
          </div>
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm transition-all focus-within:ring-2 focus-within:ring-blue-500">
            <Search className="text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search applications..." 
              className="bg-transparent border-none outline-none text-sm font-medium text-slate-600 w-48"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </header>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
           <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <Info size={14} /> Application Stages:
           </div>
           {['Applied', 'Reviewed', 'Interviewed', 'Accepted', 'Rejected'].map(stage => (
             <div key={stage} className="flex items-center gap-2">
                <StatusTag status={stage} />
             </div>
           ))}
        </div>

        {/* Application List */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Role & Department</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Applied Date</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase text-center">Status</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase text-right">View Journey</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  [1, 2, 3, 4].map(i => <tr key={i} className="animate-pulse h-20 bg-slate-50/50"></tr>)
                ) : filteredApps?.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                          <ExternalLink size={18} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{app.job_title || app.job?.title}</p>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{app.job_department || app.job?.department || 'General'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                          <Calendar size={14} className="text-slate-400" />
                          {format(new Date(app.applied_at || app.created_at), 'MMM dd, yyyy')}
                       </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                       <StatusTag status={app.status} />
                    </td>
                    <td className="px-8 py-6 text-right">
                       <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                          <ChevronRight size={20} />
                       </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!isLoading && filteredApps?.length === 0 && (
             <div className="p-12 text-center text-slate-400">
                <ClipboardList size={48} className="mx-auto mb-4 opacity-10" />
                <p className="font-medium">No applications match your search.</p>
                <p className="text-slate-400 text-sm mt-1">Try adjusting your search terms, or browse available positions to apply.</p>
                <Link to="/candidate/jobs" className="mt-4 text-sm font-bold text-blue-600 hover:underline inline-block">Browse open positions</Link>
             </div>
          )}
        </div>

        {/* AI Insight Section */}
        <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden">
           <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                 <div className="p-3 bg-blue-600 text-white rounded-2xl">
                    <MessageCircle size={24} />
                 </div>
                 <div>
                    <h3 className="text-xl font-bold font-outfit">Interview Readiness</h3>
                    <p className="text-slate-400 text-sm italic">Prepare for your upcoming sessions with our AI-driven preparation tools.</p>
                 </div>
              </div>
              <Link to="/candidate/interviews" className="px-6 py-3 bg-white text-slate-900 rounded-xl font-bold hover:bg-slate-100 transition-all text-sm">
                 Open Prep Center
              </Link>
           </div>
           <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        </div>
      </div>
    </Layout>
  )
}
