import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Briefcase, Calendar, CheckCircle, 
  Clock, ArrowRight, User, FileText, 
  Search, Bell, Zap, BrainCircuit
} from 'lucide-react'
import { format } from 'date-fns'

const StatusBadge = ({ status }) => {
  const styles = {
    pending: 'bg-blue-50 text-blue-600',
    reviewed: 'bg-amber-50 text-amber-600',
    interviewed: 'bg-purple-50 text-purple-600',
    accepted: 'bg-emerald-50 text-emerald-600',
    rejected: 'bg-red-50 text-red-600'
  }
  return (
    <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${styles[status] || 'bg-slate-100 text-slate-500'}`}>
      {status}
    </span>
  )
}

export default function CandidateDashboard() {
  const navigate = useNavigate()
  const { data: dashboard, isLoading: dashboardLoading } = useQuery({
    queryKey: ['candidate-dashboard'],
    queryFn: async () => api.get('/candidate/dashboard')
  })
  
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['candidate-profile'],
    queryFn: async () => api.get('/candidate/profile')
  })

  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: async () => api.get('/candidate/my-applications')
  })

  const { data: interviews, isLoading: interLoading } = useQuery({
    queryKey: ['my-interviews'],
    queryFn: async () => api.get('/candidate/my-interviews')
  })

  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ['browse-jobs'],
    queryFn: async () => api.get('/jobs')
  })

  return (
    <Layout>
      <div className="space-y-8">
        {/* Premium Welcome Banner */}
        <div className="bg-slate-900 rounded-3xl p-8 md:p-12 text-white relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <h1 className="text-3xl md:text-4xl font-bold font-outfit mb-4">Welcome back, {dashboard?.candidate?.full_name || profile?.full_name?.split(' ')[0]}! ✨</h1>
            <p className="text-slate-400 text-lg mb-8 leading-relaxed">
              Your profile is <span className="text-blue-400 font-bold">{dashboard?.stats?.profile_completion || 30}% complete</span>. Candidates with complete profiles are 3x more likely to be interviewed.
            </p>
            <div className="flex flex-wrap gap-4">
              {dashboard?.stats?.profile_completion < 100 ? (
                <>
                  <Link 
                    to="/candidate/profile"
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-blue-600/20"
                  >
                    Complete Profile <ArrowRight size={18} />
                  </Link>
                  {!dashboard?.candidate?.has_resume_text && (
                    <Link 
                      to="/candidate/resume"
                      className="px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-amber-600/20"
                    >
                      ⚠️ Upload Resume <ArrowRight size={18} />
                    </Link>
                  )}
                </>
              ) : (
                <span className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-2">
                  <CheckCircle size={18} /> Profile Complete
                </span>
              )}
              <Link 
                to="/candidate/jobs"
                className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition-all border border-white/10"
              >
                Browse Jobs
              </Link>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/20 rounded-full -mr-48 -mt-48 blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 rounded-full -ml-32 -mb-32 blur-3xl"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Feed: Applications */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Active Applications</h3>
              <button 
                onClick={() => navigate('/candidate/applications')}
                className="text-sm font-bold text-blue-600 hover:text-blue-700"
              >
                View All
              </button>
            </div>
            
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Position</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Last Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appsLoading ? (
                    [1, 2, 3].map(i => <tr key={i} className="animate-pulse h-16 bg-slate-50/50"></tr>)
                  ) : applications?.slice(0, 5).map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                            <Briefcase size={18} />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{app.job_title || app.job?.title || 'Unknown Position'}</p>
                            <p className="text-xs text-slate-500">{app.job?.company || 'AI HR Systems'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 font-medium italic">
                        {app.applied_at ? format(new Date(app.applied_at), 'MMM dd, yyyy') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sidebar: Interactions */}
          <div className="space-y-8">
            {/* Next Interview Card */}
            <div className="bg-white p-6 rounded-3xl border-2 border-blue-100 shadow-xl shadow-blue-600/5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-900">Up Next</h3>
                <div className="p-2 bg-blue-600 text-white rounded-xl">
                  <Calendar size={18} />
                </div>
              </div>
              
              {interLoading ? (
                <div className="h-24 bg-slate-50 animate-pulse rounded-2xl" />
              ) : interviews?.[0] ? (
                <div className="space-y-4">
                   <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl flex flex-col items-center justify-center">
                         <span className="text-[10px] font-bold text-slate-400 uppercase">{format(new Date(interviews[0].scheduled_at), 'MMM')}</span>
                         <span className="text-xl font-bold text-slate-900">{format(new Date(interviews[0].scheduled_at), 'dd')}</span>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{interviews[0].job?.title || 'Scheduled Interview'}</p>
                        <p className="text-xs text-slate-500 font-medium">Virtual Interview • {format(new Date(interviews[0].scheduled_at), 'HH:mm')}</p>
                      </div>
                   </div>
                   <button className="w-full py-3 bg-blue-50 text-blue-600 rounded-xl font-bold hover:bg-blue-100 transition-all text-sm">
                     Prepare with AI Assistant
                   </button>
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-sm font-medium text-slate-400">No interviews scheduled yet.</p>
                </div>
              )}
            </div>

            {/* AI Recommendations */}
            <div className="space-y-4">
               <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                 <BrainCircuit className="text-purple-500" size={20} />
                 Top Job Matches
               </h3>
               {jobsLoading ? (
                 [1, 2].map(i => <div key={i} className="h-20 bg-slate-50 animate-pulse rounded-2xl" />)
               ) : jobs?.slice(0, 2).map((job) => {
                 const mockScore = Math.floor(85 + (job.id % 15)) // Mock match score
                 return (
                 <div key={job.id} onClick={() => navigate('/candidate/jobs')} className="p-4 bg-white border border-slate-200 rounded-2xl hover:border-purple-500 transition-all cursor-pointer group">
                   <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-50 text-purple-600 rounded-full uppercase">{mockScore}% Match</span>
                     <ArrowRight size={14} className="text-slate-300 group-hover:text-purple-500 transition-all" />
                   </div>
                   <p className="font-bold text-slate-900 text-sm">{job.title}</p>
                   <p className="text-xs text-slate-500 mt-1">{job.department} • {job.location}</p>
                 </div>
               )})}
               {!jobsLoading && jobs?.length === 0 && (
                 <p className="text-sm text-slate-500 italic">No job matches available.</p>
               )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
