import api from '../services/api'
import Layout from '../components/Layout'
import { 
  CreditCard, Download, Eye, FileText, 
  Search, Calendar, ArrowUpRight, ArrowDownRight,
  TrendingDown, TrendingUp, DollarSign
} from 'lucide-react'
import { format } from 'date-fns'

export default function Payslip() {
  const { data: payslips, isLoading } = useQuery({
    queryKey: ['employee-payslips'],
    queryFn: async () => api.get('/employee/payslips')
  })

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
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20">
            <Download size={18} />
            Download Latest
          </button>
        </header>

        {/* Current Month Highlight */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Next Payday</p>
              <h2 className="text-3xl font-bold text-slate-900">{format(new Date(), 'MMMM 25th')}</h2>
              <p className="text-sm font-medium text-emerald-600 flex items-center gap-1">
                <TrendingUp size={14} /> Scheduled for processing
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Net Payable</p>
              <h2 className="text-3xl font-bold text-slate-900">$4,284.00</h2>
              <p className="text-sm font-medium text-slate-400 italic">Expected after tax</p>
            </div>
            <div className="flex items-center justify-end">
              <button className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20">
                View Earnings Breakdown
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
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search history..." 
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm"
              />
            </div>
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
                 ) : (payslips || Array(3).fill({})).map((slip, i) => (
                   <tr key={slip.id || i} className="hover:bg-slate-50/50 transition-colors group">
                     <td className="px-8 py-4">
                        <div className="flex items-center gap-3">
                           <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                              <Calendar size={18} />
                           </div>
                           <p className="font-bold text-slate-900">
                             {slip.month ? format(new Date(slip.created_at), 'MMMM yyyy') : format(new Date(2024, 2 - i, 1), 'MMMM yyyy')}
                           </p>
                        </div>
                     </td>
                     <td className="px-8 py-4">
                        <div className="flex items-center gap-1 font-bold text-slate-900">
                           <DollarSign size={14} className="text-slate-400" /> {slip.amount || '4,284.00'}
                        </div>
                     </td>
                     <td className="px-8 py-4 text-sm text-slate-500 font-medium italic">
                        -$840.00 (Tax + PF)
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
                 ))}
               </tbody>
             </table>
          </div>
        </div>
      </div>
    </Layout>
  )
}

function History({ size, className }) {
  return <Clock size={size} className={className} />
}
