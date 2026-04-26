import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import api from '../services/api'
import { FileText, Upload, CheckCircle, AlertCircle, Loader2, Info, ChevronRight, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ResumeUpload() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [parsedData, setParsedData] = useState(null)
  const [error, setError] = useState('')
  const [showTips, setShowTips] = useState(false)

  useEffect(() => {
    document.title = "Resume & AI Parsing | AI Virtual HR"
    
    const handleBeforeUnload = (e) => {
      if (loading) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [loading])

  const handleFileChange = (e) => {
    const selected = e.target.files[0]
    if (!selected) return

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]

    // File type check
    if (!allowedTypes.includes(selected.type)) {
      setError('Please select a valid PDF or Word (DOC/DOCX) file.')
      toast.error('Invalid file type — only PDF or DOCX accepted.')
      return
    }

    // File size check: max 5 MB (mirrors backend guard)
    const MAX_SIZE = 5 * 1024 * 1024
    if (selected.size > MAX_SIZE) {
      setError(`File is too large (${(selected.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed size is 5 MB.`)
      toast.error('File too large — maximum size is 5 MB.')
      return
    }

    if (selected.size === 0) {
      setError('The selected file appears to be empty. Please choose a different file.')
      toast.error('Empty file selected.')
      return
    }

    setFile(selected)
    setError('')
    toast.success(`${selected.name} selected`)
  }

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await api.post('/candidate/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setParsedData(res)
      toast.success('Resume analyzed successfully!')
    } catch (e) {
      const msg = typeof e === 'string' ? e : (e.response?.data?.detail || 'Upload failed')
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div className="max-w-6xl space-y-8">
        <header>
          <h1 className="text-2xl font-bold text-slate-900 font-outfit">Resume Intelligence</h1>
          <p className="text-slate-500 font-medium">Upload your resume to automatically populate your profile with AI-extracted skills.</p>
        </header>

        {!parsedData && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { step: 1, title: 'Format', desc: 'PDF or Word', icon: <FileText size={16} /> },
              { step: 2, title: 'Size', desc: 'Max 5MB', icon: <Info size={16} /> },
              { step: 3, title: 'Upload', desc: 'Drag & Drop', icon: <Upload size={16} /> },
              { step: 4, title: 'AI Parse', desc: 'Auto-extract', icon: <Sparkles size={16} /> },
            ].map((s, i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center flex-shrink-0">
                  {s.icon}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{s.title}</h4>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="space-y-6">
            <div 
              className={`relative h-80 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all cursor-pointer p-8 text-center group ${
                file ? 'border-blue-500 bg-blue-50/30' : 'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-white'
              }`}
              onClick={() => document.getElementById('file-input').click()}
            >
              <input id="file-input" type="file" hidden onChange={handleFileChange} accept=".pdf,.doc,.docx" />
              
              <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mb-6 transition-all ${
                file ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20' : 'bg-white text-slate-400 shadow-sm group-hover:scale-110'
              }`}>
                {file ? <CheckCircle size={40} /> : <Upload size={40} />}
              </div>

              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {file ? file.name : 'Select Resume'}
              </h3>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                {file ? 'Click to change file or proceed to upload.' : 'Drag and drop your file here, or click to browse local files.'}
              </p>

              {file && (
                <div className="mt-6 px-4 py-1.5 bg-blue-100 text-blue-700 text-[10px] font-black uppercase tracking-widest rounded-full">
                  Ready for AI Analysis
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm font-medium animate-in fade-in">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <button 
              onClick={handleUpload}
              disabled={!file || loading}
              data-testid="resume-upload-button"
              className={`w-full py-4 rounded-2xl font-bold transition-all shadow-xl flex flex-col items-center justify-center gap-1 ${
                loading 
                  ? 'bg-slate-700 text-slate-300 cursor-not-allowed shadow-none' 
                  : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/20'
              } disabled:opacity-60 disabled:cursor-not-allowed`}
            >
              <div className="flex items-center gap-3">
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    <span>Analyzing Resume...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    <span>Upload & Start AI Analysis</span>
                  </>
                )}
              </div>
              {loading && (
                <span className="text-[10px] font-medium opacity-80 animate-pulse uppercase tracking-wider mt-1">
                  Processing... Please stay on this page
                </span>
              )}
            </button>

            <div className="bg-white rounded-2xl border border-slate-100 p-6">
               <button 
                 onClick={() => setShowTips(!showTips)}
                 className="w-full flex items-center justify-between text-slate-900"
               >
                 <span className="font-bold text-sm">Parsing Optimization Tips</span>
                 <ChevronRight className={`transition-transform ${showTips ? 'rotate-90' : ''}`} size={18} />
               </button>
               {showTips && (
                 <ul className="mt-4 space-y-3 text-xs text-slate-500 font-medium leading-relaxed list-disc pl-4">
                   <li>Use standard headers (Experience, Education, Skills).</li>
                   <li>Avoid complex multi-column layouts or tables.</li>
                   <li>Ensure the file text is selectable (not an image PDF).</li>
                   <li>Include clear dates for your work experience.</li>
                 </ul>
               )}
            </div>
          </div>

          {/* Results Section */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px] flex flex-col">
            <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
               <h3 className="font-bold text-slate-900">Extracted Intelligence</h3>
               <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                 Live Preview
               </div>
            </div>

            <div className="p-8 flex-grow">
              {parsedData ? (
                <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                   {parsedData.ai_available === false ? (
                     <div className="flex flex-col items-center justify-center text-center pt-12">
                        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                           <CheckCircle size={32} />
                        </div>
                        <h4 className="text-xl font-bold text-slate-900 mb-2">Upload Complete</h4>
                        <p className="text-sm text-slate-500 max-w-sm">Our system is currently in manual review mode. Your resume has been securely stored and will be reviewed by our HR team shortly.</p>
                     </div>
                   ) : (
                     <div className="space-y-8">
                        <section>
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Identified Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {(parsedData.skills || []).length > 0 ? parsedData.skills.map(skill => (
                              <span key={skill} className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold border border-indigo-100">
                                {skill}
                              </span>
                            )) : <span className="text-slate-400 italic text-sm">No skills identified yet.</span>}
                          </div>
                        </section>

                        {parsedData.summary && (
                          <section>
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Profile Summary</h4>
                            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-sm text-slate-600 leading-relaxed font-medium">
                               {parsedData.summary}
                            </div>
                          </section>
                        )}

                        {parsedData.experience && parsedData.experience.length > 0 && (
                          <section>
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Professional History</h4>
                            <div className="space-y-3">
                               {parsedData.experience.map((exp, i) => (
                                 <div key={i} className="flex gap-4 group">
                                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 group-hover:scale-150 transition-transform"></div>
                                    <p className="text-sm text-slate-600 font-medium">{exp}</p>
                                 </div>
                               ))}
                            </div>
                          </section>
                        )}
                     </div>
                   )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-20 opacity-40">
                   <div className="w-24 h-24 bg-slate-50 rounded-3xl flex items-center justify-center mb-6">
                      <FileText size={48} className="text-slate-300" />
                   </div>
                   <h4 className="text-lg font-bold text-slate-900 mb-2">No Data Analyzed</h4>
                   <p className="text-sm text-slate-500 max-w-xs">Upload your resume to see AI-extracted intelligence and profile insights here.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
