import React from 'react';
import { Loader2, Inbox } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/format';

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  tone?: 'navy' | 'blue' | 'green' | 'amber' | 'red';
}> = ({ label, value, helper, icon: Icon, tone = 'navy' }) => {
  const iconTone = {
    navy: 'bg-[#0f2140]/8 text-[#0f2140]',
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-rose-50 text-rose-600',
  }[tone];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight truncate">{value}</p>
        {helper && <p className="text-xs text-slate-500 mt-1 truncate">{helper}</p>}
      </div>
      <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center shrink-0', iconTone)}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
};

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading records...' }) => (
  <div className="flex flex-col items-center justify-center py-14 text-slate-500 gap-2.5">
    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
    <div className="h-11 w-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
      <Inbox className="h-5 w-5" />
    </div>
    <p className="text-sm font-semibold text-slate-800">{title}</p>
    {description && <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBanner: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center justify-between gap-3">
    <span>{message}</span>
    {onRetry && (
      <button onClick={onRetry} className="text-xs font-semibold underline hover:text-rose-950 cursor-pointer">
        Retry
      </button>
    )}
  </div>
);
