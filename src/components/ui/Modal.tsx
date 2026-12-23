import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open, onClose, title, subtitle, size = 'lg', children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass = {
    md: 'max-w-md',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }[size];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#20252B]/55 backdrop-blur-[2px]">
      <div
        className={`w-full ${widthClass} bg-white rounded-2xl shadow-[0_24px_48px_-12px_rgba(32,37,43,0.22)] border border-[#E7E9ED] max-h-[90vh] flex flex-col`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="px-6 py-4 border-b border-[#E7E9ED] flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-[#252A31] tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs text-[#7B8490] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7B8490] hover:text-[#252A31] hover:bg-[#F7F8FA] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}> = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete', loading = false }) => (
  <Modal open={open} onClose={onClose} title={title} size="md">
    <p className="text-sm text-[#525A65] leading-relaxed">{message}</p>
    <div className="mt-6 flex items-center justify-end gap-2">
      <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
      <Button variant="danger" onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
    </div>
  </Modal>
);
