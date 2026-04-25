import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Briefcase, Search, Filter, 
  MapPin, DollarSign, BrainCircuit,
  ArrowRight, ShieldCheck, Zap, Info,
  ChevronDown, ChevronUp, Clock, FileText
} from 'lucide-react'
import toast from 'react-hot-toast'

const MatchBadge = ({ score }) => {
  const color = score > 80 ? 'text-emerald-600 bg-emerald-50' : score > 60 ? 'text-blue-600 bg-blue-50' : 'text-slate-500 bg-slate-50'
  return (
    <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${color}`}>
      <BrainCircuit size={10} /> {score}% Match
    </div>
  )
}

export default function JobListings() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [deptFilter, setDeptFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['browse-jobs'],
    queryFn: async () => api.get('/jobs')
  })

  const { data: profile } = useQuery({
    queryKey: ['candidate-profile-lite'],
    queryFn: async () => api.get('/candidate/profile')
  })

  const [applyingId, setApplyingId] = useState(null)
  const isApplyingRef = React.useRef(false)

  const applyMutation = useMutation({
    mutationFn: async (jobId) => {
      setApplyingId(jobId)
      return api.post(`/candidate/jobs/${jobId}/apply`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['browse-jobs'])
      queryClient.invalidateQueries(['candidate-applications'])
      toast.success('Application submitted! Tracking details are now available in My Applications.')
    },
    onError: (err) => {
       // API interceptor returns message string directly, not error object
       const errorMessage = typeof err === 'string' ? err : err.message || 'Application failed';
       
       if (errorMessage === "Please upload your resume first" || errorMessage.includes("upload your resume")) {
         toast.error(
           <div className="flex flex-col gap-2">
             <span>⚠️ Please upload your resume first to apply</span>
             <Link to="/candidate/resume" className="text-blue-600 underline font-bold">Go to Resume Upload →</Link>
           </div>,
           { duration: 6000 }
         )
       } else if (errorMessage.includes('Already applied') || errorMessage.includes('already applied')) {
         toast.error(
           <div className="flex flex-col gap-2">
             <span>✓ You have already applied for this job</span>
             <Link to="/candidate/applications" className="text-blue-600 underline font-bold">View My Applications →</Link>
           </div>,
           { duration: 5000 }
         )
       } else if (errorMessage.includes('Job not found') || errorMessage.includes('inactive')) {
         toast.error(
           <div>
             <span>⚠️ {errorMessage}</span>
           </div>,
           { duration: 5000 }
         )
       } else {
         // Show the actual error message from backend
         toast.error(
           <div className="flex flex-col gap-1">
             <span className="font-semibold">Application Error</span>
             <span className="text-sm opacity-90">{errorMessage}</span>
           </div>,
           { duration: 5000 }
         )
       }
    },
    onSettled: () => {
      setApplyingId(null)
      isApplyingRef.current = false
    }
  })

  const filteredJobs = jobs?.filter(j => 
    (deptFilter === 'all' || j.department?.toLowerCase() === deptFilter.toLowerCase()) &&
    (j.title?.toLowerCase().includes(searchTerm.toLowerCase()) || j.description?.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const departments = ['all', ...new Set(jobs?.map(j => j.department) || [])]

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-outfit flex items-center gap-2">
              <Briefcase className="text-blue-600" size={28} />
              Career Opportunities
            </h1>
            <p className="text-slate-500 font-medium">Find your next challenge in our growing global team.</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl flex items-center gap-2 border border-blue-100">
                <ShieldCheck size={18} />
                <span className="text-xs font-bold">Verified Employer</span>
             </div>
          </div>
        </header>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by title, keywords, or skills..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium text-slate-600 text-sm"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              {departments.map(d => (
                <option key={d} value={d} className="capitalize">{d === 'all' ? 'All Departments' : d}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Job Grid */}
        <div className="grid grid-cols-1 gap-6">
          {isLoading ? (
            [1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-100 animate-pulse rounded-3xl" />)
          ) : filteredJobs?.map((job) => {
            const isExpanded = expandedId === job.id
            const mockScore = Math.floor(75 + (job.id % 25)) // In real app, AI score from backend
            
            return (
              <div key={job.id} className={`bg-white rounded-3xl border transition-all duration-300 overflow-hidden ${
                isExpanded ? 'border-blue-500 shadow-xl' : 'border-slate-200 shadow-sm hover:border-slate-300'
              }`}>
                <div 
                  className="p-6 md:p-8 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-6"
                  onClick={() => setExpandedId(isExpanded ? null : job.id)}
                >
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors uppercase font-outfit tracking-wide">{job.title}</h3>
                      <MatchBadge score={mockScore} />
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <span className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md"><MapPin size={14} className="text-blue-400" /> {job.location}</span>
                      <span className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md"><Briefcase size={14} className="text-purple-400" /> {job.department}</span>
                      <span className="flex items-center gap-1.5 bg-emerald-50 text-emerald-600 px-2 py-1 rounded-md"><DollarSign size={14} /> {job.salary_range}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 self-end md:self-center">
                     <button 
                       onClick={(e) => { 
                         e.stopPropagation(); 
                         if (!isApplyingRef.current) {
                           isApplyingRef.current = true;
                           applyMutation.mutate(job.id);
                         }
                       }}
                       disabled={applyingId === job.id}
                       className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 text-sm whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                       {applyingId === job.id ? 'Applying...' : 'Apply Now'}
                     </button>
                     {isExpanded ? <ChevronUp size={24} className="text-slate-300" /> : <ChevronDown size={24} className="text-slate-300" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-8 pb-8 space-y-8 animate-in slide-in-from-top-4 duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-slate-100 pt-8">
                       <div className="space-y-4">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                             <FileText size={14} className="text-blue-500" /> Job Description
                          </h4>
                          <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">{job.description}</p>
                       </div>
                       <div className="space-y-4">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                             <Zap size={14} className="text-amber-500" /> Key Requirements
                          </h4>
                          <ul className="space-y-2">
                             {job.requirements?.split('\n').map((req, i) => (
                               <li key={i} className="flex gap-2 text-sm text-slate-600 font-medium">
                                 <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 shrink-0"></span>
                                 {req}
                               </li>
                             ))}
                          </ul>
                       </div>
                    </div>
                    <div className="bg-slate-50 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                       <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
                             <Info size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">AI Application Coaching Available</p>
                            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Apply to unlock interview preparation guides.</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4 text-xs font-bold text-slate-400">
                          <span className="flex items-center gap-1"><Clock size={14} /> Posted 2 days ago</span>
                       </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </Layout>
  )
}
