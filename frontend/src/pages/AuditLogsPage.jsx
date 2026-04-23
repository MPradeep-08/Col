import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  ShieldAlert, Search, Filter, 
  Clock, User, Tag, ArrowRight 
} from 'lucide-react'
import { format } from 'date-fns'

export default function AuditLogsPage() {
  const [searchTerm, setSearchTerm] = useState('')

  const { data: logs, isLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => api.get('/admin/audit-logs')
  })

  const filteredLogs = logs?.filter(log => 
    log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.target_type?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getActionColor = (action) => {
    const a = action?.toLowerCase() || ''
    if (a.includes('create') || a.includes('upload')) return 'bg-emerald-50 text-emerald-600'
    if (a.includes('delete') || a.includes('reject')) return 'bg-red-50 text-red-600'
    if (a.includes('update') || a.includes('edit')) return 'bg-amber-50 text-amber-600'
    return 'bg-blue-50 text-blue-600 '
  }

  return (
    <Layout>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <ShieldAlert className="text-blue-600" size={28} />
            System Audit Logs
          </h1>
          <p className="text-slate-500">Track and monitor all critical system events and user actions.</p>
        </header>

        {/* Search */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search logs by action or target..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Logs Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Timestamp</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Action</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Target</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  [1, 2, 3, 4, 5].map(i => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan="4" className="px-6 py-6"><div className="h-4 bg-slate-100 rounded w-full"></div></td>
                    </tr>
                  ))
                ) : filteredLogs?.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Clock size={14} className="text-slate-400" />
                        {format(new Date(log.created_at), 'MMM dd, HH:mm:ss')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 capitalize">
                        <Tag size={14} className="text-slate-400" />
                        {log.target_type} <ArrowRight size={12} className="text-slate-300" /> #{log.target_id}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-slate-500 italic">
                        <User size={14} className="text-slate-400" />
                        User ID: {log.user_id || 'System'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!isLoading && filteredLogs?.length === 0 && (
            <div className="p-12 text-center">
              <ShieldAlert size={48} className="mx-auto text-slate-200 mb-4" />
              <p className="text-slate-500 font-medium">No audit logs found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
