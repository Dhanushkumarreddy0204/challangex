
import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Icons } from '../ui/Icons';
import { useLocation, useNavigate } from 'react-router-dom';

interface TopBarProps {
  onMenuClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onMenuClick }) => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Breadcrumb Logic
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const breadcrumb = pathSegments.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('  /  ');

  return (
    <header className="h-20 bg-bg-app border-b border-primary-accent flex items-center justify-between px-6 lg:px-8 z-20">
      <div className="flex items-center gap-6 flex-1">
        <button
          onClick={onMenuClick}
          className="p-2 text-text-secondary hover:text-white lg:hidden"
        >
          <Icons.Menu />
        </button>
        
        {/* Breadcrumb */}
        <div className="hidden md:flex items-center text-sm text-text-secondary font-medium">
            <span className="text-text-disabled mr-2">Home</span>
            <span className="text-text-disabled mx-2">/</span>
            <span className="text-text-primary capitalize">{breadcrumb || 'Dashboard'}</span>
        </div>

        {/* Global Search */}
        <div className="hidden lg:flex items-center max-w-md w-full bg-bg-card border border-primary-accent rounded-xl px-4 py-2.5 focus-within:border-accent-blue transition-colors group">
            <Icons.User className="w-4 h-4 text-text-disabled group-focus-within:text-accent-blue" />
            <input 
                type="text" 
                placeholder="Search blockchain records..." 
                className="bg-transparent border-none outline-none text-sm text-text-primary ml-3 w-full placeholder-text-disabled"
            />
        </div>
      </div>

      <div className="flex items-center gap-6">
        {/* Notifications */}
        <button className="relative p-2 text-text-secondary hover:text-white transition-colors">
            <Icons.Zap className="w-5 h-5" />
            <span className="absolute top-1.5 right-2 w-2 h-2 bg-status-danger rounded-full ring-2 ring-bg-app"></span>
        </button>

        {/* CTA Button - Only for Admin */}
        {user?.role === 'admin' && (
            <button 
                onClick={() => navigate('/admin/contests/create')}
                className="bg-gradient-to-r from-accent-purple to-accent-blue hover:from-accent-purple/90 hover:to-accent-blue/90 text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-purple-500/20 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
            >
                <Icons.Code className="w-4 h-4" />
                Mint Course
            </button>
        )}
      </div>
    </header>
  );
};
