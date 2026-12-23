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
    primary: 'bg-[#20252B] text-white hover:bg-[#2F3640] border border-transparent shadow-[0_1px_2px_rgba(32,37,43,0.12)]',
    accent: 'bg-[#16866A] text-white hover:bg-[#126E57] border border-transparent shadow-[0_1px_2px_rgba(22,134,106,0.22)]',
    secondary: 'bg-white text-[#252A31] hover:bg-[#F7F8FA] hover:border-[#D5D9E0] border border-[#E7E9ED] shadow-[0_1px_2px_rgba(32,37,43,0.03)]',
    danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent shadow-xs',
    ghost: 'bg-transparent text-[#7B8490] hover:bg-[#F1F3F6] hover:text-[#252A31] border border-transparent',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs gap-1.5',
    md: 'px-3.5 py-2 text-sm gap-2',
    lg: 'px-5 py-2.5 text-sm gap-2',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#16866A]/25 focus:ring-offset-1 disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer',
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
