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
    navy: 'bg-[#20252B] text-white',
    blue: 'bg-[#E5F4EF] text-[#16866A]',
    green: 'bg-[#E5F4EF] text-[#16866A]',
    amber: 'bg-[#FEF6E7] text-[#B45309]',
    red: 'bg-[#FEECEC] text-[#B91C1C]',
  }[tone];

  return (
    <div className="bg-white border border-[#E7E9ED] rounded-xl p-5 shadow-[0_1px_3px_rgba(32,37,43,0.04)] hover:border-[#D5D9E0] hover:shadow-[0_4px_12px_rgba(32,37,43,0.06)] transition-all duration-150 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#7B8490] uppercase tracking-[0.06em]">{label}</p>
        <p className="text-[26px] font-bold text-[#252A31] mt-1.5 tracking-tight leading-none truncate">{value}</p>
        {helper && <p className="text-xs text-[#7B8490] mt-2 truncate">{helper}</p>}
      </div>
      <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', iconTone)}>
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
      </div>
    </div>
  );
};

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading records...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-[#7B8490] gap-3">
    <Loader2 className="h-6 w-6 animate-spin text-[#16866A]" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
    <div className="h-12 w-12 rounded-2xl bg-[#E5F4EF] text-[#16866A] flex items-center justify-center mb-3.5">
      <Inbox className="h-5 w-5" />
    </div>
    <p className="text-sm font-semibold text-[#252A31]">{title}</p>
    {description && <p className="text-xs text-[#7B8490] mt-1 max-w-sm leading-relaxed">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBanner: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-xl border border-[#F9CACA] bg-[#FEECEC] px-4 py-3.5 text-sm text-[#991B1B] flex items-center justify-between gap-3">
    <span>{message}</span>
    {onRetry && (
      <button onClick={onRetry} className="text-xs font-semibold underline hover:text-[#7F1D1D] cursor-pointer">
        Retry
      </button>
    )}
  </div>
);
