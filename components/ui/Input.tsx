import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ 
  label, 
  error, 
  icon, 
  rightElement, 
  className = '', 
  id,
  ...props 
}, ref) => {
  return (
    <div className="w-full space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-text-secondary ml-1">
        {label}
      </label>
      <div className="relative group">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-disabled group-focus-within:text-accent-blue transition-colors">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={`
            w-full bg-bg-input border rounded-xl py-3.5 text-sm font-medium text-text-primary placeholder-text-disabled
            transition-all duration-200
            focus:ring-2 focus:ring-accent-blue focus:border-accent-blue focus:outline-none focus:ring-offset-2 focus:ring-offset-bg-app
            disabled:bg-bg-app disabled:text-text-disabled disabled:cursor-not-allowed
            ${icon ? 'pl-11' : 'pl-4'}
            ${rightElement ? 'pr-12' : 'pr-4'}
            ${error ? 'border-status-danger focus:ring-status-danger' : 'border-primary-medium hover:border-primary-accent'}
            ${className}
          `}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-status-danger ml-1 flex items-center gap-1 animate-[fadeIn_0.2s_ease-in-out]">
           <span className="inline-block w-1 h-1 rounded-full bg-status-danger"></span>
           {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';