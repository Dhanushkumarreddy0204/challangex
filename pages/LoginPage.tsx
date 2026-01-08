
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthLayout } from '../components/AuthLayout';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { authService, ADMIN_EMAILS } from '../services/authService';
import { UserRole } from '../types';
import { Icons } from '../components/ui/Icons';

// Validation Schema
const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(8, 'Required (Min 8 chars)'),
  rememberMe: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

const LoginPage: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isShake, setIsShake] = useState(false);
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);

  const successMessage = location.state?.message;

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated && user) {
        const target = user.role === UserRole.ADMIN ? '/admin/dashboard' : '/student/dashboard';
        navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const {
    register,
    handleSubmit,
    setFocus,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const emailValue = watch('email');
  const passwordValue = watch('password');
  
  // Check against the shared list of admins
  const isAdminEmail = emailValue && ADMIN_EMAILS.some(admin => admin.toLowerCase() === emailValue.toLowerCase());

  const onSubmit = async (data: LoginFormData) => {
    setServerError(null);
    try {
      await login(data.email, data.password);
    } catch (err: any) {
      // Capture the full error message
      const msg = err.message || "Authentication failed.";
      setServerError(msg);
      setIsShake(true);
      setTimeout(() => setIsShake(false), 500);
      setFocus(msg.toLowerCase().includes('password') ? 'password' : 'email');
    }
  };

  const handleCreateAdmin = async () => {
    if (!emailValue || !passwordValue) return;
    setIsCreatingAdmin(true);
    setServerError(null);
    try {
      // Create a nice display name from the email (e.g. "jaanu" -> "Jaanu")
      const namePart = emailValue.split('@')[0];
      const displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
      
      // Register (ignoring adminCode for Super Admins)
      await authService.register(displayName, emailValue, passwordValue);
      // Auto-login
      await login(emailValue, passwordValue);
    } catch (error: any) {
      setServerError(error.message);
      setIsShake(true);
      setTimeout(() => setIsShake(false), 500);
    } finally {
      setIsCreatingAdmin(false);
    }
  };

  // Determine if we should show the "Initialize Admin" button
  // Checks if: 1. It is a known admin email 2. The error indicates account missing or bad credentials (which happens if it doesn't exist yet)
  const showInitAdmin = isAdminEmail && serverError && (
      serverError.includes('not found') || 
      serverError.includes('invalid-credential') || 
      serverError.includes('Admin account')
  );

  return (
    <AuthLayout 
      title="Welcome Back" 
      subtitle="Sign in to your learner portal"
    >
      <div className={`${isShake ? 'animate-shake' : ''} space-y-6`}>
        
        {/* Alerts Section */}
        {successMessage && !serverError && (
          <div className="p-4 rounded-xl bg-status-success/10 border border-status-success/20 flex items-center gap-3 animate-in fade-in zoom-in duration-300">
             <div className="w-8 h-8 rounded-full bg-status-success/20 flex items-center justify-center shrink-0">
                <Icons.Zap className="w-4 h-4 text-status-success" />
             </div>
             <p className="text-sm font-bold text-status-success">{successMessage}</p>
          </div>
        )}

        {serverError && (
          <div className="p-4 rounded-xl bg-status-danger/10 border border-status-danger/20 flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
             <div className="w-8 h-8 rounded-full bg-status-danger/20 flex items-center justify-center shrink-0 mt-0.5">
                <Icons.X className="w-4 h-4 text-status-danger" />
             </div>
             <div className="flex-1">
                <p className="text-sm font-bold text-status-danger">{serverError}</p>
                
                {/* Admin Initialization Trigger */}
                {showInitAdmin && (
                   <button 
                     type="button"
                     onClick={handleCreateAdmin} 
                     disabled={isCreatingAdmin}
                     className="mt-3 w-full py-2 bg-status-danger text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 shadow-lg shadow-red-500/20"
                   >
                     {isCreatingAdmin ? 'Initializing System...' : 'Initialize System Admin'}
                   </button>
                )}
             </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            id="email"
            type="email"
            label="E-Mail Address"
            placeholder="developer@challengex.com"
            autoComplete="email"
            icon={<Icons.User className="w-4 h-4" />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            label="Access Token / Password"
            placeholder="••••••••"
            autoComplete="current-password"
            icon={<Icons.Lock className="w-4 h-4" />}
            error={errors.password?.message}
            {...register('password')}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-text-disabled hover:text-accent-blue transition-colors focus:outline-none p-2"
              >
                {showPassword ? <Icons.X className="w-4 h-4" /> : <Icons.Zap className="w-4 h-4" />}
              </button>
            }
          />

          <div className="flex items-center justify-between px-1">
            <label className="flex items-center gap-2 cursor-pointer group">
              <div className="relative flex items-center">
                <input
                    type="checkbox"
                    className="peer sr-only"
                    {...register('rememberMe')}
                />
                <div className="w-5 h-5 border-2 border-primary-medium rounded-md bg-bg-app peer-checked:bg-accent-blue peer-checked:border-accent-blue transition-all"></div>
                <Icons.Zap className="w-3 h-3 text-white absolute left-1 opacity-0 peer-checked:opacity-100 transition-opacity" />
              </div>
              <span className="text-xs font-bold text-text-secondary group-hover:text-text-primary transition-colors">Keep me signed in</span>
            </label>
            <button type="button" className="text-xs font-bold text-accent-blue hover:underline">Reset Password</button>
          </div>

          <Button 
            type="submit" 
            isLoading={isSubmitting}
            className="h-14 mt-4 shadow-blue-500/20"
          >
            Authenticate Account
          </Button>
        </form>

        <div className="pt-4 text-center">
           <p className="text-sm text-text-secondary font-medium">
             First time here?{' '}
             <Link 
               to="/auth/register" 
               className="text-accent-blue font-bold hover:underline underline-offset-4"
             >
               Create Identity
             </Link>
           </p>
        </div>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
