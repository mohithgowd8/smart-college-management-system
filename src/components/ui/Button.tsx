import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/format';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  children,
  ...props
}) => {
  const variants = {
    primary: 'bg-[#073B35] text-white hover:bg-[#0A5249] border border-transparent shadow-[0_2px_8px_rgba(7,59,53,0.18)]',
    accent: 'bg-[#078765] text-white hover:bg-[#066E53] border border-transparent shadow-[0_2px_8px_rgba(7,135,101,0.24)]',
    secondary: 'bg-white text-[#182522] hover:bg-[#DDF5EC]/60 hover:border-[#BBE5D5] border border-[#E0E8E5] shadow-[0_1px_2px_rgba(7,59,53,0.03)]',
    danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent shadow-xs',
    ghost: 'bg-transparent text-[#78847F] hover:bg-[#DDF5EC]/60 hover:text-[#073B35] border border-transparent',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-5 py-2.5 text-sm gap-2',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#078765]/25 focus:ring-offset-1 disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
};
