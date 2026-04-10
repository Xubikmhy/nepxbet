'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Eye, EyeOff, Loader2, Check, CheckCircle2 } from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';

// ─── Animation Variants ──────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const drawerVariants = {
  hidden: { y: '100%' },
  visible: {
    y: 0,
    transition: {
      type: 'spring',
      ...SPRING_CONFIGS.smooth,
      damping: 30,
      stiffness: 300,
    },
  },
  exit: {
    y: '100%',
    transition: {
      duration: ANIMATION_TIMING.betslipClose / 1000,
      ease: [0.32, 0.72, 0, 1],
    },
  },
};

// ─── Password Strength ──────────────────────────────────────────────────────

function getPasswordStrength(password: string): { level: number; label: string; color: string } {
  if (!password) return { level: 0, label: '', color: '' };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { level: 1, label: 'Weak', color: '#EF4444' };
  if (score <= 3) return { level: 2, label: 'Medium', color: '#EAB308' };
  return { level: 3, label: 'Strong', color: '#22C55E' };
}

// ─── Input Styles Helper ─────────────────────────────────────────────────────

function getInputStyle(hasError: boolean): React.CSSProperties {
  return {
    background: '#0D1117',
    border: `1px solid ${hasError ? '#EF4444' : 'rgba(255,255,255,0.1)'}`,
  };
}

function handleFocus(e: React.FocusEvent<HTMLInputElement>, hasError: boolean) {
  if (!hasError) {
    e.target.style.borderColor = '#1C6FBF';
    e.target.style.boxShadow = '0 0 0 2px rgba(28, 111, 191, 0.3)';
  }
}

function handleBlur(e: React.FocusEvent<HTMLInputElement>, hasError: boolean) {
  e.target.style.borderColor = hasError ? '#EF4444' : 'rgba(255,255,255,0.1)';
  e.target.style.boxShadow = 'none';
}

const inputClassName =
  'w-full h-11 px-3.5 rounded-lg text-sm text-white placeholder-[#64748B] transition-all outline-none';

// ─── RegisterForm (key-remounted for state reset) ───────────────────────────

function RegisterForm({ onClose }: { onClose: () => void }) {
  const openLogin = useUIStore((s) => s.openLogin);
  const addToast = useUIStore((s) => s.addToast);
  const register = useUserStore((s) => s.register);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const validate = useCallback(() => {
    const newErrors: Record<string, string | undefined> = {};

    if (!username.trim()) {
      newErrors.username = 'Username is required';
    } else if (username.trim().length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!agreedToTerms) {
      newErrors.terms = 'You must agree to the Terms & Conditions';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [username, email, password, confirmPassword, agreedToTerms]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setIsLoading(true);
    setErrors({});

    const result = await register(username.trim(), email.trim(), password);

    setIsLoading(false);

    if (result.success) {
      onClose();
      addToast({
        type: 'success',
        title: 'Account Created!',
        message: `Welcome to Nepxbet, ${username.trim()}! You've received ₹1,000 starting bonus.`,
      });
    } else {
      setErrors({ general: result.error });
    }
  }, [validate, register, username, email, password, onClose, addToast]);

  const handleSwitchToLogin = useCallback(() => {
    onClose();
    setTimeout(openLogin, 200);
  }, [onClose, openLogin]);

  const clearError = (field: string) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (errors.general) setErrors((prev) => ({ ...prev, general: undefined }));
  };

  const handleSocialLogin = useCallback(
    (provider: string) => {
      addToast({ type: 'info', title: `${provider} sign up`, message: 'Coming soon!' });
    },
    [addToast]
  );

  return (
    <>
      {/* ─── Gradient Header with Logo ─────────────────────────── */}
      <div
        className="relative flex flex-col items-center pt-3 pb-5 px-6 flex-shrink-0 overflow-hidden"
        style={{ background: 'linear-gradient(180deg, #1C6FBF 0%, #165AA7 50%, #0F172A 100%)' }}
      >
        {/* Decorative circles */}
        <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-white/5" />
        <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-white/5" />

        {/* Drag Handle */}
        <div className="flex justify-center w-full mb-3 relative z-10">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-4 flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors btn-press z-10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Logo */}
        <div className="text-center relative z-10">
          <h1 className="text-2xl font-bold tracking-tight">
            <span className="text-white">NEPX</span>
            <span className="text-[#FFB800]">BET</span>
          </h1>
          <p className="text-sm text-white/70 mt-1">Create your account</p>
        </div>
      </div>

      {/* ─── Scrollable Content ────────────────────────────────── */}
      <div className="overflow-y-auto overscroll-contain px-6 pb-8 pt-2">
        {/* General Error */}
        {errors.general && (
          <div className="mt-2 px-3 py-2 rounded-lg bg-[#FF4444]/10 border border-[#FF4444]/20">
            <p className="text-xs text-[#FF4444]">{errors.general}</p>
          </div>
        )}

        {/* Form Fields */}
        <div className="mt-4 space-y-4">
          {/* Username */}
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => { setUsername(e.target.value); clearError('username'); }}
              placeholder="Choose a username"
              autoComplete="username"
              className={inputClassName}
              style={getInputStyle(!!errors.username)}
              onFocus={(e) => handleFocus(e, !!errors.username)}
              onBlur={(e) => handleBlur(e, !!errors.username)}
            />
            {errors.username && (
              <p className="mt-1 text-xs text-[#FF4444]">{errors.username}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearError('email'); }}
              placeholder="Enter your email"
              autoComplete="email"
              className={inputClassName}
              style={getInputStyle(!!errors.email)}
              onFocus={(e) => handleFocus(e, !!errors.email)}
              onBlur={(e) => handleBlur(e, !!errors.email)}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-[#FF4444]">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); clearError('password'); }}
                placeholder="Create a password"
                autoComplete="new-password"
                className={`${inputClassName} pr-10`}
                style={getInputStyle(!!errors.password)}
                onFocus={(e) => handleFocus(e, !!errors.password)}
                onBlur={(e) => handleBlur(e, !!errors.password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-white transition-colors btn-press"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-[#FF4444]">{errors.password}</p>
            )}

            {/* Password Strength Indicator */}
            {password.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1.5">
                  {[1, 2, 3].map((level) => (
                    <div
                      key={level}
                      className="h-1 flex-1 rounded-full transition-all duration-300"
                      style={{
                        background: strength.level >= level ? strength.color : 'rgba(255,255,255,0.1)',
                      }}
                    />
                  ))}
                </div>
                <p
                  className="mt-1 text-[10px] font-medium transition-colors"
                  style={{ color: strength.color }}
                >
                  {strength.label}
                </p>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); clearError('confirmPassword'); }}
                placeholder="Confirm your password"
                autoComplete="new-password"
                className={`${inputClassName} pr-10`}
                style={getInputStyle(!!errors.confirmPassword)}
                onFocus={(e) => handleFocus(e, !!errors.confirmPassword)}
                onBlur={(e) => handleBlur(e, !!errors.confirmPassword)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-white transition-colors btn-press"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-[#FF4444]">{errors.confirmPassword}</p>
            )}
            {/* Match indicator */}
            {confirmPassword.length > 0 && password === confirmPassword && !errors.confirmPassword && (
              <p className="mt-1 text-xs text-[#22C55E] flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Passwords match
              </p>
            )}
          </div>

          {/* Terms Checkbox */}
          <div>
            <button
              type="button"
              className="flex items-start gap-2.5 w-full text-left btn-press"
              onClick={() => { setAgreedToTerms(!agreedToTerms); clearError('terms'); }}
            >
              <div
                className="flex-shrink-0 mt-0.5 flex items-center justify-center rounded transition-all"
                style={{
                  width: 18,
                  height: 18,
                  background: agreedToTerms ? '#1C6FBF' : '#0D1117',
                  border: `1px solid ${errors.terms ? '#EF4444' : agreedToTerms ? '#1C6FBF' : 'rgba(255,255,255,0.15)'}`,
                }}
              >
                {agreedToTerms && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
              </div>
              <span className="text-xs text-[#94A3B8] leading-relaxed">
                I agree to the{' '}
                <span className="text-[#1C6FBF]">Terms &amp; Conditions</span>
                {' '}and{' '}
                <span className="text-[#1C6FBF]">Privacy Policy</span>
              </span>
            </button>
            {errors.terms && (
              <p className="mt-1 text-xs text-[#FF4444] ml-7">{errors.terms}</p>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none shadow-lg btn-press"
          style={{ background: 'linear-gradient(135deg, #1C6FBF, #165AA7)' }}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating Account...
            </>
          ) : (
            'Create Account'
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 mt-6">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-xs text-[#64748B]">or continue with</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Social Login Buttons */}
        <div className="flex gap-3 mt-4">
          {/* Google */}
          <button
            type="button"
            onClick={() => handleSocialLogin('Google')}
            className="flex-1 h-11 rounded-lg bg-white/5 border border-white/10 text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-white/10 transition-colors btn-press"
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Google
          </button>

          {/* Apple */}
          <button
            type="button"
            onClick={() => handleSocialLogin('Apple')}
            className="flex-1 h-11 rounded-lg bg-white/5 border border-white/10 text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-white/10 transition-colors btn-press"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
            </svg>
            Apple
          </button>
        </div>

        {/* Login Link */}
        <p className="text-center text-sm text-[#94A3B8] mt-5">
          Already have an account?{' '}
          <button
            onClick={handleSwitchToLogin}
            className="text-[#1C6FBF] font-semibold hover:text-[#1C6FBF]/80 transition-colors btn-press"
          >
            Sign In
          </button>
        </p>
      </div>
    </>
  );
}

// ─── RegisterModal Component ────────────────────────────────────────────────

export default function RegisterModal() {
  const isRegisterOpen = useUIStore((s) => s.isRegisterOpen);
  const closeRegister = useUIStore((s) => s.closeRegister);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeRegister();
    },
    [closeRegister]
  );

  return (
    <AnimatePresence>
      {isRegisterOpen && (
        <div className="fixed inset-0" style={{ zIndex: Z_INDEX.modal }}>
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: ANIMATION_TIMING.betslipOpen / 1000 }}
            className="absolute inset-0 bg-black/70"
            onClick={handleBackdropClick}
            aria-hidden="true"
          />

          {/* Modal Card */}
          <motion.div
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-0 left-0 right-0 flex flex-col rounded-t-2xl mx-auto"
            style={{ maxWidth: '28rem', background: '#0F172A' }}
            role="dialog"
            aria-modal="true"
            aria-label="Create Account"
          >
            <RegisterForm key="register-form" onClose={closeRegister} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
