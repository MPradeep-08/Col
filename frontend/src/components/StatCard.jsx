import React from 'react';
import { Icons } from './Icons';

export default function StatCard({ title, value, icon: Icon, color, loading }) {
    if (loading) return (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm animate-pulse space-y-4">
            <div className="flex justify-between items-start">
                <div className="h-4 w-24 bg-slate-100 rounded"></div>
                <div className="h-10 w-10 bg-slate-100 rounded-xl"></div>
            </div>
            <div className="h-8 w-16 bg-slate-100 rounded"></div>
        </div>
    );

    return (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 group">
            <div className="flex justify-between items-start mb-4">
                <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">{title}</p>
                <div className={`p-3 rounded-xl ${color} group-hover:scale-110 transition-transform`}>
                    {Icon ? <Icon className="w-6 h-6" /> : <Icons.Dashboard className="w-6 h-6" />}
                </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        </div>
    );
}
