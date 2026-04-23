import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { 
  User, Briefcase, Calendar, CreditCard, 
  Clock, MapPin, ChevronRight, Award, Zap
} from 'lucide-react'
import { format } from 'date-fns'

const StatCard = ({ label, value, subtext, icon, color }) => (
  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
    <div className={`p-3 ${color} rounded-2xl w-fit mb-4`}>
      {icon}
    </div>
    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
    <p className="text-2xl font-bold text-slate-900">{value}</p>
    <p className="text-xs text-slate-500 mt-1 font-medium">{subtext}</p>
  </div>
)

export default function EmployeeDashboard() {
  const { user } = useAuth()
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['employee-dashboard'],
    queryFn: async () => api.get('/employee/dashboard')
  })
  
  const empProfile = dashboardData?.employee || {}

  const stats = dashboardData?.stats || { leave_balance: null, pending_requests: 0, notifications: 0 }

  const greeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return "Good Morning"
    if (hour < 18) return "Good Afternoon"
    return "Good Evening"
  }

  return (
    <Layout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 font-outfit">{greeting()}, {user?.full_name}! 👋</h1>
            <p className="text-slate-500 font-medium">It's {format(new Date(), 'EEEE, MMMM do')}. Have a productive day!</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center gap-2">
                <Zap size={18} fill="currentColor" />
                <span className="text-sm font-bold">On Duty</span>
             </div>
          </div>
        </header>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StatCard 
            label="Leave Balance" 
            value={stats.leave_balance === null ? "Not Set" : `${stats.leave_balance} Days`} 
            subtext={stats.leave_balance === null ? "Contact HR to set up your leave allowance" : "Annual leave remaining"} 
            icon={<Calendar size={20} />} 
            color={stats.leave_balance === null ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"} 
          />
          <StatCard 
            label="Pending Requests" 
            value={stats.pending_requests} 
            subtext={stats.pending_requests === 1 ? "Leave request awaiting approval" : "Leave requests awaiting approval"} 
            icon={<CreditCard size={20} />} 
            color="bg-emerald-50 text-emerald-600" 
          />
          <StatCard 
            label="Notifications" 
            value={stats.notifications} 
            subtext={stats.notifications === 1 ? "Unread notification" : "Unread notifications"} 
            icon={<Award size={20} />} 
            color="bg-purple-50 text-purple-600" 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Overview */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-8 bg-slate-900 text-white relative">
              <div className="relative z-10 flex items-center gap-6">
                <div className="w-24 h-24 bg-white/10 backdrop-blur-md rounded-full border-4 border-white/20 flex items-center justify-center text-3xl font-bold">
                  {user?.full_name?.charAt(0)}
                </div>
                <div>
                  <h2 className="text-2xl font-bold font-outfit">{user?.full_name}</h2>
                  <p className="text-blue-400 font-bold uppercase tracking-widest text-[10px] mt-1">{empProfile.position}</p>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 rounded-full -mr-32 -mt-32 blur-3xl"></div>
            </div>
            
            <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Department</p>
                  <p className="font-bold text-slate-900 flex items-center gap-2"><Briefcase size={16} className="text-slate-400" /> {empProfile.department}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Location</p>
                  <p className="font-bold text-slate-900 flex items-center gap-2"><MapPin size={16} className="text-slate-400" /> {empProfile.location || 'Remote - HQ'}</p>
                </div>
              </div>
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Employee ID</p>
                  <p className="font-bold text-slate-900 flex items-center gap-2"><User size={16} className="text-slate-400" /> #{empProfile.id}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Join Date</p>
                  <p className="font-bold text-slate-900 flex items-center gap-2"><Clock size={16} className="text-slate-400" /> {empProfile.hire_date ? format(new Date(empProfile.hire_date), 'MMM dd, yyyy') : 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900">Quick Actions</h3>
            {[
              { label: 'Request Leave', icon: <Calendar size={18} />, color: 'bg-blue-50 text-blue-600', path: '/employee/leave' },
              { label: 'View Latest Payslip', icon: <CreditCard size={18} />, color: 'bg-emerald-50 text-emerald-600', path: '/employee/payslip' },
              { label: 'Platform Settings', icon: <Zap size={18} />, color: 'bg-slate-50 text-slate-600', path: '/settings' },
            ].map(action => (
              <button 
                key={action.label}
                className="w-full p-4 bg-white border border-slate-200 rounded-2xl flex items-center justify-between group hover:border-blue-500 transition-all font-bold text-slate-700 text-sm"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 ${action.color} rounded-xl group-hover:scale-110 transition-transform`}>{action.icon}</div>
                  {action.label}
                </div>
                <ChevronRight size={18} className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}
