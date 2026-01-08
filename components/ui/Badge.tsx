import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'neutral', className = '' }) => {
  const variants = {
    success: 'bg-status-success/15 text-status-success border-status-success/20 shadow-[0_0_10px_rgba(76,175,80,0.1)]',
    warning: 'bg-status-warning/15 text-status-warning border-status-warning/20 shadow-[0_0_10px_rgba(247,201,72,0.1)]',
    danger: 'bg-status-danger/15 text-status-danger border-status-danger/20 shadow-[0_0_10px_rgba(231,91,87,0.1)]',
    info: 'bg-status-info/15 text-status-info border-status-info/20',
    neutral: 'bg-primary-medium text-text-secondary border-primary-accent',
  };

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border tracking-wide uppercase ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};