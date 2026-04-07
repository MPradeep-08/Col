import React from 'react';

const Skeleton = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 rounded ${className}`}></div>
);

export const TableSkeleton = () => (
    <div className="w-full space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex space-x-4 h-12 items-center border-b border-slate-100">
                <Skeleton className="w-1/4 h-4" />
                <Skeleton className="w-1/4 h-4" />
                <Skeleton className="w-1/4 h-4" />
                <Skeleton className="w-1/4 h-4" />
            </div>
        ))}
    </div>
);

export const CardSkeleton = () => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
        <Skeleton className="w-1/3 h-6" />
        <Skeleton className="w-full h-4" />
        <Skeleton className="w-2/3 h-4" />
    </div>
);

export default Skeleton;
