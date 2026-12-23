import React from 'react';
import { cn } from '../../lib/format';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <div className={cn('bg-white border border-slate-200 rounded-xl shadow-xs', className)}>
    {children}
  </div>
);

export const CardHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, actions, className }) => (
  <div className={cn('px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3', className)}>
    <div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'navy' | 'blue' | 'green' | 'amber' | 'red' | 'slate';
  className?: string;
}> = ({ children, variant = 'slate', className }) => {
  const styles = {
    navy: 'bg-[#0f2140]/10 text-[#0f2140] border-[#0f2140]/15',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-rose-50 text-rose-700 border-rose-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap',
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
};

export function statusBadgeVariant(status: string): 'green' | 'amber' | 'red' | 'blue' | 'slate' {
  switch (status) {
    case 'Present':
    case 'Paid':
    case 'Selected':
    case 'Published':
    case 'Active':
      return 'green';
    case 'Leave':
    case 'Partial':
    case 'Shortlisted':
    case 'On Leave':
    case 'High':
      return 'amber';
    case 'Absent':
    case 'Unpaid':
    case 'Rejected':
    case 'Detained':
    case 'Critical':
    case 'Closed':
      return 'red';
    case 'Registered':
    case 'Draft':
      return 'blue';
    default:
      return 'slate';
  }
}
