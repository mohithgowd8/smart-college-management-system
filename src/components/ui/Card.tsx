import React from 'react';
import { cn } from '../../lib/format';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <div
    className={cn(
      'bg-white border border-[#E7E9ED] rounded-xl shadow-[0_1px_3px_rgba(32,37,43,0.04)]',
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
      'px-5 py-4 border-b border-[#E7E9ED] flex flex-wrap items-center justify-between gap-3',
      className,
    )}
  >
    <div>
      <h3 className="text-[15px] font-semibold text-[#252A31] tracking-tight">{title}</h3>
      {subtitle && <p className="text-xs text-[#7B8490] mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'navy' | 'blue' | 'green' | 'amber' | 'red' | 'slate';
  className?: string;
}> = ({ children, variant = 'slate', className }) => {
  // 'navy' maps to Deep Charcoal and 'blue' maps to Soft Emerald so all existing usages stay cohesive.
  const styles = {
    navy: 'bg-[#20252B]/8 text-[#20252B] border-[#20252B]/14',
    blue: 'bg-[#E5F4EF] text-[#16866A] border-[#CBE8DF]',
    green: 'bg-[#E5F4EF] text-[#116A53] border-[#BBE2D5]',
    amber: 'bg-[#FEF6E7] text-[#B45309] border-[#F8DFB1]',
    red: 'bg-[#FEECEC] text-[#B91C1C] border-[#F9CACA]',
    slate: 'bg-[#F3F4F6] text-[#525A65] border-[#E7E9ED]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap tracking-[0.01em]',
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
