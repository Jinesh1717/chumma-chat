import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({
  padded = true,
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card shadow-card ${
        padded ? 'p-4 sm:p-6' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
