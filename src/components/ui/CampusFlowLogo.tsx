import React from 'react';
import { cn } from '../../lib/format';

export const CampusFlowLogo: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  dark?: boolean;
  subtitle?: string;
  className?: string;
}> = ({ size = 'md', showText = true, dark = true, subtitle, className }) => {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  };

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSizes[size], 'shrink-0')}
        aria-hidden="true"
      >
        {/* Open book pages */}
        <path
          d="M8 38C8 35.5 10 34 12.5 34.2L30 36V52L11.5 49.5C9.5 49.2 8 47.6 8 45.6V38Z"
          fill="#DDF5EC"
          stroke="#073B35"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M56 38C56 35.5 54 34 51.5 34.2L34 36V52L52.5 49.5C54.5 49.2 56 47.6 56 45.6V38Z"
          fill="#078765"
          stroke="#073B35"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Book cover arc */}
        <path
          d="M11 52.5L32 56L53 52.5"
          stroke={dark ? '#5FE0B5' : '#078765'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Graduation cap top */}
        <path
          d="M32 10L56 20.5L32 31L8 20.5L32 10Z"
          fill="#073B35"
          stroke={dark ? '#DDF5EC' : '#073B35'}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Cap base band */}
        <path
          d="M18 25V31.5C18 35 24.3 38 32 38C39.7 38 46 35 46 31.5V25"
          fill="#0A5449"
          stroke={dark ? '#DDF5EC' : '#073B35'}
          strokeWidth="2"
        />
        {/* Gold tassel */}
        <path d="M51 22.8V33" stroke="#F4B400" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="51" cy="34.5" r="2.6" fill="#F4B400" />
        {/* Sparkle highlight */}
        <path d="M32 17L33.2 19.8L36 21L33.2 22.2L32 25L30.8 22.2L28 21L30.8 19.8L32 17Z" fill="#5FE0B5" />
      </svg>

      {showText && (
        <div className="min-w-0 leading-tight">
          <p
            className={cn(
              'font-bold tracking-tight truncate',
              size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl' : 'text-[17px]',
              dark ? 'text-white' : 'text-[#073B35]',
            )}
          >
            Campus<span className={dark ? 'text-[#5FE0B5]' : 'text-[#078765]'}>Flow</span>
          </p>
          {subtitle && (
            <p className={cn('text-[11px] truncate mt-0.5', dark ? 'text-[#A8DFCA]' : 'text-[#78847F]')}>
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
