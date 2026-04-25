import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Icons } from '../components/Icons';
import { CardSkeleton } from '../components/Skeleton';
import ErrorAlert from '../components/ErrorAlert';

export default function InterviewPage() {
    const { candidateId } = useParams();
    const navigate = useNavigate();
    const [interviewId, setInterviewId] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [difficulty, setDifficulty] = useState("Medium");
    const [answers, setAnswers] = useState(() => {
        const saved = localStorage.getItem(`interview_answers_${candidateId}`);
        return saved ? JSON.parse(saved) : {};
    });

    useEffect(() => {
        localStorage.setItem(`interview_answers_${candidateId}`, JSON.stringify(answers));
    }, [answers, candidateId]);

    const [skipped, setSkipped] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [resultData, setResultData] = useState(null);
    const [error, setError] = useState(null);
    const [showConfirm, setShowConfirm] = useState(false);
    const [aiNotAvailable, setAiNotAvailable] = useState(false);
    const [aiMessage, setAiMessage] = useState("");

    // FIX 2: Flat useEffect with cleanup and useCallback
    const fetchQuestions = useCallback(async (isMounted) => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get(`/interview/questions/${candidateId}`);
            if (isMounted) {
                setInterviewId(res.interview_id || null);
                // Check if AI is available
                if (res.ai_available === false) {
                    setQuestions([]);
                    setAiNotAvailable(true);
                    setAiMessage(res.message || "Interview questions will be provided by your interviewer. Please check back closer to your interview date or contact HR for details.");
                } else {
                    setQuestions(Array.isArray(res.questions) ? res.questions : []);
                    setAiNotAvailable(false);
                }
                setDifficulty(res.difficulty || "Medium");
            }
        } catch (err) {
            if (isMounted) {
                setError(err.message || "We could not load your interview questions. Please refresh the page to try again.");
            }
        } finally {
            if (isMounted) {
                setLoading(false);
            }
        }
    }, [candidateId]);

    useEffect(() => {
        let isMounted = true;
        fetchQuestions(isMounted);
        
        // Refresh warning
        const handleBeforeUnload = (e) => {
            if (Object.keys(answers).length > 0 && !resultData) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            isMounted = false;
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [fetchQuestions, answers, resultData]);

    const handleAnswerChange = (qText, val) => {
        setAnswers(prev => ({ ...prev, [qText]: val }));
    };

    const handleSkip = () => {
        const q = questions[currentIndex] || {};
        const qText = q.question || q.question_text;
        setSkipped(prev => {
            const next = new Set(prev);
            if (next.has(qText)) next.delete(qText);
            else next.add(qText);
            return next;
        });
        if (currentIndex < (questions || []).length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };

    const handleNext = () => {
        if (currentIndex < (questions || []).length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };

    const handlePrevious = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        }
    };

    const submitInterview = async () => {
        const unanswered = (questions || []).filter(q => {
            const qText = q.question || q.question_text;
            return !answers[qText] || answers[qText].trim() === "";
        }).length;
        if (unanswered > 0 && !showConfirm) {
            setShowConfirm(true);
            return;
        }

        setSubmitting(true);
        setError(null);
        setShowConfirm(false);
        try {
            const res = await api.post('/interview/submit', {
                interview_id: interviewId,
                answers_dict: answers
            });
            localStorage.removeItem(`interview_answers_${candidateId}`);
            setResultData({
                score: res.ai_score,
                confidence: res.confidence,
                missing_skills: res.missing_skills || [],
                result: res.result,
                explanation: res.explanation
            });
        } catch (err) {
            console.error("Submission error:", err);
            setError(err || "We could not submit your interview. Your answers are saved locally. Please try submitting again, or contact support if the problem continues.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="max-w-4xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-slate-400 animate-pulse text-center">Loading your interview questions...</h2>
            <CardSkeleton /><CardSkeleton />
        </div>
    );

    // AI not available - show honest message
    if (aiNotAvailable || questions.length === 0) {
        return (
            <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom duration-500">
                <header className="flex justify-between items-center border-b border-slate-200 pb-6">
                    <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-indigo-900">
                            <Icons.Dashboard className="w-5 h-5" />
                            <span className="font-black tracking-widest uppercase text-[10px]">Interview Environment</span>
                        </div>
                        <h2 className="text-3xl font-black text-slate-900 tracking-tight">Virtual Technical Interview</h2>
                    </div>
                </header>

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center">
                    <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Icons.AlertTriangle className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-amber-900 mb-3">Interview Not Yet Available</h3>
                    <p className="text-amber-800 max-w-md mx-auto leading-relaxed">
                        {aiMessage || "Interview questions will be provided by your interviewer. Please check back closer to your interview date or contact HR for details."}
                    </p>
                    <button 
                        onClick={() => navigate('/candidate')} 
                        className="mt-6 bg-amber-600 text-white font-bold py-3 px-8 rounded-xl hover:bg-amber-700 transition-all"
                    >
                        Return to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (resultData) {
        return (
            <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in zoom-in duration-500">
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
                    <div className={`p-8 text-center border-b ${resultData.result === 'Selected' ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
                        <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-4 ${resultData.result === 'Selected' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                            {resultData.result === 'Selected' ? <Icons.Check className="w-10 h-10" /> : <Icons.X className="w-10 h-10" />}
                        </div>
                        <h2 className="text-3xl font-black text-slate-900 leading-tight">Assessment Complete</h2>
                        <p className={`text-sm font-bold uppercase tracking-widest mt-1 ${resultData.result === 'Selected' ? 'text-emerald-700' : 'text-red-700'}`}>
                            AI Decision: {resultData.result}
                        </p>
                    </div>

                    <div className="p-8 grid grid-cols-2 gap-8 border-b border-slate-100 bg-white">
                        <div className="space-y-1">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">AI Proficiency Score</p>
                            <p className="text-4xl font-black text-indigo-900">{resultData.score}%</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Evaluation Confidence</p>
                            <p className="text-4xl font-black text-slate-800">{resultData.confidence}</p>
                        </div>
                    </div>

                    <div className="p-8 space-y-6 bg-white">
                        <div>
                            <h4 className="flex items-center space-x-2 text-slate-800 font-bold mb-3 uppercase tracking-tighter text-sm">
                                <Icons.MessageSquare className="w-4 h-4 text-indigo-600" />
                                <span>AI Qualitative Feedback</span>
                            </h4>
                            <p className="text-slate-600 leading-relaxed text-sm bg-slate-50 p-5 rounded-xl border border-slate-100">
                                {resultData.explanation}
                            </p>
                        </div>
                    </div>

                    <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-center">
                        <button onClick={() => navigate('/candidate')} className="bg-indigo-900 text-white font-bold py-3 px-10 rounded-xl hover:bg-slate-800 transition-all shadow-lg">
                            Return to Dashboard
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const currentQuestion = questions[currentIndex];

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom duration-500">
            <header className="flex justify-between items-center border-b border-slate-200 pb-6">
                <div className="space-y-1">
                    <div className="flex items-center space-x-2 text-indigo-900">
                        <Icons.Dashboard className="w-5 h-5" />
                        <span className="font-black tracking-widest uppercase text-[10px]">AI Evaluation Environment</span>
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Virtual Technical Interview</h2>
                </div>
                <div className="flex items-center space-x-3">
                    <span className="px-3 py-1 bg-indigo-900 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest">
                        {difficulty}
                    </span>
                    <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
                    <div className="flex flex-col items-end">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Progress</span>
                        <span className="text-sm font-black text-indigo-900">{currentIndex + 1} / {questions.length}</span>
                    </div>
                </div>
            </header>

            {/* Navigation Bar */}
            <div className="flex justify-between items-center bg-white p-2 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto gap-2 no-scrollbar">
                {questions.map((q, idx) => {
                    const qText = q.question || q.question_text;
                    const isAnswered = answers[qText] && answers[qText].trim() !== "";
                    const isSkipped = skipped.has(qText);
                    const isCurrent = currentIndex === idx;

                    return (
                        <button
                            key={idx}
                            onClick={() => setCurrentIndex(idx)}
                            className={`min-w-[40px] h-10 rounded-xl font-black text-xs transition-all border-2 ${
                                isCurrent ? 'bg-indigo-900 text-white border-indigo-900' :
                                isAnswered ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                isSkipped ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                'bg-slate-50 text-slate-400 border-slate-50'
                            }`}
                            aria-label={`Question ${idx + 1}${isAnswered ? ' - Answered' : isSkipped ? ' - Skipped' : ''}`}
                            aria-current={isCurrent ? 'true' : undefined}
                        >
                            {idx + 1}
                        </button>
                    );
                })}
            </div>

            {error && <ErrorAlert title="System Alert" message={error} onRetry={submitInterview} />}

            <div className="space-y-6">
                <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden transform transition-all">
                    <div className="p-8 bg-slate-50 border-b border-slate-100 flex items-start space-x-6">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-900 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-indigo-200 shrink-0">
                            {currentIndex + 1}
                        </div>
                        <div className="space-y-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Technical Inquiry</span>
                            <h4 className="text-xl font-bold text-slate-900 leading-snug">{currentQuestion?.question || currentQuestion?.question_text}</h4>
                        </div>
                    </div>
                    <div className="p-8">
                        <textarea
                            rows="8"
                            className="w-full bg-slate-50 rounded-2xl border-2 border-transparent focus:border-indigo-500/20 focus:bg-white text-slate-700 leading-relaxed p-6 transition-all placeholder:text-slate-300 outline-none"
                            placeholder="Share your answer here. Be specific about your approach, the technologies you would use, and why you chose them..."
                            value={answers[currentQuestion?.question || currentQuestion?.question_text] || ""}
                            onChange={(e) => handleAnswerChange(currentQuestion.question || currentQuestion.question_text, e.target.value)}
                        ></textarea>
                        
                        {skipped.has(currentQuestion?.question) && (
                            <div className="mt-4 flex items-center space-x-2 text-amber-600 font-bold border-l-4 border-amber-500 pl-4 py-1 bg-amber-50 rounded-r-lg">
                                <Icons.Settings className="w-4 h-4 animate-spin-slow" />
                                <span className="text-[10px] uppercase tracking-widest">Question is currently marked as SKIPPED</span>
                            </div>
                        )}
                    </div>
                    
                    <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex justify-between items-center">
                        <button
                            onClick={handlePrevious}
                            disabled={currentIndex === 0}
                            className={`flex items-center space-x-2 font-black text-xs uppercase tracking-widest ${currentIndex === 0 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-600 hover:text-indigo-900'}`}
                        >
                            <Icons.LogOut className="w-4 h-4 rotate-180" />
                            <span>Previous</span>
                        </button>

                        <div className="flex items-center space-x-4">
                            <button
                                onClick={handleSkip}
                                className={`px-6 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
                                    skipped.has(currentQuestion?.question) 
                                    ? 'bg-amber-100 text-amber-700' 
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                {skipped.has(currentQuestion?.question) ? 'Unskip Question' : 'Skip for Now'}
                            </button>

                            {currentIndex === questions.length - 1 ? (
                                <button
                                    onClick={submitInterview}
                                    disabled={submitting}
                                    className="bg-emerald-600 text-white px-8 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                                >
                                    {submitting ? 'Authenticating...' : 'Submit Evaluation'}
                                </button>
                            ) : (
                                <button
                                    onClick={handleNext}
                                    className="bg-indigo-900 text-white px-8 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-indigo-100 flex items-center space-x-2"
                                >
                                    <span>Next</span>
                                    <Icons.LogOut className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Progress Visualizer */}
                <div className="flex flex-col space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase text-slate-400">
                        <span>Neural Confidence</span>
                        <span>{Math.round((Object.keys(answers).length / questions.length) * 100)}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-indigo-900 transition-all duration-700" 
                            style={{ width: `${(Object.keys(answers).length / questions.length) * 100}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {/* Confirmation Dialog */}
            {showConfirm && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-slate-100 animate-in zoom-in duration-300">
                        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
                            <Icons.AlertTriangle className="w-8 h-8" />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2">You have unfinished questions</h3>
                        <p className="text-slate-500 text-sm leading-relaxed mb-8">
                            You still have <span className="text-amber-600 font-bold">{(questions || []).filter(q => {
                                const qText = q.question || q.question_text;
                                return !answers[qText] || answers[qText].trim() === "";
                            }).length} unanswered questions</span>. You can go back to complete them, or submit now if you have answered everything you can.
                        </p>
                        <div className="flex flex-col space-y-3">
                            <button
                                onClick={submitInterview}
                                className="w-full bg-indigo-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all"
                            >
                                Submit Now
                            </button>
                            <button
                                onClick={() => setShowConfirm(false)}
                                className="w-full bg-slate-100 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-200 transition-all"
                            >
                                Go Back and Finish
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
