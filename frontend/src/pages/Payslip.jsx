import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  CreditCard, Download, Eye, FileText, 
  Search, Calendar, ArrowUpRight, ArrowDownRight,
  TrendingDown, TrendingUp, DollarSign, Clock,
  Info
} from 'lucide-react'
import { format } from 'date-fns'

export default function Payslip() {
  const { data: payslips, isLoading, error } = useQuery({
    queryKey: ['employee-payslips'],
    queryFn: async () => api.get('/employee/payslips'),
    retry: false
  })

  // Check if we have a 404 (no payslips available)
  const hasNoPayslips = error?.response?.status === 404 || !payslips || 
                        (Array.isArray(payslips) && payslips.length === 0)

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="text-blue-600" size={28} />
              Payroll & Payslips
            </h1>
            <p className="text-slate-500">Access and download your monthly compensation details.</p>
          </div>
        </header>

        {hasNoPayslips ? (
          /* Empty State */
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-12 text-center">
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Info size={32} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">No Payslips Available Yet</h2>
            <p className="text-slate-600 max-w-md mx-auto mb-6">
              Your payslips will appear here once HR uploads them. Contact your HR manager if you have questions about your compensation.
            </p>
            <div className="flex items-center justify-center gap-2 text-sm text-amber-700">
              <Clock size={16} />
              <span>Check back after your first payroll cycle</span>
            </div>
          </div>
        ) : (
          <>
            {/* Current Month Highlight */}
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Period</p>
                  <h2 className="text-3xl font-bold text-slate-900">{payslips?.month || format(new Date(), 'MMMM yyyy')}</h2>
                  <p className="text-sm font-medium text-emerald-600 flex items-center gap-1">
                    <TrendingUp size={14} /> Ready for download
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Net Salary</p>
                  <h2 className="text-3xl font-bold text-slate-900">
                    {payslips?.salary_details?.net_salary ? 
                      `$${payslips.salary_details.net_salary.toLocaleString()}` : 
                      '—'}
                  </h2>
                  <p className="text-sm font-medium text-slate-400 italic">After deductions</p>
                </div>
                <div className="flex items-center justify-end">
                  <button className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20">
                    Download Payslip
                  </button>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full -mr-32 -mt-32 -z-10"></div>
            </div>

            {/* History Table */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <History size={20} className="text-slate-400" />
                  Payment History
                </h3>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Billing Period</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Amount</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Deductions</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      [1, 2, 3].map(i => <tr key={i} className="animate-pulse h-16 bg-slate-50/50"></tr>)
                    ) : (
                      <tr className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-8 py-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                              <Calendar size={18} />
                            </div>
                            <p className="font-bold text-slate-900">{payslips?.month || format(new Date(), 'MMMM yyyy')}</p>
                          </div>
                        </td>
                        <td className="px-8 py-4">
                          <div className="flex items-center gap-1 font-bold text-slate-900">
                            <DollarSign size={14} className="text-slate-400" /> 
                            {payslips?.salary_details?.net_salary?.toLocaleString() || '—'}
                          </div>
                        </td>
                        <td className="px-8 py-4 text-sm text-slate-500 font-medium italic">
                          {payslips?.salary_details ? 
                            `-$${(payslips.salary_details.pf + payslips.salary_details.professional_tax).toLocaleString()} (PF + Tax)` : 
                            '—'}
                        </td>
                        <td className="px-8 py-4">
                          <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider">
                            Paid
                          </span>
                        </td>
                        <td className="px-8 py-4 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="Review Detail">
                              <Eye size={18} />
                            </button>
                            <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all" title="Download PDF">
                              <Download size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}

function History({ size, className }) {
  return <Clock size={size} className={className} />
}
