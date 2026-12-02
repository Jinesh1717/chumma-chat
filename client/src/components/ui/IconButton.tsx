import React from 'react';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'default' | 'danger' | 'primary';
}

const VARIANT_CLASSES = {
  default:
    'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
  danger:
    'bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800',
  primary:
    'bg-indigo-600 hover:bg-indigo-700 text-white border border-transparent',
};

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  variant = 'default',
  className = '',
  children,
  ...props
}) => {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center p-2 rounded-control transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
