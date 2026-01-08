import React from 'react';
import { Icons } from './Icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto outline-none focus:outline-none">
      <div 
        className="fixed inset-0 bg-primary-dark/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      <div className="relative w-full max-w-lg mx-auto my-6 z-50">
        <div className="relative flex flex-col w-full bg-bg-modal border border-primary-accent rounded-xl shadow-2xl outline-none focus:outline-none">
          {/* Header */}
          <div className="flex items-start justify-between p-5 border-b border-primary-medium rounded-t">
            <h3 className="text-xl font-semibold text-text-primary">
              {title}
            </h3>
            <button
              className="p-1 ml-auto bg-transparent border-0 text-text-secondary hover:text-white float-right text-3xl leading-none font-semibold outline-none focus:outline-none"
              onClick={onClose}
            >
              <Icons.X className="w-5 h-5" />
            </button>
          </div>
          {/* Body */}
          <div className="relative p-6 flex-auto text-text-primary">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};