import React from 'react';
import { cn } from '../../lib/format';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <div
    className={cn(
      'bg-white border border-[#E0E8E5] rounded-2xl shadow-[0_2px_10px_rgba(7,59,53,0.04)]',
      className,
    )}
  >
    {children}
  </div>
);

export const CardHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, actions, className }) => (
  <div
    className={cn(
      'px-5 py-4 border-b border-[#E0E8E5] flex flex-wrap items-center justify-between gap-3',
      className,
    )}
  >
    <div>
      <h3 className="text-[15px] font-bold text-[#182522] tracking-tight">{title}</h3>
      {subtitle && <p className="text-xs text-[#78847F] mt-0.5">{subtitle}</p>}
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
    navy: 'bg-[#073B35]/10 text-[#073B35] border-[#073B35]/18',
    blue: 'bg-[#DDF5EC] text-[#078765] border-[#BEE7D8]',
    green: 'bg-[#DDF5EC] text-[#066B50] border-[#B6E4D3]',
    amber: 'bg-[#FEF6E6] text-[#B45309] border-[#F8DEB0]',
    red: 'bg-[#FDECEC] text-[#B91C1C] border-[#F9CACA]',
    slate: 'bg-[#F2F5F4] text-[#55615C] border-[#E0E8E5]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap',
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
      return 'slate';
    default:
      return 'slate';
  }
}
