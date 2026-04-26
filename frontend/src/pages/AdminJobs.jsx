import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Briefcase, Plus, Search, Filter, 
  MapPin, DollarSign, Sparkles, Trash2, 
  Edit3, Eye, MoreHorizontal, Calendar, Share2 
} from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function AdminJobs() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingJob, setEditingJob] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    department: '',
    location: '',
    salary_range: '',
    description: '',
    requirements: '',
    is_active: true
  })

  // Queries
  const { data: jobs, isLoading } = useQuery({
    queryKey: ['admin-jobs'],
    queryFn: async () => api.get('/admin/jobs')
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (data) => api.post('/admin/jobs', data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-jobs'])
      toast.success('Job posting has been published and is now visible to candidates.')
      setIsModalOpen(false)
      resetForm()
    },
    onError: (err) => {
      toast.error(err?.response?.data?.detail || 'Failed to create job posting. Please check all fields.')
    }
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => api.put(`/admin/jobs/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-jobs'])
      toast.success('Job posting has been updated with your changes.')
      setIsModalOpen(false)
      resetForm()
    },
    onError: (err) => {
      toast.error(err?.response?.data?.detail || 'Failed to update job posting. Please check all fields.')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => api.delete(`/admin/jobs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-jobs'])
      toast.success('Job posting has been removed.')
    }
  })

  const handleAiGenerate = async () => {
    if (!formData.title) return toast.error('Please enter a job title before generating a description.')
    setIsGenerating(true)
    try {
      const res = await api.post('/chatbot/message', { 
        message: `Write a professional job description and requirements for a "${formData.title}" role. Return as JSON with "description" and "requirements" keys.`
      })
      // Attempt to parse JSON from AI response
      try {
        const cleaned = res.response.match(/\{.*\}/s)[0]
        const parsed = JSON.parse(cleaned)
        setFormData(prev => ({ ...prev, ...parsed }))
        toast.success('AI has generated a job description based on your title. Review and edit as needed.')
      } catch (e) {
        setFormData(prev => ({ ...prev, description: res.response }))
        toast.success('A job description has been created. You can now review and customize it.')
      }
    } catch (err) {
      toast.error('We could not generate a description at this time. Please try again or write your own.')
    } finally {
      setIsGenerating(false)
    }
  }

  const resetForm = () => {
    setFormData({ title: '', department: '', location: '', salary_range: '', description: '', requirements: '', is_active: true })
    setEditingJob(null)
  }

  const openEdit = (job) => {
    setEditingJob(job)
    setFormData({ ...job })
    setIsModalOpen(true)
  }

  return (
    <Layout>
      <div className="space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Job Management</h1>
            <p className="text-slate-500">Create and manage active job postings.</p>
          </div>
          <button 
            onClick={() => { resetForm(); setIsModalOpen(true) }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
          >
            <Plus size={20} />
            Post New Job
          </button>
        </header>

        {/* Jobs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            [1, 2, 3].map(i => <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-2xl" />)
          ) : jobs?.map((job) => (
            <div key={job.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <Briefcase size={24} />
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => openEdit(job)}
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                  >
                    <Edit3 size={18} />
                  </button>
                  <button 
                    onClick={() => { 
                      console.log('Attempting to delete job:', job.id);
                      if(window.confirm(`Delete the job posting for "${job.title}"? This will remove it from the careers page and archive all applications. This action cannot be undone.`)) {
                        deleteMutation.mutate(job.id)
                      }
                    }}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">{job.title}</h3>
              <p className="text-blue-600 text-sm font-semibold mb-4">{job.department}</p>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                  <MapPin size={16} /> {job.location}
                </div>
                <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                  <DollarSign size={16} /> {job.salary_range}
                </div>
                <div className="flex items-center gap-2 text-slate-400 text-xs">
                  <Calendar size={14} /> Posted on {job.created_at ? format(new Date(job.created_at), 'MMM dd, yyyy') : 'N/A'}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-md ${
                  job.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-500'
                }`}>
                  {job.is_active ? 'Active' : 'Closed'}
                </span>
                <Link 
                  to={`/hr/job/${job.id}/applications`}
                  className="text-blue-600 hover:text-blue-700 text-sm font-black flex items-center gap-2 group/btn"
                >
                  Analyze Applicants 
                  <Eye size={16} className="group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-900">{editingJob ? 'Edit Job Posting' : 'Post New Job'}</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 px-4">✕</button>
              </div>
              
              <div className="p-8 overflow-y-auto space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Job Title</label>
                    <input 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      value={formData.title}
                      onChange={e => setFormData({...formData, title: e.target.value})}
                      placeholder="e.g. Senior Product Designer"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Department</label>
                    <input 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      value={formData.department}
                      onChange={e => setFormData({...formData, department: e.target.value})}
                      placeholder="e.g. Design"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Location</label>
                    <input 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      value={formData.location}
                      onChange={e => setFormData({...formData, location: e.target.value})}
                      placeholder="e.g. Remote / New York"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Salary Range</label>
                    <input 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      value={formData.salary_range}
                      onChange={e => setFormData({...formData, salary_range: e.target.value})}
                      placeholder="e.g. $120k - $160k"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Description</label>
                    <button 
                      onClick={handleAiGenerate}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-md hover:bg-purple-100 transition-all uppercase tracking-tight"
                    >
                      <Sparkles size={12} /> {isGenerating ? 'AI Thinking...' : 'AI Suggestions'}
                    </button>
                  </div>
                  <textarea 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all h-32"
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    placeholder="Describe the role and impact..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Requirements</label>
                  <textarea 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all h-32"
                    value={formData.requirements}
                    onChange={e => setFormData({...formData, requirements: e.target.value})}
                    placeholder="List required skills and experience..."
                  />
                </div>
              </div>

              <div className="p-8 border-t border-slate-100 flex items-center justify-end gap-4">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    if (!formData.title?.trim() || !formData.department?.trim() || !formData.location?.trim() || !formData.salary_range?.trim() || !formData.description?.trim() || !formData.requirements?.trim()) {
                      toast.error('Please fill in all required fields.')
                      return
                    }
                    if (formData.title.trim().length < 3) { toast.error('Job title must be at least 3 characters.'); return }
                    if (formData.department.trim().length < 2) { toast.error('Department must be at least 2 characters.'); return }
                    if (formData.location.trim().length < 2) { toast.error('Location must be at least 2 characters.'); return }
                    if (formData.description.trim().length < 5) { toast.error('Description must be at least 5 characters.'); return }
                    if (formData.requirements.trim().length < 5) { toast.error('Requirements must be at least 5 characters.'); return }
                    if (!/\d/.test(formData.salary_range)) { toast.error('Salary range must include a number (e.g. $80k–$120k).'); return }
                    editingJob ? updateMutation.mutate({ id: editingJob.id, data: formData }) : createMutation.mutate(formData)
                  }}
                  disabled={createMutation.isLoading || updateMutation.isLoading}
                  className="px-8 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {editingJob ? 'Save Changes' : 'Publish Job'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
