import React from 'react';

interface AvatarProps {
  emoji?: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-7 h-7 text-sm',
  md: 'w-9 h-9 text-base',
  lg: 'w-12 h-12 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  emoji = '🦉',
  label = 'User avatar',
  size = 'md',
  className = '',
}) => {
  return (
    <div
      aria-label={label}
      className={`inline-flex items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <span aria-hidden="true">{emoji}</span>
    </div>
  );
};
