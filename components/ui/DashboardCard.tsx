
import React from 'react';
import { Icons } from './Icons';

interface DashboardCardProps {
  title: string;
  value?: string | number;
  trend?: string; // e.g. "+12%"
  trendDirection?: 'up' | 'down';
  icon?: React.ReactNode;
  iconBgColor?: string; // e.g. "bg-accent-blue/20 text-accent-blue"
  className?: string;
  loading?: boolean;
  onAction?: () => void; // Optional click handler
}

export const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  value,
  trend,
  trendDirection = 'up',
  icon,
  iconBgColor = 'bg-accent-blue/10 text-accent-blue',
  className = '',
  loading = false,
  onAction
}) => {
  return (
    <div 
      onClick={onAction}
      className={`bg-bg-card rounded-2xl p-6 border border-primary-accent flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:border-primary-accent/80 hover:shadow-2xl hover:-translate-y-1 ${onAction ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className="flex justify-between items-start mb-4">
        {/* Icon Box */}
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBgColor} shadow-lg border border-white/5`}>
          {icon}
        </div>

        {/* Trend Pill */}
        {trend && !loading && (
          <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
            trendDirection === 'up' 
              ? 'bg-status-success/10 text-status-success border-status-success/20' 
              : 'bg-status-danger/10 text-status-danger border-status-danger/20'
          }`}>
            {trendDirection === 'up' ? '↗' : '↘'} {trend}
          </div>
        )}
      </div>

      <div className="space-y-1">
        <h3 className="text-text-secondary text-xs font-semibold uppercase tracking-wider">{title}</h3>
        {loading ? (
           <div className="h-8 w-24 bg-primary-accent/50 rounded animate-pulse"></div>
        ) : (
           <div className="text-3xl font-bold text-text-primary tracking-tight font-sans">
              {value}
           </div>
        )}
      </div>
    </div>
  );
};
