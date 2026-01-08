
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types';
import { Icons } from '../ui/Icons';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
}

const adminNav: NavItem[] = [
  { label: 'Overview', href: '/admin/dashboard', icon: Icons.Home },
  { label: 'Users', href: '/admin/progress', icon: Icons.User },
  { label: 'Courses', href: '/admin/languages', icon: Icons.Code },
  { label: 'Contests', href: '/admin/contests', icon: Icons.Trophy },
  { label: 'Reports', href: '/admin/challenges', icon: Icons.Layers },
  { label: 'Settings', href: '/admin/profile', icon: Icons.Settings },
];

const studentNav: NavItem[] = [
  { label: 'Dashboard', href: '/student/dashboard', icon: Icons.Home },
  { label: 'Learning Paths', href: '/student/learning', icon: Icons.Layers },
  { label: 'Contests', href: '/student/contests', icon: Icons.Trophy },
  { label: 'Challenges', href: '/student/challenges', icon: Icons.Zap },
  { label: 'Profile', href: '/student/profile', icon: Icons.User },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  
  const navItems = user?.role === UserRole.ADMIN ? adminNav : studentNav;

  const baseClasses = "fixed inset-y-0 left-0 z-50 w-64 bg-bg-sidebar border-r border-primary-accent transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-0";
  const mobileClasses = isOpen ? "translate-x-0" : "-translate-x-full";

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Content */}
      <div className={`${baseClasses} ${mobileClasses} flex flex-col justify-between`}>
        <div>
          {/* Logo Area */}
          <div className="h-20 flex items-center px-6 mb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-tr from-accent-blue to-accent-purple rounded-xl shadow-lg shadow-accent-blue/20">
                <Icons.Logo className="text-white w-6 h-6" />
              </div>
              <div>
                <span className="text-lg font-bold text-white tracking-tight block leading-none">EduChain</span>
                <span className="text-[10px] font-bold text-text-disabled uppercase tracking-widest">Admin Node</span>
              </div>
            </div>
            <button 
              onClick={onClose} 
              className="ml-auto lg:hidden text-text-secondary hover:text-white p-1"
            >
              <Icons.X />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-4 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={() => { if(window.innerWidth < 1024) onClose(); }}
                className={({ isActive }) =>
                  `flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 group relative overflow-hidden ${
                    isActive
                      ? 'bg-primary-medium text-white shadow-inner border border-primary-accent'
                      : 'text-text-secondary hover:bg-bg-hover hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent-purple rounded-r-full"></div>}
                    <item.icon
                      className={`mr-3 h-5 w-5 flex-shrink-0 transition-colors ${
                        isActive ? 'text-accent-purple' : 'text-text-disabled group-hover:text-text-secondary'
                      }`}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Actions & Profile */}
        <div className="p-4 border-t border-primary-accent bg-bg-sidebar">
           <div className="mb-4 space-y-2">
              <NavLink to="/support" className="flex items-center px-4 py-2 text-sm text-text-secondary hover:text-white transition-colors">
                  <Icons.Info className="mr-3 h-5 w-5" /> Support
              </NavLink>
              <button 
                onClick={logout}
                className="flex items-center w-full px-4 py-2 text-sm text-text-secondary hover:text-white transition-colors text-left"
              >
                  <Icons.LogOut className="mr-3 h-5 w-5" /> Log Out
              </button>
           </div>

           <div className="flex items-center gap-3 p-3 bg-bg-card rounded-2xl border border-primary-accent">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-cyan to-accent-blue p-0.5">
                  <div className="w-full h-full rounded-full bg-bg-card flex items-center justify-center overflow-hidden">
                      {/* Avatar Placeholder */}
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.name}`} alt="Avatar" className="w-full h-full" />
                  </div>
              </div>
              <div className="overflow-hidden">
                  <p className="text-sm font-bold text-white truncate">{user?.name}</p>
                  <p className="text-[10px] text-accent-cyan font-mono truncate">0x4a...8f92</p>
              </div>
           </div>
        </div>
      </div>
    </>
  );
};
