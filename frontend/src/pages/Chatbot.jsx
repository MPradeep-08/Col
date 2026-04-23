import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { Icons } from '../components/Icons';

export default function Chatbot() {
    const [messages, setMessages] = useState([]);
    const [aiAvailable, setAiAvailable] = useState(true);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const fetchHistory = async () => {
        try {
            const res = await api.get('/chatbot/history');
            // Interceptor returns res.data
            const history = Array.isArray(res) ? res : [];
            const formatted = history.map(h => [
                { sender: 'user', text: h.message },
                { sender: 'bot', text: h.response }
            ]).flat();
            if (formatted.length > 0) {
                setMessages(formatted);
            } else {
                // No history - show welcome message based on AI availability
                setMessages([{ 
                    sender: 'bot', 
                    text: aiAvailable 
                        ? "Hi! I'm your HR assistant. I can help answer questions about jobs, your applications, and company policies. What would you like to know?"
                        : "The AI assistant is not available right now. Please contact HR directly for help."
                }]);
            }
        } catch (e) {
            console.error('History error:', e);
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        const userMsg = input.trim();
        setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
        setInput('');
        setLoading(true);

        try {
            const res = await api.post('/chatbot/chat', { message: userMsg });
            // Check if AI is available based on response
            if (res.available === false) {
                setAiAvailable(false);
                setMessages(prev => [...prev, { sender: 'bot', text: res.message || 'The AI assistant is not available right now. Please contact HR directly for help.' }]);
            } else {
                setMessages(prev => [...prev, { sender: 'bot', text: res.response }]);
            }
        } catch (err) {
            setMessages(prev => [...prev, { sender: 'bot', text: 'Unable to connect right now. Please check your internet and try again.' }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col card-enterprise overflow-hidden animate-in fade-in duration-500">
            {/* Chat Header */}
            <div className="bg-indigo-900 px-6 py-4 flex items-center justify-between shadow-md relative z-10">
                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                        <Icons.Dashboard className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h3 className="text-white font-bold tracking-tight">AI Workforce Assistant</h3>
                        <div className="flex items-center space-x-1.5">
                            <span className={`w-2 h-2 rounded-full animate-pulse ${aiAvailable ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                            <span className="text-[10px] text-indigo-200 uppercase font-black tracking-widest">{aiAvailable ? 'Online and ready to help' : 'Assistant offline - Contact HR'}</span>
                        </div>
                    </div>
                </div>
                <button className="text-white/60 hover:text-white transition-colors" title="Clear History">
                    <Icons.Settings className="w-5 h-5" />
                </button>
            </div>

            {/* Message Area */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 scroll-smooth"
            >
                {messages.map((m, idx) => (
                    <div
                        key={idx}
                        className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}
                    >
                        <div className={`max-w-[80%] flex ${m.sender === 'user' ? 'flex-row-reverse' : 'flex-row'} items-end space-x-2`}>
                            <div className={`px-5 py-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${m.sender === 'user'
                                    ? 'bg-indigo-900 text-white rounded-br-none'
                                    : 'bg-white text-slate-800 border border-slate-100 rounded-bl-none'
                                }`}>
                                {m.text}
                            </div>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-white px-4 py-2 rounded-2xl border border-slate-100 flex items-center space-x-3">
                            <div className="flex space-x-1">
                                <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce"></div>
                                <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                                <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                            </div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Synthesizing Response</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Input Footer */}
            <div className="p-4 bg-white border-t border-slate-200">
                <form onSubmit={sendMessage} className="relative group">
                    <input
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder="Inquire about department metrics, leave policies, or organizational insights..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-6 pr-14 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all transition-duration-300"
                    />
                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className={`absolute right-2 top-2 bottom-2 px-4 rounded-xl flex items-center justify-center transition-all ${!input.trim() || loading
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-indigo-900 text-white hover:bg-indigo-950 shadow-lg shadow-indigo-100'
                            }`}
                    >
                        <Icons.Dashboard className="w-5 h-5" />
                    </button>
                </form>
            </div>
        </div>
    );
}
