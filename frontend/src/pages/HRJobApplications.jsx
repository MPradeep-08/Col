import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Users, ArrowLeft, FileText, 
  BrainCircuit, CheckCircle, XCircle,
  MoreVertical, Mail, Phone, ExternalLink
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function HRJobApplications() {
  const { jobId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: job, isLoading: jobLoading } = useQuery({
    queryKey: ['hr-job', jobId],
    queryFn: async () => api.get(`/admin/jobs/${jobId}`)
  })

  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: ['hr-job-applications', jobId],
    queryFn: async () => api.get(`/hr/applications?job_id=${jobId}`)
  })

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
             <button 
               onClick={() => navigate('/admin/jobs')}
               className="p-2 hover:bg-slate-100 rounded-xl transition-all text-slate-400 hover:text-slate-900"
             >
                <ArrowLeft size={24} />
             </button>
             <div>
                <h1 className="text-2xl font-bold text-slate-900 font-outfit uppercase tracking-wider">{job?.title || 'Loading...'}</h1>
                <p className="text-slate-500 font-medium">Reviewing {applications?.length || 0} active applicants</p>
             </div>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl font-bold border border-blue-100">
             <Users size={18} />
             <span className="text-xs uppercase tracking-widest leading-none">Job Stage: Intake</span>
          </div>
        </header>

        {/* Applicant Table */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
           <table className="w-full text-left">
              <thead>
                 <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Applicant</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">AI Suitability</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Applied</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase text-right">Action</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                 {appsLoading ? (
                    [1, 2, 3].map(i => <tr key={i} className="animate-pulse h-20 bg-slate-50/50"></tr>)
                 ) : (applications || []).map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/50 transition-colors group">
                       <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold">
                                {app.candidate?.full_name?.charAt(0)}
                             </div>
                             <div>
                                <p className="font-bold text-slate-900">{app.candidate?.full_name}</p>
                                <div className="flex gap-3 mt-1">
                                   <span className="text-[10px] text-slate-400 flex items-center gap-1 font-bold uppercase"><Mail size={10} /> Contact</span>
                                   <span className="text-[10px] text-slate-400 flex items-center gap-1 font-bold uppercase"><Phone size={10} /> Call</span>
                                </div>
                             </div>
                          </div>
                       </td>
                       <td className="px-8 py-6">
                          <div className="flex items-center gap-3">
                             <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className={`h-full ${app.candidate?.ai_score > 70 ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${app.candidate?.ai_score || 0}%` }}></div>
                             </div>
                             <div className="flex items-center gap-1 text-xs font-bold text-slate-700">
                                <BrainCircuit size={14} className="text-blue-500" /> {app.candidate?.ai_score || 0}%
                             </div>
                          </div>
                       </td>
                       <td className="px-8 py-6 text-sm text-slate-500 font-medium">
                          {app.created_at ? format(new Date(app.created_at), 'MMM dd') : 'N/A'}
                       </td>
                       <td className="px-8 py-6">
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                             app.status === 'pending' ? 'bg-blue-50 text-blue-600' :
                             app.status === 'accepted' ? 'bg-emerald-50 text-emerald-600' :
                             'bg-red-50 text-red-600'
                          }`}>
                             {app.status}
                          </span>
                       </td>
                       <td className="px-8 py-6 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                             <Link 
                               to="/hr/candidates"
                               className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" 
                               title="Review Profile"
                             >
                                <ExternalLink size={18} />
                             </Link>
                             <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="View Resume">
                                <FileText size={18} />
                             </button>
                          </div>
                       </td>
                    </tr>
                 ))}
              </tbody>
           </table>
           {!appsLoading && (!applications || applications.length === 0) && (
              <div className="p-20 text-center text-slate-400">
                 <Users size={64} className="mx-auto mb-6 opacity-10" />
                 <h3 className="text-lg font-bold text-slate-900 mb-2">No Applications Yet</h3>
                 <p className="font-medium max-w-sm mx-auto">This job hasn't received any applicants yet. Check back once you've publicized the role.</p>
              </div>
           )}
        </div>
      </div>
    </Layout>
  )
}
