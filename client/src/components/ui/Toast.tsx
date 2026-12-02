import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

interface ToastProps {
  variant?: ToastVariant;
  title?: string;
  message: string;
  onDismiss?: () => void;
}

const STYLES: Record<ToastVariant, string> = {
  info: 'bg-slate-900 dark:bg-slate-800 text-white border-slate-700',
  success: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-100 border-emerald-200 dark:border-emerald-800',
  warning: 'bg-amber-50 dark:bg-amber-950 text-amber-900 dark:text-amber-100 border-amber-200 dark:border-amber-800',
  danger: 'bg-red-50 dark:bg-red-950 text-red-900 dark:text-red-100 border-red-200 dark:border-red-800',
};

export const Toast: React.FC<ToastProps> = ({ variant = 'info', title, message, onDismiss }) => {
  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'warning' || variant === 'danger'
      ? AlertTriangle
      : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-control border text-xs shadow-elevated ${STYLES[variant]}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <p className="leading-relaxed">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={onDismiss}
          className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
