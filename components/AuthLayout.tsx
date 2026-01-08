
import React from 'react';
import { Icons } from './ui/Icons';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children, title, subtitle }) => {
  return (
    <div className="min-h-screen w-full bg-bg-app flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      {/* Dynamic Tech Background */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
        <div className="absolute inset-0 bg-[radial-gradient(#4E4E6D_1px,transparent_1px)] [background-size:40px_40px]"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-bg-app via-transparent to-accent-blue/10"></div>
      </div>

      <div className="w-full max-w-[480px] z-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="bg-bg-card/80 backdrop-blur-xl rounded-3xl shadow-2xl p-8 sm:p-12 border border-white/5 relative overflow-hidden ring-1 ring-white/10">
          
          {/* Top Corner Glow */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-accent-blue/10 rounded-full blur-[80px] -mr-24 -mt-24 pointer-events-none"></div>

          {/* Header Section */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent-blue/10 text-accent-blue mb-6 border border-accent-blue/20 shadow-[0_0_30px_rgba(108,159,246,0.15)] group hover:scale-105 transition-transform duration-300">
               <Icons.Logo className="w-8 h-8 group-hover:rotate-12 transition-transform" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-text-primary tracking-tighter mb-2">
              {title}
            </h1>
            <p className="text-text-secondary text-sm sm:text-base font-medium">
              {subtitle}
            </p>
          </div>

          {/* Content */}
          {children}

          {/* Footer */}
          <div className="mt-10 pt-8 border-t border-primary-medium/50 text-center">
              <p className="text-xs text-text-disabled font-medium">
                  ChallengeX secure verification system v1.0
              </p>
          </div>
        </div>

        {/* Outer Links */}
        <div className="mt-6 flex justify-center gap-6">
           <a href="#" className="text-xs font-bold text-text-disabled hover:text-accent-blue transition-colors">Privacy Policy</a>
           <a href="#" className="text-xs font-bold text-text-disabled hover:text-accent-blue transition-colors">Terms of Service</a>
           <a href="#" className="text-xs font-bold text-text-disabled hover:text-accent-blue transition-colors">Support</a>
        </div>
      </div>
    </div>
  );
};
