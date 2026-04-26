import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Calendar, Clock, AlertCircle, CheckCircle, 
  Plus, CalendarDays, History, Info, Send
} from 'lucide-react'
import { format, differenceInBusinessDays } from 'date-fns'
import toast from 'react-hot-toast'

export default function LeaveRequest() {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({
    leave_type: 'annual',
    start_date: '',
    end_date: '',
    reason: ''
  })

  // Queries
  const { data: history, isLoading } = useQuery({
    queryKey: ['leave-history'],
    queryFn: async () => api.get('/employee/leave')
  })

  const [formError, setFormError] = useState('')

  // Mutations
  const submitMutation = useMutation({
    mutationFn: async (data) => api.post('/employee/leave/request', data),
    onSuccess: () => {
      queryClient.invalidateQueries(['leave-history'])
      toast.success('Leave request submitted!')
      setFormData({ leave_type: 'annual', start_date: '', end_date: '', reason: '' })
      setFormError('')
    },
    onError: (err) => {
      const msg = err.response?.data?.detail || 'Submission failed. Please check your inputs.'
      setFormError(msg)
      toast.error(msg)
    }
  })

  // Client-side validation before hitting the API
  const validateAndSubmit = () => {
    setFormError('')
    if (!formData.leave_type) {
      setFormError('Please select a leave type.')
      return
    }
    if (!formData.start_date) {
      setFormError('Please select a start date.')
      return
    }
    if (!formData.end_date) {
      setFormError('Please select an end date.')
      return
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const start = new Date(formData.start_date)
    const end = new Date(formData.end_date)
    if (start < today) {
      setFormError('Start date cannot be in the past.')
      return
    }
    if (end < start) {
      setFormError('End date must be on or after the start date.')
      return
    }
    submitMutation.mutate(formData)
  }

  const daysRequested = (formData.start_date && formData.end_date) 
    ? differenceInBusinessDays(new Date(formData.end_date), new Date(formData.start_date)) + 1 
    : 0

  return (
    <Layout>
      <div className="space-y-8">
        <header>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="text-blue-600" size={28} />
            Leave Management
          </h1>
          <p className="text-slate-500">Track your attendance and request time off.</p>
        </header>

        {/* Balance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Annual Leave', total: 20, used: 4, color: 'bg-emerald-50 text-emerald-600' },
            { label: 'Sick Leave', total: 10, used: 2, color: 'bg-blue-50 text-blue-600' },
            { label: 'Emergency', total: 3, used: 0, color: 'bg-amber-50 text-amber-600' },
          ].map(type => (
            <div key={type.label} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{type.label}</p>
                <div className={`p-2 ${type.color} rounded-lg`}>
                  <Clock size={16} />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{type.total - type.used} / {type.total}</p>
              <p className="text-xs text-slate-500 font-medium mt-1">Days remaining this year</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Request Form */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Plus className="text-blue-600" size={20} />
              New Leave Request
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Leave Type</label>
                  <select 
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    value={formData.leave_type}
                    onChange={e => setFormData({...formData, leave_type: e.target.value})}
                  >
                    <option value="annual">Annual Leave</option>
                    <option value="sick">Sick Leave</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Total Days</label>
                  <div className="px-4 py-2 bg-blue-50 text-blue-600 font-bold rounded-xl border border-blue-100">
                    {daysRequested > 0 ? daysRequested : 0} Days
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Start Date</label>
                  <input 
                    type="date"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    value={formData.start_date}
                    onChange={e => setFormData({...formData, start_date: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">End Date</label>
                  <input 
                    type="date"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    value={formData.end_date}
                    onChange={e => setFormData({...formData, end_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Reason</label>
                <textarea 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl h-24"
                  placeholder="Tell us why you need this leave..."
                  value={formData.reason}
                  onChange={e => setFormData({...formData, reason: e.target.value})}
                />
              </div>

              {/* Inline validation error */}
              {formError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm font-medium text-red-600">
                  <AlertCircle size={16} />
                  {formError}
                </div>
              )}

              <button 
                onClick={validateAndSubmit}
                disabled={submitMutation.isLoading || daysRequested <= 0}
                className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Send size={18} />
                Submit Request
              </button>
            </div>
          </div>

          {/* History */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-8 border-b border-slate-100 flex items-center gap-2">
              <History className="text-slate-400" size={20} />
              <h3 className="text-lg font-bold text-slate-900">Request History</h3>
            </div>
            <div className="overflow-y-auto max-h-[500px]">
              <table className="w-full text-left">
                <tbody className="divide-y divide-slate-50">
                  {isLoading ? (
                    [1, 2, 3].map(i => <tr key={i} className="animate-pulse h-16 bg-slate-50/50"></tr>)
                  ) : history?.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-4">
                        <p className="font-bold text-slate-900 capitalize">{req.leave_type}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">{format(new Date(req.start_date), 'MMM dd')} - {format(new Date(req.end_date), 'MMM dd')}</p>
                      </td>
                      <td className="px-8 py-4">
                         <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                           req.status === 'pending' ? 'bg-amber-50 text-amber-600' :
                           req.status === 'approved' ? 'bg-emerald-50 text-emerald-600' :
                           'bg-red-50 text-red-600'
                         }`}>
                           {req.status}
                         </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!isLoading && history?.length === 0 && (
               <div className="p-12 text-center text-slate-400">
                  <Info size={40} className="mx-auto mb-4 opacity-20" />
                  <p className="font-medium">You haven't made any leave requests yet.</p>
               </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
