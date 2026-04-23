import { Link, useNavigate } from 'react-router-dom'
import { Home, ArrowLeft, Search, Briefcase } from 'lucide-react'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full text-center">
        {/* Icon */}
        <div className="w-24 h-24 bg-blue-100 text-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-8">
          <Search size={48} />
        </div>

        {/* Heading */}
        <h1 className="text-6xl font-black text-slate-900 mb-4">404</h1>
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Page Not Found</h2>
        
        {/* Message */}
        <p className="text-slate-500 text-lg mb-8 leading-relaxed">
          We could not find the page you are looking for. It may have been moved, 
          renamed, or might never have existed. Let us help you get back on track.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-white text-slate-700 rounded-xl font-bold hover:bg-slate-100 transition-all border border-slate-200"
          >
            <ArrowLeft size={20} />
            Go Back
          </button>
          
          <Link 
            to="/"
            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
          >
            <Home size={20} />
            Return to Home
          </Link>
        </div>

        {/* HR-specific help */}
        <div className="mt-12 p-6 bg-white rounded-2xl border border-slate-200">
          <div className="flex items-center justify-center gap-2 text-slate-400 mb-4">
            <Briefcase size={20} />
            <span className="text-sm font-medium uppercase tracking-wider">Looking for something else?</span>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <Link to="/candidate/jobs" className="text-sm text-blue-600 hover:underline font-medium">
              Browse Jobs
            </Link>
            <span className="text-slate-300">•</span>
            <Link to="/login" className="text-sm text-blue-600 hover:underline font-medium">
              Sign In
            </Link>
            <span className="text-slate-300">•</span>
            <Link to="/register" className="text-sm text-blue-600 hover:underline font-medium">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
