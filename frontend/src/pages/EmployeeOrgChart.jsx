import { useQuery } from '@tanstack/react-query'
import Layout from '../components/Layout'
import api from '../services/api'
import { Users, Briefcase, ChevronRight, Share2, ZoomIn, ZoomOut, Maximize } from 'lucide-react'

export default function EmployeeOrgChart() {
  const { data, isLoading } = useQuery({
    queryKey: ['org-chart'],
    queryFn: async () => api.get('/employee/org-chart')
  })

  // Fallback to demo data if API returns empty or pending
  const rootNode = data?.root || {
    name: 'Executive Leadership',
    role: 'Administration',
    children: []
  }

  const OrgNode = ({ node, isRoot = false }) => (
    <div className="flex flex-col items-center">
      <div className={`
        relative bg-white border-2 rounded-[2rem] p-6 text-center shadow-xl shadow-slate-200/50
        min-w-[220px] transition-all hover:scale-105 hover:shadow-2xl hover:border-blue-500
        ${isRoot ? 'border-blue-600 ring-8 ring-blue-50' : 'border-slate-100'}
      `}>
        <div className="w-16 h-16 bg-slate-100 text-slate-600 rounded-[1.25rem] flex items-center justify-center mx-auto mb-4 font-black text-xl shadow-inner">
          {node.name[0]}
        </div>
        <h4 className="text-sm font-black text-slate-900 tracking-tight">{node.name}</h4>
        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-1">{node.role}</p>
        
        <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-center gap-3">
           <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
              <Briefcase size={12} /> HQ
           </div>
           <div className="w-1 h-1 bg-slate-200 rounded-full"></div>
           <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
              <Users size={12} /> Team
           </div>
        </div>
      </div>
      
      {node.children && node.children.length > 0 && (
        <div className="flex relative mt-16 pt-16">
          {/* Vertical line from parent */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-16 bg-gradient-to-b from-blue-200 to-slate-200"></div>
          
          {/* Horizontal connector bar */}
          <div className="absolute top-16 left-[15%] right-[15%] h-0.5 bg-slate-200 rounded-full"></div>

          <div className="flex gap-12">
            {node.children.map((child, i) => (
              <div key={child.id || i} className="relative">
                {/* Vertical connector to child */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-16 bg-slate-200"></div>
                <OrgNode node={child} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <Layout>
      <div className="space-y-8 h-full flex flex-col">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <Share2 className="text-blue-600" size={28} />
              Organization Blueprint
            </h1>
            <p className="text-slate-500 font-medium font-sans">Interactive map of the current workforce distribution and reporting lines.</p>
          </div>
          
          <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
             <button className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all"><ZoomIn size={20}/></button>
             <button className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all"><ZoomOut size={20}/></button>
             <div className="w-px h-6 bg-slate-100 mx-1"></div>
             <button className="p-2.5 text-blue-600 hover:bg-blue-50 rounded-xl transition-all font-bold text-xs uppercase tracking-widest flex items-center gap-2">
                <Maximize size={16} /> Fullscreen
             </button>
          </div>
        </header>

        <div className="flex-1 min-h-[600px] bg-slate-50/50 rounded-[3rem] border border-slate-100 shadow-inner overflow-auto p-20 flex justify-center items-start custom-scrollbar">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-4 h-full">
               <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
               <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Mapping Nodes</p>
            </div>
          ) : (
            <div className="scale-90 origin-top transform-gpu transition-transform duration-700">
               <OrgNode node={rootNode} isRoot={true} />
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

