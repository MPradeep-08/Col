import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Icons } from '../components/Icons';
import { CardSkeleton } from '../components/Skeleton';
import ErrorAlert from '../components/ErrorAlert';
import toast from 'react-hot-toast';

export default function InterviewPage() {
    const { interviewId } = useParams();
    const navigate = useNavigate();
    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [difficulty, setDifficulty] = useState("Medium");
    const [answers, setAnswers] = useState(() => {
        const saved = localStorage.getItem(`interview_answers_${interviewId}`);
        return saved ? JSON.parse(saved) : {};
    });

    const [isStarted, setIsStarted] = useState(false);
    const [tabSwitches, setTabSwitches] = useState(0);
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);
    const containerRef = useRef(null);

    useEffect(() => {
        localStorage.setItem(`interview_answers_${interviewId}`, JSON.stringify(answers));
    }, [answers, interviewId]);

    const [skipped, setSkipped] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [resultData, setResultData] = useState(null);
    const [error, setError] = useState(null);
    const [showConfirm, setShowConfirm] = useState(false);
    const [aiNotAvailable, setAiNotAvailable] = useState(false);
    const [aiMessage, setAiMessage] = useState("");

    const fetchQuestions = useCallback(async (isMounted) => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get(`/interview/v2/${interviewId}/questions`);
            if (isMounted) {
                // interview_id confirmed from API response
                
                if (res.status === 'completed') {
                    setResultData({
                        score: res.score,
                        confidence: "Assessment Complete",
                        missing_skills: [],
                        result: res.score >= 50 ? 'Selected' : 'Rejected',
                        explanation: res.ai_feedback
                    });
                    setLoading(false);
                    return;
                }

                if (res.ai_available === false) {
                    setQuestions([]);
                    setAiNotAvailable(true);
                    setAiMessage(res.message || "Interview questions will be provided by your interviewer.");
                } else {
                    setQuestions(Array.isArray(res.questions) ? res.questions : []);
                    setAiNotAvailable(false);
                }
                setDifficulty(res.difficulty || "Medium");
            }
        } catch (err) {
            if (isMounted) {
                setError(err.message || "We could not load your interview questions.");
            }
        } finally {
            if (isMounted) {
                setLoading(false);
            }
        }
    }, [interviewId]);

    useEffect(() => {
        let isMounted = true;
        fetchQuestions(isMounted);
        return () => { isMounted = false; };
    }, [fetchQuestions]);
        
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (Object.keys(answers).length > 0 && !resultData) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [answers, resultData]);

    useEffect(() => {
        // Tab Detection
        const handleVisibilityChange = () => {
            if (document.hidden && isStarted) {
                setTabSwitches(prev => {
                    const next = prev + 1;
                    toast.error(`Warning: Tab switch detected! (Attempt ${next})`, {
                        duration: 5000,
                        position: 'top-center',
                        style: { background: '#ef4444', color: '#fff', fontWeight: 'bold' }
                    });
                    return next;
                });
            }
        };

        const handleBlur = () => {
            if (isStarted) {
                toast.error("Warning: You left the interview window!", { position: 'top-center' });
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
        };
    }, [isStarted]);

    // Speech Recognition Setup
    const initialTextRef = useRef("");

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition && !recognitionRef.current) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
            recognitionRef.current.lang = 'en-US';
        }

        if (recognitionRef.current) {
            recognitionRef.current.onresult = (event) => {
                let finalTranscript = '';
                let interimTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
                
                const currentQ = questions[currentIndex];
                const qText = currentQ?.question || currentQ?.question_text;
                if (qText) {
                    const transcript = finalTranscript + interimTranscript;
                    if (!transcript) return; // Ignore empty transcripts to avoid overwriting
                    
                    setAnswers(prev => {
                        const currentText = initialTextRef.current;
                        const newText = currentText ? currentText + " " + transcript : transcript;
                        return { ...prev, [qText]: newText.trim() };
                    });
                }
            };

            recognitionRef.current.onerror = (event) => {
                console.error("Speech recognition error", event.error);
                setIsListening(false);
                try { recognitionRef.current.stop(); } catch(e) {}
            };

            recognitionRef.current.onend = () => {
                setIsListening(false);
            };
        }
    }, [questions, currentIndex]);

    const toggleListening = () => {
        if (!recognitionRef.current) {
            toast.error("Speech recognition is not supported in this browser.");
            return;
        }

        if (isListening) {
            recognitionRef.current.stop();
        } else {
            const currentQ = questions[currentIndex];
            const qText = currentQ?.question || currentQ?.question_text;
            initialTextRef.current = answers[qText] || "";
            try {
                recognitionRef.current.start();
                setIsListening(true);
                toast.success("Voice recording started...");
            } catch(e) {
                console.error(e);
            }
        }
    };

    const handleStartInterview = async () => {
        try {
            if (containerRef.current.requestFullscreen) {
                await containerRef.current.requestFullscreen();
            } else if (containerRef.current.webkitRequestFullscreen) {
                await containerRef.current.webkitRequestFullscreen();
            }
            setIsStarted(true);
        } catch (err) {
            console.error("Fullscreen error:", err);
            setIsStarted(true); // Still start even if fullscreen fails
        }
    };

    const handleAnswerChange = (qText, val) => {
        if (isListening) {
            try { recognitionRef.current.stop(); } catch(e) {}
            setIsListening(false);
        }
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

    const submitInterview = async (force = false) => {
        const unanswered = (questions || []).filter(q => {
            const qText = q.question || q.question_text;
            return !answers[qText] || answers[qText].trim() === "";
        }).length;
        if (unanswered > 0 && !showConfirm && !force) {
            setShowConfirm(true);
            return;
        }

        setSubmitting(true);
        setError(null);
        setShowConfirm(false);
        try {
            // Exit fullscreen on submit
            if (document.fullscreenElement) {
                document.exitFullscreen();
            }

            const res = await api.post('/interview/submit', {
                interview_id: parseInt(interviewId, 10),
                answers_dict: answers,
                metadata: {
                    tab_switches: tabSwitches,
                    fullscreen_enabled: true
                }
            });
            localStorage.removeItem(`interview_answers_${interviewId}`);
            setResultData({
                score: res.ai_score,
                confidence: res.confidence,
                missing_skills: res.missing_skills || [],
                result: res.result,
                explanation: res.explanation
            });
        } catch (err) {
            console.error("Submission error:", err);
            setError(err || "We could not submit your interview.");
        } finally {
            setSubmitting(false);
        }
    };

    // Auto-terminate on 3 tab switches
    useEffect(() => {
        if (tabSwitches >= 3 && !submitting && !resultData) {
            toast.error("Interview terminated due to multiple tab switches.");
            submitInterview(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tabSwitches]);

    if (loading) return (
        <div className="max-w-4xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-slate-400 animate-pulse text-center">Loading your interview questions...</h2>
            <CardSkeleton /><CardSkeleton />
        </div>
    );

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
                    <p className="text-amber-800 max-w-md mx-auto leading-relaxed">{aiMessage}</p>
                    <button onClick={() => navigate('/candidate')} className="mt-6 bg-amber-600 text-white font-bold py-3 px-8 rounded-xl">Return to Dashboard</button>
                </div>
            </div>
        );
    }

    if (!isStarted) {
        return (
            <div ref={containerRef} className="max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl p-10 space-y-8 text-center border border-slate-100 animate-in fade-in zoom-in duration-500">
                <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-2">
                    <Icons.Lock className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-3xl font-black text-slate-900">Ready to Start?</h2>
                    <p className="text-slate-500 text-sm">Please ensure you are in a quiet environment. This interview will be conducted in <span className="font-bold text-indigo-600">Full Screen Mode</span> and monitored for <span className="font-bold text-indigo-600">tab switching</span>.</p>
                </div>
                <div className="grid grid-cols-2 gap-4 text-left">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                        <Icons.Check className="w-4 h-4 text-emerald-500" />
                        <p className="text-[10px] font-black uppercase text-slate-400">Security</p>
                        <p className="text-xs font-bold text-slate-700">Tab Detection Enabled</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                        <Icons.Check className="w-4 h-4 text-emerald-500" />
                        <p className="text-[10px] font-black uppercase text-slate-400">Audio</p>
                        <p className="text-xs font-bold text-slate-700">Voice-to-Text Available</p>
                    </div>
                </div>
                <button 
                    onClick={handleStartInterview}
                    className="w-full bg-indigo-900 text-white font-black py-4 rounded-2xl hover:bg-slate-800 transition-all shadow-xl shadow-indigo-100 uppercase tracking-widest text-sm"
                >
                    Enter Interview Room
                </button>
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
                            <p className="text-slate-600 leading-relaxed text-sm bg-slate-50 p-5 rounded-xl border border-slate-100">{resultData.explanation}</p>
                        </div>
                    </div>
                    <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-center">
                        <button onClick={() => navigate('/candidate')} className="bg-indigo-900 text-white font-bold py-3 px-10 rounded-xl">Return to Dashboard</button>
                    </div>
                </div>
            </div>
        );
    }

    const currentQuestion = questions[currentIndex];

    return (
        <div ref={containerRef} className="w-full min-h-screen bg-slate-50 overflow-y-auto p-4 sm:p-8">
            <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom duration-500">
                <header className="flex justify-between items-center border-b border-slate-200 pb-6 bg-white p-6 rounded-3xl shadow-sm">
                <div className="space-y-1">
                    <div className="flex items-center space-x-2 text-indigo-900">
                        <Icons.Dashboard className="w-5 h-5" />
                        <span className="font-black tracking-widest uppercase text-[10px]">Neural Interview System</span>
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Technical Assessment</h2>
                </div>
                <div className="flex items-center space-x-6">
                    {tabSwitches > 0 && (
                        <div className="flex items-center space-x-2 bg-red-50 text-red-600 px-4 py-2 rounded-2xl border border-red-100">
                            <Icons.AlertTriangle className="w-4 h-4" />
                            <span className="text-xs font-black uppercase tracking-widest">Violations: {tabSwitches}</span>
                        </div>
                    )}
                    <div className="flex items-center space-x-3 text-right">
                        <div className="flex flex-col items-end">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Question</span>
                            <span className="text-sm font-black text-indigo-900">{currentIndex + 1} / {questions.length}</span>
                        </div>
                    </div>
                </div>
            </header>

            <div className="flex justify-between items-center bg-white p-3 rounded-3xl shadow-sm border border-slate-100 overflow-x-auto gap-2 no-scrollbar">
                {questions.map((q, idx) => {
                    const qText = q.question || q.question_text;
                    const isAnswered = answers[qText] && answers[qText].trim() !== "";
                    const isCurrent = currentIndex === idx;
                    return (
                        <button
                            key={idx}
                            onClick={() => setCurrentIndex(idx)}
                            className={`min-w-[44px] h-11 rounded-2xl font-black text-xs transition-all border-2 ${
                                isCurrent ? 'bg-indigo-900 text-white border-indigo-900' :
                                isAnswered ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                'bg-slate-50 text-slate-400 border-slate-50'
                            }`}
                        >
                            {idx + 1}
                        </button>
                    );
                })}
            </div>

            {error && <ErrorAlert title="System Alert" message={error} onRetry={submitInterview} />}

            <div className="space-y-6">
                <div className="bg-white rounded-[40px] shadow-2xl shadow-indigo-100/50 border border-slate-100 overflow-hidden transform transition-all">
                    <div className="p-10 bg-slate-50 border-b border-slate-100 flex items-start space-x-8">
                        <div className="w-14 h-14 rounded-3xl bg-indigo-900 text-white flex items-center justify-center font-black text-2xl shadow-xl shadow-indigo-200 shrink-0">
                            {currentIndex + 1}
                        </div>
                        <div className="space-y-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Technical Inquiry</span>
                            <h4 className="text-2xl font-bold text-slate-900 leading-snug">{currentQuestion?.question || currentQuestion?.question_text}</h4>
                        </div>
                    </div>
                    <div className="p-10 space-y-6 relative">
                        <textarea
                            rows="10"
                            className="w-full bg-slate-50 rounded-[32px] border-2 border-transparent focus:border-indigo-500/20 focus:bg-white text-slate-700 leading-relaxed p-10 transition-all placeholder:text-slate-300 outline-none text-lg"
                            placeholder="Share your detailed response here..."
                            value={answers[currentQuestion?.question || currentQuestion?.question_text] || ""}
                            onChange={(e) => handleAnswerChange(currentQuestion.question || currentQuestion.question_text, e.target.value)}
                        ></textarea>
                        
                        <div className="absolute bottom-16 right-16 flex items-center space-x-4">
                            <button
                                onClick={toggleListening}
                                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-xl ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-white text-indigo-600 border border-slate-100 hover:bg-slate-50'}`}
                                title={isListening ? "Stop Voice Recognition" : "Start Voice Recognition"}
                            >
                                {isListening ? <Icons.MessageSquare className="w-6 h-6" /> : <Icons.Mic className="w-6 h-6" />}
                            </button>
                        </div>
                    </div>
                    
                    <div className="p-10 bg-slate-50/50 border-t border-slate-100 flex justify-between items-center">
                        <button
                            onClick={handlePrevious}
                            disabled={currentIndex === 0}
                            className={`flex items-center space-x-3 font-black text-xs uppercase tracking-widest ${currentIndex === 0 ? 'text-slate-300' : 'text-slate-600 hover:text-indigo-900'}`}
                        >
                            <Icons.LogOut className="w-5 h-5 rotate-180" />
                            <span>Previous</span>
                        </button>

                        <div className="flex items-center space-x-6">
                            <button
                                onClick={handleSkip}
                                className={`px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${skipped.has(currentQuestion?.question) ? 'bg-amber-100 text-amber-700' : 'bg-white text-slate-600 border border-slate-200'}`}
                            >
                                {skipped.has(currentQuestion?.question) ? 'Unskip' : 'Skip'}
                            </button>

                            {currentIndex === questions.length - 1 ? (
                                <button
                                    onClick={submitInterview}
                                    disabled={submitting}
                                    className="bg-emerald-600 text-white px-10 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100"
                                >
                                    {submitting ? 'Finalizing...' : 'Submit Interview'}
                                </button>
                            ) : (
                                <button
                                    onClick={handleNext}
                                    className="bg-indigo-900 text-white px-10 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-indigo-100 flex items-center space-x-3"
                                >
                                    <span>Next Question</span>
                                    <Icons.LogOut className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col space-y-3 bg-white p-8 rounded-[32px] border border-slate-100">
                    <div className="flex justify-between text-[10px] font-black uppercase text-slate-400">
                        <span>Completion Progress</span>
                        <span>{Math.round((Object.keys(answers).length / questions.length) * 100)}%</span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-indigo-900 transition-all duration-1000" 
                            style={{ width: `${(Object.keys(answers).length / questions.length) * 100}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {showConfirm && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[40px] p-12 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in duration-300">
                        <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-[30px] flex items-center justify-center mb-8">
                            <Icons.AlertTriangle className="w-10 h-10" />
                        </div>
                        <h3 className="text-3xl font-black text-slate-900 mb-4">Incomplete Answers</h3>
                        <p className="text-slate-500 text-sm leading-relaxed mb-10">You have unanswered questions. Submitting now will finalize your assessment with the current data.</p>
                        <div className="flex flex-col space-y-4">
                            <button onClick={submitInterview} className="w-full bg-indigo-900 text-white font-bold py-4 rounded-2xl hover:bg-slate-800">Submit Anyway</button>
                            <button onClick={() => setShowConfirm(false)} className="w-full bg-slate-100 text-slate-600 font-bold py-4 rounded-2xl hover:bg-slate-200">Go Back</button>
                        </div>
                    </div>
                </div>
            )}
            </div>
        </div>
    );
}

