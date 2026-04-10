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

  return (
    <>
      {/* Drag Handle */}
      <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
        <div className="w-10 h-1 rounded-full bg-white/20" />
      </div>

      {/* Close button */}
      <div className="flex justify-end px-4 pb-1 flex-shrink-0">
        <button
          onClick={onClose}
          className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="overflow-y-auto overscroll-contain px-6 pb-8 pt-2 max-h-[85vh]">
        {/* Title */}
        <h2 className="text-lg font-bold text-white">Create Account</h2>
        <p className="text-sm text-[#94A3B8] mt-1">Join Nepxbet and start betting today</p>

        {/* General Error */}
        {errors.general && (
          <div className="mt-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-xs text-red-400">{errors.general}</p>
          </div>
        )}

        {/* Form Fields */}
        <div className="mt-5 space-y-4">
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
              className="w-full h-11 px-3.5 rounded-lg text-sm text-white placeholder-[#64748B] transition-all outline-none"
              style={{
                background: '#0D1117',
                border: `1px solid ${errors.username ? '#EF4444' : 'rgba(255,255,255,0.1)'}`,
              }}
              onFocus={(e) => {
                if (!errors.username) {
                  e.target.style.borderColor = '#1C6FBF';
                  e.target.style.boxShadow = '0 0 0 3px rgba(28,111,191,0.3)';
                }
              }}
              onBlur={(e) => {
                e.target.style.borderColor = errors.username ? '#EF4444' : 'rgba(255,255,255,0.1)';
                e.target.style.boxShadow = 'none';
              }}
            />
            {errors.username && (
              <p className="mt-1 text-xs text-red-400">{errors.username}</p>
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
              className="w-full h-11 px-3.5 rounded-lg text-sm text-white placeholder-[#64748B] transition-all outline-none"
              style={{
                background: '#0D1117',
                border: `1px solid ${errors.email ? '#EF4444' : 'rgba(255,255,255,0.1)'}`,
              }}
              onFocus={(e) => {
                if (!errors.email) {
                  e.target.style.borderColor = '#1C6FBF';
                  e.target.style.boxShadow = '0 0 0 3px rgba(28,111,191,0.3)';
                }
              }}
              onBlur={(e) => {
                e.target.style.borderColor = errors.email ? '#EF4444' : 'rgba(255,255,255,0.1)';
                e.target.style.boxShadow = 'none';
              }}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-400">{errors.email}</p>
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
                className="w-full h-11 px-3.5 pr-10 rounded-lg text-sm text-white placeholder-[#64748B] transition-all outline-none"
                style={{
                  background: '#0D1117',
                  border: `1px solid ${errors.password ? '#EF4444' : 'rgba(255,255,255,0.1)'}`,
                }}
                onFocus={(e) => {
                  if (!errors.password) {
                    e.target.style.borderColor = '#1C6FBF';
                    e.target.style.boxShadow = '0 0 0 3px rgba(28,111,191,0.3)';
                  }
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = errors.password ? '#EF4444' : 'rgba(255,255,255,0.1)';
                  e.target.style.boxShadow = 'none';
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-white transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-400">{errors.password}</p>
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
                className="w-full h-11 px-3.5 pr-10 rounded-lg text-sm text-white placeholder-[#64748B] transition-all outline-none"
                style={{
                  background: '#0D1117',
                  border: `1px solid ${errors.confirmPassword ? '#EF4444' : 'rgba(255,255,255,0.1)'}`,
                }}
                onFocus={(e) => {
                  if (!errors.confirmPassword) {
                    e.target.style.borderColor = '#1C6FBF';
                    e.target.style.boxShadow = '0 0 0 3px rgba(28,111,191,0.3)';
                  }
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = errors.confirmPassword ? '#EF4444' : 'rgba(255,255,255,0.1)';
                  e.target.style.boxShadow = 'none';
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-white transition-colors"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
            )}
            {/* Match indicator */}
            {confirmPassword.length > 0 && password === confirmPassword && !errors.confirmPassword && (
              <p className="mt-1 text-xs text-green-400 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Passwords match
              </p>
            )}
          </div>

          {/* Terms Checkbox */}
          <div>
            <button
              type="button"
              className="flex items-start gap-2.5 w-full text-left"
              onClick={() => { setAgreedToTerms(!agreedToTerms); clearError('terms'); }}
            >
              <div
                className="flex-shrink-0 mt-0.5 flex items-center justify-center rounded transition-all"
                style={{
                  width: 18,
                  height: 18,
                  background: agreedToTerms ? '#1C6FBF' : '#0D1117',
                  border: `1px solid ${errors.terms ? '#EF4444' : agreedToTerms ? '#1C6FBF' : 'rgba(255,255,255,0.1)'}`,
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
              <p className="mt-1 text-xs text-red-400 ml-7">{errors.terms}</p>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
          style={{ background: '#1C6FBF' }}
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
          <span className="text-xs text-[#64748B]">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Login Link */}
        <p className="text-center text-sm text-[#94A3B8] mt-4">
          Already have an account?{' '}
          <button
            onClick={handleSwitchToLogin}
            className="text-[#1C6FBF] font-semibold hover:text-[#1C6FBF]/80 transition-colors"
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
            style={{ maxWidth: '28rem', background: '#1E293B' }}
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
