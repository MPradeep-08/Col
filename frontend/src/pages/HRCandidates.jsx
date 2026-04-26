import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Users, Search, Filter, 
  FileText, Calendar, CheckCircle, 
  UserPlus, ExternalLink, HelpCircle, 
  ChevronDown, BrainCircuit, Zap
} from 'lucide-react'
import toast from 'react-hot-toast'

const StatusBadge = ({ status }) => {
  const styles = {
    pending: 'bg-blue-50 text-blue-600',
    reviewed: 'bg-amber-50 text-amber-600',
    interviewed: 'bg-purple-50 text-purple-600',
    accepted: 'bg-emerald-50 text-emerald-600',
    rejected: 'bg-red-50 text-red-600',
    hired: 'bg-slate-900 text-white'
  }
  return (
    <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${styles[status] || 'bg-slate-100 text-slate-500'}`}>
      {status}
    </span>
  )
}

export default function HRCandidates() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const { data: candidates, isLoading, error } = useQuery({
    queryKey: ['hr-candidates', statusFilter],
    queryFn: async () => api.get(`/hr/candidates${statusFilter !== 'all' ? `?status_filter=${statusFilter}` : ''}`)
  })

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }) => api.put(`/hr/candidates/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries(['hr-candidates'])
      toast.success(`Candidate status updated to ${status}`)
    }
  })

  const onboardMutation = useMutation({
    mutationFn: async (id) => api.post(`/hr/onboard?candidate_id=${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['hr-candidates'])
      toast.success('Candidate has been successfully onboarded and added to the team.')
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'We could not complete the onboarding process. Please try again or contact support.')
    }
  })

  const filteredCandidates = (candidates || []).filter(c => 
    c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Layout>
      <div className="space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Candidate Pipeline</h1>
            <p className="text-slate-500">Manage applicants across all stages of the recruitment funnel.</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20">
              <Zap size={18} />
              Run AI Analysis
            </button>
          </div>
        </header>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search candidates..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium text-slate-600"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="interviewed">Interviewed</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Candidates Table */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Candidate</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Domain</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">AI Score</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  [1, 2, 3, 4, 5].map(i => (
                    <tr key={i} className="animate-pulse h-16 bg-slate-50/50"></tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center">
                      <Users size={48} className="mx-auto text-red-200 mb-4" />
                      <p className="text-red-500 font-medium mb-2">Unable to load candidates</p>
                      <p className="text-slate-400 text-sm">We could not retrieve the candidate list. Please check your connection and try again.</p>
                    </td>
                  </tr>
                ) : filteredCandidates?.map((candidate) => (
                  <tr key={candidate.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold">
                          {candidate.full_name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{candidate.full_name || 'Unknown Candidate'}</p>
                          <p className="text-xs text-slate-500 font-medium">{candidate.email || 'No email'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-100 text-slate-600 rounded-md text-[11px] font-bold uppercase tracking-wider">
                        <BrainCircuit size={12} /> {candidate.domain || 'General'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {candidate.ai_score !== undefined ? (
                          <>
                            <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full ${candidate.ai_score > 70 ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${candidate.ai_score}%` }}></div>
                            </div>
                            <span className="text-xs font-bold text-slate-700">{candidate.ai_score}%</span>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Not Evaluated</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="relative inline-block">
                        <select 
                          value={candidate.status}
                          onChange={(e) => updateStatusMutation.mutate({ id: candidate.id, status: e.target.value })}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        >
                          <option value="pending">Pending</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="interviewed">Interviewed</option>
                          <option value="accepted">Accepted</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        <StatusBadge status={candidate.status} />
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {
                            if (candidate.resume_path) {
                              const baseUrl = api.defaults.baseURL.replace(/\/api$/, '');
                              window.open(baseUrl + '/' + candidate.resume_path, '_blank');
                            } else {
                              toast.error('No resume uploaded by this candidate');
                            }
                          }}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" 
                          title="View Resume" 
                          aria-label={`View resume for ${candidate.full_name}`}
                        >
                          <FileText size={18} />
                        </button>
                        <Link 
                          to="/hr/interviews"
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" 
                          title="Schedule Interview" 
                          aria-label={`Schedule interview with ${candidate.full_name}`}
                        >
                          <Calendar size={18} />
                        </Link>
                        <button 
                          onClick={() => { if(confirm(`Onboard ${candidate.full_name}? This will mark them as hired and add them to your team. This action cannot be undone.`)) onboardMutation.mutate(candidate.id) }}
                          className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" 
                          title="Onboard"
                          aria-label={`Onboard ${candidate.full_name}`}
                        >
                          <UserPlus size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!isLoading && filteredCandidates?.length === 0 && (
            <div className="p-12 text-center text-slate-500">
               <Users size={48} className="mx-auto text-slate-200 mb-4" />
               <p className="font-medium">No candidates match your current filters.</p>
               <p className="text-slate-400 text-sm mt-1">Try adjusting your search or filter criteria to see more results.</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
