import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Calendar, Clock, User, Briefcase, 
  Plus, Search, ChevronRight, BrainCircuit,
  Video, MapPin, MoreHorizontal, AlertCircle
} from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function HRInterviews() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedInterview, setSelectedInterview] = useState(null)
  const [scheduleError, setScheduleError] = useState('')

  const [formData, setFormData] = useState({
    candidate_id: '',
    job_id: '',
    scheduled_at: '',
    interview_type: 'virtual'
  })

  const { data: interviews, isLoading } = useQuery({
    queryKey: ['hr-interviews'],
    queryFn: async () => api.get('/interview/interviews')
  })

  const { data: candidates } = useQuery({
    queryKey: ['hr-candidates-lite'],
    queryFn: async () => api.get('/hr/candidates')
  })

  const { data: jobs } = useQuery({
    queryKey: ['admin-jobs-lite'],
    queryFn: async () => api.get('/admin/jobs')
  })

  const scheduleMutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        ...data,
        candidate_id: parseInt(data.candidate_id, 10),
        job_id: data.job_id ? parseInt(data.job_id, 10) : null,
      };
      return api.post('/interview/schedule', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['hr-interviews'])
      toast.success('Interview scheduled successfully. The candidate has been notified in the app.')
      setIsModalOpen(false)
      setScheduleError('')
    },
        onError: (err) => {
      let msg = 'Failed to schedule interview. Please check all fields.';
      const detail = err?.response?.data?.detail;
      if (typeof detail === 'string') {
        msg = detail;
      } else if (Array.isArray(detail)) {
        msg = detail.map(d => d.msg).join(', ');
      } else if (err?.message) {
        msg = err.message;
      }
      setScheduleError(msg);
      toast.error(msg);
    }
  })

  // Client-side validation before submitting schedule form
  const validateAndSchedule = () => {
    setScheduleError('')
    if (!formData.candidate_id) {
      setScheduleError('Please select a candidate.')
      return
    }
    if (!formData.scheduled_at) {
      setScheduleError('Please select a date for the interview.')
      return
    }
    const selectedDate = new Date(formData.scheduled_at)
    selectedDate.setHours(0, 0, 0, 0)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    if (selectedDate < today) {
      setScheduleError('Interview cannot be scheduled in the past.')
      return
    }
    scheduleMutation.mutate(formData)
  }

  return (
    <Layout>
      <div className="space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Interview Schedule</h1>
            <p className="text-slate-500">Coordinate and manage candidate assessments.</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
          >
            <Plus size={20} />
            Schedule Interview
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Timeline View */}
          <div className="lg:col-span-2 space-y-4">
            {isLoading ? (
              [1, 2, 3].map(i => <div key={i} className="h-24 bg-slate-100 animate-pulse rounded-2xl" />)
            ) : interviews?.map((interview) => (
              <div 
                key={interview.id} 
                onClick={() => setSelectedInterview(interview)}
                className={`p-4 bg-white border rounded-2xl cursor-pointer transition-all hover:shadow-md flex items-center gap-4 ${
                  selectedInterview?.id === interview.id ? 'border-blue-500 ring-4 ring-blue-50' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col items-center justify-center w-16 h-16 bg-blue-50 text-blue-600 rounded-xl">
                  <span className="text-xs font-bold uppercase">{format(new Date(interview.scheduled_at), 'MMM')}</span>
                  <span className="text-xl font-bold">{format(new Date(interview.scheduled_at), 'dd')}</span>
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-slate-900">{interview.candidate?.full_name}</h3>
                  <div className="flex items-center gap-4 mt-1 text-sm text-slate-500 font-medium">
                    <span className="flex items-center gap-1"><Briefcase size={14} /> {interview.job?.title}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                   <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                     interview.status === 'scheduled' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
                   }`}>
                     {interview.status}
                   </div>
                   <ChevronRight className="text-slate-300" size={20} />
                </div>
              </div>
            ))}
          </div>

          {/* Details Sidebar */}
          <div className="space-y-6">
            {selectedInterview ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sticky top-24">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                    {selectedInterview.candidate?.full_name?.charAt(0)}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{selectedInterview.candidate?.full_name}</h2>
                  <p className="text-slate-500 text-sm font-medium">{selectedInterview.candidate?.email}</p>
                </div>

                <div className="space-y-6 mb-8 pt-8 border-t border-slate-100">
                  <div className="flex items-center gap-3">
                    <Video className="text-blue-500" size={18} />
                    <div className="text-sm">
                      <p className="font-bold text-slate-900 capitalize">{selectedInterview.interview_type} Call</p>
                      <p className="text-slate-500">Google Meet link attached</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <BrainCircuit className="text-purple-500" size={18} />
                    <div className="text-sm">
                      <p className="font-bold text-slate-900">AI Preparation</p>
                      <p className="text-slate-500">3 Target questions generated</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Target Questions</h4>
                  {(() => {
                    let questions = [];
                    try {
                      questions = JSON.parse(selectedInterview.questions_json || '[]');
                    } catch (e) {
                      questions = [];
                    }
                    
                    return questions.slice(0, 3).map((q, i) => (
                      <div key={i} className="p-3 bg-slate-50 rounded-xl text-xs font-medium text-slate-700 leading-relaxed border border-slate-100">
                        {typeof q === 'string' ? q : (q.question || q.question_text || "No question text")}
                      </div>
                    ));
                  })()}
                </div>

                {selectedInterview.status === 'completed' ? (
                  <div className="mt-8 space-y-4">
                    <div className="bg-emerald-50 text-emerald-800 p-4 rounded-xl border border-emerald-100">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold uppercase tracking-widest">AI Score</span>
                        <span className="text-2xl font-black">{selectedInterview.score}%</span>
                      </div>
                      <div className="w-full bg-emerald-200/50 rounded-full h-2 overflow-hidden">
                        <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${selectedInterview.score}%` }}></div>
                      </div>
                    </div>
                    {selectedInterview.ai_feedback && (
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm text-slate-600 italic">
                        "{selectedInterview.ai_feedback}"
                      </div>
                    )}
                  </div>
                ) : (
                  <button className="w-full mt-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20">
                    Start Interview
                  </button>
                )}
              </div>
            ) : (
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center text-slate-400">
                <Calendar size={48} className="mx-auto mb-4 opacity-20" />
                <p className="font-medium">Select an interview from the list</p>
                <p className="text-slate-400 text-sm mt-1">Click on any scheduled interview to view candidate details and preparation materials.</p>
              </div>
            )}
          </div>
        </div>

        {/* Schedule Modal */}
        {isModalOpen && (
           <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
             <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-8 space-y-6">
                <h2 className="text-2xl font-bold text-slate-900">Schedule Interview</h2>
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Candidate <span className="text-red-500">*</span></label>
                    <select
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                      value={formData.candidate_id}
                      onChange={e => { setFormData({...formData, candidate_id: e.target.value}); setScheduleError('') }}
                    >
                      <option value="">Select Candidate</option>
                      {candidates?.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Position</label>
                    <select
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                      value={formData.job_id}
                      onChange={e => setFormData({...formData, job_id: e.target.value})}
                    >
                      <option value="">Select Job (optional)</option>
                      {jobs?.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Date <span className="text-red-500">*</span></label>
                    <input
                      type="date"
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                      min={new Date().toISOString().split('T')[0]}
                      value={formData.scheduled_at ? formData.scheduled_at.split('T')[0] : ''}
                      onChange={e => {
                        const date = e.target.value;
                        setFormData({...formData, scheduled_at: date ? `${date}T10:00:00` : ''})
                        setScheduleError('')
                      }}
                    />
                  </div>
                </div>
                {/* Inline validation error */}
                {scheduleError && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm font-medium text-red-600">
                    <AlertCircle size={16} />
                    {scheduleError}
                  </div>
                )}
                <div className="flex gap-4 pt-4">
                  <button onClick={() => { setIsModalOpen(false); setScheduleError('') }} className="flex-1 py-2 font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
                  <button
                    onClick={validateAndSchedule}
                    disabled={scheduleMutation.isLoading}
                    className="flex-1 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-500 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {scheduleMutation.isLoading ? 'Scheduling…' : 'Schedule'}
                  </button>
                </div>
             </div>
           </div>
        )}
      </div>
    </Layout>
  )
}
