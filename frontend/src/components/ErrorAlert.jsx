import React from 'react';
import { Icons } from './Icons';

export default function ErrorAlert({ title, message, onRetry }) {
    if (!message) return null;

    return (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6 animate-in fade-in zoom-in duration-300">
            <div className="flex items-start space-x-4">
                <div className="p-3 bg-red-100 dark:bg-red-900/40 rounded-xl">
                    <Icons.LogOut className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <div className="flex-1">
                    <h3 className="text-lg font-bold text-red-900 dark:text-red-300">{title || 'Operational Fault Detected'}</h3>
                    <p className="text-red-700 dark:text-red-400/80 mt-1 text-sm leading-relaxed">{message}</p>
                    {onRetry && (
                        <button
                            onClick={onRetry}
                            className="mt-4 flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-sm transition-all shadow-lg shadow-red-200 dark:shadow-none"
                        >
                            <Icons.Settings className="w-4 h-4" />
                            <span>Retry Operation</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
