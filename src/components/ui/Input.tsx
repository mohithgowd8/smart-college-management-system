import React from 'react';
import { cn } from '../../lib/format';

interface BaseProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

const controlBase =
  'w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#182522] placeholder:text-[#98A49F] focus:outline-none focus:ring-2 focus:ring-[#078765]/20 focus:border-[#078765] transition-colors';

export const Input: React.FC<BaseProps & React.InputHTMLAttributes<HTMLInputElement>> = ({
  label, error, hint, required, className, id, ...props
}) => {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[#182522]">
          {label} {required && <span className="text-[#DC2626]">*</span>}
        </label>
      )}
      <input
        id={inputId}
        required={required}
        className={cn(
          controlBase,
          error ? 'border-[#DC2626] focus:ring-[#DC2626]/15 focus:border-[#DC2626]' : 'border-[#E0E8E5] hover:border-[#BFD1CA]',
          'disabled:bg-[#F4F7F6] disabled:text-[#78847F] disabled:cursor-not-allowed',
          className,
        )}
        {...props}
      />
      {hint && !error && <p className="text-[11px] text-[#78847F]">{hint}</p>}
      {error && <p className="text-[11px] text-[#DC2626] font-medium">{error}</p>}
    </div>
  );
};

export const Select: React.FC<BaseProps & React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  label, error, hint, required, className, id, children, ...props
}) => {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[#182522]">
          {label} {required && <span className="text-[#DC2626]">*</span>}
        </label>
      )}
      <select
        id={inputId}
        required={required}
        className={cn(
          controlBase,
          error ? 'border-[#DC2626]' : 'border-[#E0E8E5] hover:border-[#BFD1CA]',
          'disabled:bg-[#F4F7F6] disabled:text-[#78847F]',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {hint && !error && <p className="text-[11px] text-[#78847F]">{hint}</p>}
      {error && <p className="text-[11px] text-[#DC2626] font-medium">{error}</p>}
    </div>
  );
};

export const Textarea: React.FC<BaseProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  label, error, hint, required, className, id, ...props
}) => {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[#182522]">
          {label} {required && <span className="text-[#DC2626]">*</span>}
        </label>
      )}
      <textarea
        id={inputId}
        required={required}
        rows={props.rows || 3}
        className={cn(
          controlBase,
          error ? 'border-[#DC2626]' : 'border-[#E0E8E5] hover:border-[#BFD1CA]',
          className,
        )}
        {...props}
      />
      {hint && !error && <p className="text-[11px] text-[#78847F]">{hint}</p>}
      {error && <p className="text-[11px] text-[#DC2626] font-medium">{error}</p>}
    </div>
  );
};
