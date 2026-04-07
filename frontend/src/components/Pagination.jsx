import React from 'react';
import { Icons } from './Icons';

export default function Pagination({ total, page, pages, limit, onPageChange, onLimitChange }) {
    if (pages <= 1 && total <= limit) return null;

    return (
        <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-4 rounded-xl border border-slate-100 gap-4 mt-6">
            <div className="flex items-center space-x-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Show</span>
                <select 
                    value={limit}
                    onChange={(e) => onLimitChange(Number(e.target.value))}
                    className="bg-slate-50 border-none text-slate-700 text-xs font-black rounded-lg focus:ring-2 focus:ring-indigo-500/20 py-1 pl-2 pr-8"
                >
                    {[10, 20, 50, 100].map(val => (
                        <option key={val} value={val}>{val} per page</option>
                    ))}
                </select>
                <span className="text-xs font-bold text-slate-400">Total: <span className="text-indigo-900">{total}</span></span>
            </div>

            <div className="flex items-center space-x-1">
                <button
                    onClick={() => onPageChange(page - 1)}
                    disabled={page === 1}
                    className="p-2 rounded-lg text-slate-400 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                >
                    <Icons.LogOut className="w-4 h-4 rotate-180" />
                </button>
                
                <div className="flex items-center px-4">
                    <span className="text-xs font-black text-slate-800">Page</span>
                    <span className="mx-2 px-3 py-1 bg-indigo-900 text-white rounded-lg text-xs font-black">{page}</span>
                    <span className="text-xs font-black text-slate-400">of {pages}</span>
                </div>

                <button
                    onClick={() => onPageChange(page + 1)}
                    disabled={page === pages}
                    className="p-2 rounded-lg text-slate-400 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                >
                    <Icons.LogOut className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}
