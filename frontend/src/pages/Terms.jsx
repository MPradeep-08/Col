import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Terms() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 md:p-12">
                <h1 className="text-3xl font-black text-slate-900 mb-6">Terms and Conditions</h1>
                
                <div className="space-y-4 text-slate-600 leading-relaxed max-h-96 overflow-y-auto pr-4 custom-scrollbar">
                    <p>Welcome to the AI Virtual HR Management System.</p>
                    
                    <h2 className="text-xl font-bold text-slate-800 mt-6 mb-2">1. Acceptance of Terms</h2>
                    <p>By registering for an account, you agree to these terms. The system processes your data to facilitate recruitment.</p>
                    
                    <h2 className="text-xl font-bold text-slate-800 mt-6 mb-2">2. Data Privacy</h2>
                    <p>Your resume, profile details, and interview recordings/transcripts are stored securely. By using this platform, you consent to AI processing your resume and interview answers for automated scoring and evaluation.</p>
                    
                    <h2 className="text-xl font-bold text-slate-800 mt-6 mb-2">3. Account Integrity</h2>
                    <p>You agree to provide accurate, current, and complete information during the registration and interview process.</p>
                    
                    <h2 className="text-xl font-bold text-slate-800 mt-6 mb-2">4. AI Limitations</h2>
                    <p>You acknowledge that AI evaluations are a tool used to assist HR professionals. Final hiring decisions are made by human administrators.</p>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end">
                    <button 
                        onClick={() => navigate(-1)}
                        className="px-6 py-3 bg-indigo-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-md"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        </div>
    );
}
