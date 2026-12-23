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
  tinted?: boolean;
}> = ({ label, value, helper, icon: Icon, tone = 'green', tinted = false }) => {
  const iconTone = {
    navy: 'bg-[#073B35] text-white',
    blue: 'bg-[#DDF5EC] text-[#078765]',
    green: 'bg-[#DDF5EC] text-[#078765]',
    amber: 'bg-[#FEF3DD] text-[#B45309]',
    red: 'bg-[#FDECEC] text-[#DC2626]',
  }[tone];

  const surfaceTone = tinted
    ? {
        navy: 'bg-[#E9F3F0] border-[#CEE3DC]',
        blue: 'bg-[#EAF3FC] border-[#D3E5F8]',
        green: 'bg-[#DDF5EC] border-[#BFE8D9]',
        amber: 'bg-[#FEF6E6] border-[#F8E2B9]',
        red: 'bg-[#FDECEC] border-[#F9D0D0]',
      }[tone]
    : 'bg-white border-[#E0E8E5]';

  return (
    <div
      className={cn(
        'border rounded-2xl p-5 shadow-[0_2px_10px_rgba(7,59,53,0.04)] hover:shadow-[0_8px_22px_-6px_rgba(7,59,53,0.1)] transition-all duration-150 flex items-start justify-between gap-3',
        surfaceTone,
      )}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#5E6D68] uppercase tracking-[0.06em]">{label}</p>
        <p className="text-[26px] font-extrabold text-[#182522] mt-1.5 tracking-tight leading-none truncate">{value}</p>
        {helper && <p className="text-xs text-[#78847F] mt-2 truncate">{helper}</p>}
      </div>
      <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', iconTone)}>
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
      </div>
    </div>
  );
};

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading records...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-[#78847F] gap-3">
    <Loader2 className="h-6 w-6 animate-spin text-[#078765]" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
    <div className="h-12 w-12 rounded-2xl bg-[#DDF5EC] text-[#078765] flex items-center justify-center mb-3.5">
      <Inbox className="h-5 w-5" />
    </div>
    <p className="text-sm font-semibold text-[#182522]">{title}</p>
    {description && <p className="text-xs text-[#78847F] mt-1 max-w-sm leading-relaxed">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBanner: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-xl border border-[#F9CACA] bg-[#FDECEC] px-4 py-3.5 text-sm text-[#991B1B] flex items-center justify-between gap-3">
    <span>{message}</span>
    {onRetry && (
      <button onClick={onRetry} className="text-xs font-semibold underline hover:text-[#7F1D1D] cursor-pointer">
        Retry
      </button>
    )}
  </div>
);
