import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { 
  LayoutDashboard, Users, Briefcase, BarChart3, FileText, 
  UserCircle, LogOut, MessageSquare, Calendar, ClipboardList,
  CreditCard, PlaneTakeoff, ShieldAlert, Search, Share2, Sparkles
} from 'lucide-react'
import Chatbot from './ChatbotWidget'
import NotificationBell from './NotificationBell'
import { Toaster } from 'react-hot-toast'

const ROLE_LINKS = {
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: 'User Management', to: '/admin/users', icon: <Users size={20} /> },
    { label: 'Job Management', to: '/admin/jobs', icon: <Briefcase size={20} /> },
    { label: 'Analytics', to: '/admin/analytics', icon: <BarChart3 size={20} /> },
    { label: 'Audit Logs', to: '/audit', icon: <ShieldAlert size={20} /> },
  ],
  hr: [
    { label: 'HR Dashboard', to: '/hr/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: 'Candidates', to: '/hr/candidates', icon: <Users size={20} /> },
    { label: 'Hiring Reports', to: '/hr/reports', icon: <FileText size={20} /> },
    { label: 'Job Postings', to: '/admin/jobs', icon: <Briefcase size={20} /> },
  ],
  candidate: [
    { label: 'My Dashboard', to: '/candidate/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: 'My Profile', to: '/candidate/profile', icon: <UserCircle size={20} /> },
    { label: 'Resume & AI', to: '/candidate/resume', icon: <Sparkles size={20} /> },
    { label: 'Browse Jobs', to: '/candidate/jobs', icon: <Search size={20} /> },
    { label: 'My Applications', to: '/candidate/applications', icon: <ClipboardList size={20} /> },
    { label: 'Interviews', to: '/candidate/interviews', icon: <Calendar size={20} /> },
  ],
  employee: [
    { label: 'Employee Hub', to: '/employee/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: 'My Payslips', to: '/employee/payslip', icon: <CreditCard size={20} /> },
    { label: 'Leave Requests', to: '/employee/leave', icon: <PlaneTakeoff size={20} /> },
    { label: 'Org Blueprint', to: '/employee/org', icon: <Share2 size={20} /> },
  ]
}

export default function Layout({ children }) {
  const { user, logout, isAdmin, isHR, isCandidate, isEmployee } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [isSidebarOpen, setSidebarOpen] = useState(true)

  const links = ROLE_LINKS[user?.role] || []

  // Generate breadcrumbs
  const pathnames = location.pathname.split('/').filter((x) => x)

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Toaster position="top-right" />
      
      {/* Sidebar */}
      <aside className={`
        ${isSidebarOpen ? 'w-64' : 'w-20'} 
        bg-slate-900 text-white transition-all duration-500 ease-in-out flex flex-col relative z-30
      `}>
        {/* Sidebar Glow */}
        <div className="absolute top-0 left-0 w-full h-[300px] bg-blue-600/5 blur-[100px] pointer-events-none"></div>

        <div className="p-6 flex items-center gap-3 border-b border-white/5 relative z-10">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20 ring-4 ring-blue-500/10">
            <Briefcase size={22} className="text-white" />
          </div>
          {isSidebarOpen && (
            <div className="flex flex-col">
              <span className="font-black text-lg tracking-tight leading-none">AI VIRTUAL</span>
              <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest mt-0.5">Systems Hub</span>
            </div>
          )}
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-1.5 relative z-10 pt-8">
          {links.map((link) => {
            const isActive = location.pathname === link.to
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`
                  flex items-center gap-3 p-3.5 rounded-2xl transition-all duration-200 group
                  ${isActive 
                    ? 'bg-blue-600 shadow-xl shadow-blue-600/20 text-white' 
                    : 'text-slate-500 hover:bg-white/5 hover:text-white'
                  }
                `}
              >
                <div className={`${isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'} transition-colors`}>
                  {link.icon}
                </div>
                {isSidebarOpen && <span className="font-bold text-sm tracking-tight">{link.label}</span>}
                {!isSidebarOpen && isActive && <div className="absolute left-0 w-1 h-6 bg-blue-600 rounded-r-full"></div>}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-white/5 relative z-10">
          <button 
            onClick={() => {
              logout()
              navigate('/login')
            }}
            data-testid="logout-button"
            className="w-full flex items-center gap-3 p-4 rounded-2xl text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all font-bold text-sm"
          >
            <LogOut size={20} />
            {isSidebarOpen && <span>Secure Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header */}
        <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-slate-200 flex items-center justify-between px-8 shrink-0 relative z-20">
          <div className="flex items-center gap-8">
            <button 
              onClick={() => setSidebarOpen(!isSidebarOpen)}
              className="p-2.5 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors"
              aria-label={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            >
              <LayoutDashboard size={20} />
            </button>
            
            {/* Breadcrumbs */}
            <nav className="hidden md:flex items-center text-[13px] font-bold">
              <span className="text-slate-400 cursor-pointer hover:text-blue-600 transition-colors" onClick={() => navigate('/')}>Home</span>
              {pathnames.map((name, index) => {
                const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`
                return (
                  <span key={routeTo} className="flex items-center">
                    <span className="mx-2.5 text-slate-300">/</span>
                    <span className="capitalize text-slate-900 cursor-pointer hover:text-blue-600 transition-colors" onClick={() => navigate(routeTo)}>
                      {name.replace('-', ' ')}
                    </span>
                  </span>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center h-10 px-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 gap-2 w-64 group focus-within:border-blue-500 focus-within:bg-white transition-all">
               <Search size={16} />
               <input type="text" placeholder="Intelligence search..." className="bg-transparent border-none outline-none text-xs font-bold w-full text-slate-900 placeholder:text-slate-400" />
            </div>

            <NotificationBell />

            <div className="flex items-center gap-4 pl-6 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-black text-slate-900 leading-tight tracking-tight">{user?.full_name}</p>
                <div className="flex items-center justify-end gap-1.5 mt-0.5">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                  <p className="text-[10px] text-slate-500 leading-tight uppercase font-black tracking-widest">{user?.role}</p>
                </div>
              </div>
              <div 
                className="w-12 h-12 bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600 rounded-2xl flex items-center justify-center font-black text-lg border border-blue-100 shadow-sm transition-transform hover:scale-105 cursor-pointer"
                aria-label={`User profile: ${user?.full_name}`}
                role="button"
                tabIndex={0}
              >
                {user?.full_name?.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-8 relative custom-scrollbar bg-slate-50/50">
          {children}
        </div>
      </main>

      <Chatbot />
    </div>
  )
}
