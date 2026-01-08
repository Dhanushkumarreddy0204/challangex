
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthLayout } from '../components/AuthLayout';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { authService } from '../services/authService';
import { Icons } from '../components/ui/Icons';

// Icons
const UserIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
);
const MailIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
);
const LockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
);
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const EyeOffIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" x2="22" y1="2" y2="22" />
  </svg>
);

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
  adminCode: z.string().length(4, 'Admin code must be exactly 4 digits').regex(/^\d+$/, 'Must be numbers only')
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormData = z.infer<typeof registerSchema>;

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    setServerError(null);
    try {
      await authService.register(data.name, data.email, data.password, data.adminCode);
      // Navigate to login with a success message
      navigate('/auth/login', { state: { message: 'Account created successfully! Please sign in.' } });
    } catch (err: any) {
      setServerError(err.message || "Failed to create account. Please try again.");
    }
  };

  return (
    <AuthLayout 
      title="Create an account" 
      subtitle="Join ChallengeX to start your journey"
    >
      {serverError && (
          <div className="mb-6 p-4 rounded-lg bg-status-danger/10 border border-status-danger/20 text-sm text-status-danger flex items-center gap-2">
             <Icons.X className="w-5 h-5 shrink-0" />
             {serverError}
          </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          id="name"
          label="Full Name"
          placeholder="John Doe"
          icon={<UserIcon />}
          error={errors.name?.message as string | undefined}
          {...register('name')}
        />
        <Input
          id="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          icon={<MailIcon />}
          error={errors.email?.message as string | undefined}
          {...register('email')}
        />
        
        <Input
          id="adminCode"
          label="Admin Code (4 Digits)"
          placeholder="e.g. 4831"
          maxLength={4}
          icon={<Icons.Lock className="w-4 h-4" />}
          error={errors.adminCode?.message as string | undefined}
          {...register('adminCode')}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            label="Password"
            placeholder="Min 8 chars"
            icon={<LockIcon />}
            error={errors.password?.message as string | undefined}
            {...register('password')}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-text-disabled hover:text-text-primary focus:outline-none p-1 rounded-md"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            }
          />
          <Input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            label="Confirm"
            placeholder="Repeat"
            icon={<LockIcon />}
            error={errors.confirmPassword?.message as string | undefined}
            {...register('confirmPassword')}
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="text-text-disabled hover:text-text-primary focus:outline-none p-1 rounded-md"
              >
                {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            }
          />
        </div>

        <Button type="submit" isLoading={isSubmitting} className="mt-6">
          Create Account
        </Button>
      </form>

      <div className="mt-6 text-center">
           <p className="text-sm text-text-secondary">
             Already have an account?{' '}
             <Link to="/auth/login" className="font-medium text-accent-blue hover:text-accent-blue/80 hover:underline">
               Sign in
             </Link>
           </p>
      </div>
    </AuthLayout>
  );
};

export default RegisterPage;
