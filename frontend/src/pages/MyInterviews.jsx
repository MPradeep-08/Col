import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Calendar, Video, Clock, Briefcase, 
  User, CheckCircle, ExternalLink, BrainCircuit,
  AlertCircle, ChevronRight, Zap, Info
} from 'lucide-react'
import { format } from 'date-fns'

const StatusBadge = ({ status }) => {
  const styles = {
    scheduled: 'bg-blue-50 text-blue-600',
    completed: 'bg-emerald-50 text-emerald-600',
    cancelled: 'bg-red-50 text-red-600'
  }
  return (
    <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${styles[status?.toLowerCase()] || 'bg-slate-100 text-slate-500'}`}>
      {status}
    </span>
  )
}

export default function MyInterviews() {
  const { user } = useAuth()
  const { data: interviews, isLoading } = useQuery({
    queryKey: ['my-interviews-full'],
    queryFn: async () => api.get('/candidate/my-interviews')
  })

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="text-blue-600" size={28} />
              Interview Schedule
            </h1>
            <p className="text-slate-500">Track and prepare for your upcoming talent assessments.</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center gap-2 border border-emerald-100">
                <CheckCircle size={18} />
                <span className="text-xs font-bold">Preparation Ready</span>
             </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Feed: Interviews */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
               <table className="w-full text-left">
                 <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Interview Details</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Schedule</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase text-center">Status</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase text-right">Join</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                     {isLoading ? (
                       [1, 2, 3].map(i => <tr key={i} className="animate-pulse h-20 bg-slate-50/50"><td colSpan={4} className="h-20"></td></tr>)
                     ) : !interviews || interviews.length === 0 ? (
                       <tr><td colSpan={4} className="px-8 py-16 text-center text-slate-400 font-medium">No interviews scheduled yet.</td></tr>
                     ) : interviews.map((int, i) => (
                      <tr key={int.id || i} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                                 <Video size={18} />
                              </div>
                              <div>
                                  <p className="font-bold text-slate-900">{int.job?.title || 'General Interview'}</p>
                                  <p className="text-xs text-slate-500 font-medium tracking-wider uppercase flex items-center gap-1">
                                     <User size={10} /> {int.interviewer || 'To be assigned'}
                                  </p>
                              </div>
                           </div>
                        </td>
                        <td className="px-8 py-6">
                           <div className="space-y-1">
                              <p className="text-sm font-bold text-slate-900">{int.scheduled_at ? format(new Date(int.scheduled_at), 'MMMM dd, yyyy') : 'April 20, 2024'}</p>
                           </div>
                        </td>
                        <td className="px-8 py-6 text-center">
                           <StatusBadge status={int.status || 'scheduled'} />
                        </td>
                        <td className="px-8 py-6 text-right">
                           {int.id && int.status !== 'completed' ? (
                             <Link 
                               to={`/interview/${int.id}`}
                               className="p-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 inline-block"
                               title="Join Interview"
                             >
                                <ExternalLink size={18} />
                             </Link>
                           ) : int.status === 'completed' ? (
                             <div className="flex flex-col items-end gap-1">
                               <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">Score: {int.score ? `${Math.round(int.score)}%` : 'N/A'}</span>
                             </div>
                           ) : (
                             <button className="p-2.5 bg-slate-100 text-slate-400 rounded-xl font-bold cursor-not-allowed" disabled>
                                <ExternalLink size={18} />
                             </button>
                           )}
                        </td>
                      </tr>
                    ))}
                 </tbody>
               </table>
            </div>

            {/* Preparation Tip Section */}
            <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 flex flex-col md:flex-row items-center gap-6">
               <div className="p-4 bg-white rounded-2xl shadow-sm text-blue-600">
                  <BrainCircuit size={32} />
               </div>
               <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-900 mb-1">AI-Powered Prep Kit</h3>
                  <p className="text-slate-500 text-sm leading-relaxed italic">
                    "Prepare examples using the STAR method (Situation, Task, Action, Result) for behavioral questions. We've matched your profile with typical questions for Software Engineering roles."
                  </p>
               </div>
               <button className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all text-sm whitespace-nowrap">
                  Generate Questions
               </button>
            </div>
          </div>

          {/* Sidebar: Checklist & Links */}
          <div className="space-y-6">
             <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm uppercase tracking-widest text-slate-400">
                  <Zap size={16} className="text-amber-500" /> Pre-Flight Checklist
                </h3>
                <div className="space-y-4">
                  {[
                    "Test camera and microphone",
                    "Stable internet connection check",
                    "Resume copy ready",
                    "2-3 questions for interviewer"
                  ].map((text, i) => (
                    <label key={i} className="flex items-center gap-3 cursor-pointer group">
                       <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                       <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">{text}</span>
                    </label>
                  ))}
                </div>
             </div>

             <div className="bg-blue-600 rounded-3xl p-6 text-white overflow-hidden relative">
                <div className="relative z-10">
                   <h3 className="font-bold mb-2">Need help?</h3>
                   <p className="text-blue-100 text-xs mb-4 leading-relaxed">Reach out to our candidate experience team if you have any technical difficulties before your session.</p>
                   <button className="w-full py-2 bg-white/20 hover:bg-white/30 rounded-xl font-bold text-white transition-all text-xs border border-white/20">
                      Contact Support
                   </button>
                </div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
             </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
