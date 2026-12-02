import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  strong?: boolean;
}

export const Card: React.FC<CardProps> = ({
  padded = true,
  strong = false,
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={`${strong ? 'glass-strong' : 'glass'} glass-grain glass-sheen rounded-card ${
        padded ? 'p-4 sm:p-6' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
