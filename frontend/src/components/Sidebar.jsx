import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icons } from './Icons';

export default function Sidebar({ links }) {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const initials = user?.full_name ? user.full_name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U';

    return (
        <aside className="w-64 bg-white border-r border-slate-200 h-screen fixed left-0 top-0 flex flex-col shadow-sm">
            <div className="p-6 flex items-center space-x-3 border-b border-slate-50">
                <div className="w-10 h-10 bg-indigo-900 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-100">A</div>
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">AI HR</span>
            </div>

            <div className="p-6 flex items-center space-x-4">
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-600 border-2 border-white shadow-sm overflow-hidden">
                    {initials}
                </div>
                <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-bold text-slate-900 truncate">{user?.full_name}</p>
                    <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{user?.role}</p>
                </div>
            </div>

            <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                {links.map((link) => {
                    const Icon = link.icon || Icons.Dashboard;
                    const isActive = location.pathname === link.path;
                    return (
                        <NavLink
                            key={link.path}
                            to={link.path}
                            className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                                isActive 
                                ? 'bg-indigo-50 text-indigo-700 shadow-sm shadow-indigo-50/50' 
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                        >
                            <Icon className={`w-5 h-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                            <span>{link.label}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="p-4 mt-auto border-t border-slate-50">
                <button
                    onClick={() => {
                        logout();
                        navigate('/login');
                    }}
                    className="flex items-center space-x-3 w-full px-4 py-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-all duration-200 group"
                >
                    <Icons.LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
}
