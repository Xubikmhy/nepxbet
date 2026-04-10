'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Eye, EyeOff, Loader2 } from 'lucide-react';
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

// ─── LoginForm (key-remounted for state reset) ───────────────────────────────

function LoginForm({ onClose }: { onClose: () => void }) {
  const openRegister = useUIStore((s) => s.openRegister);
  const addToast = useUIStore((s) => s.addToast);
  const login = useUserStore((s) => s.login);

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string; general?: string }>({});

  const validate = useCallback(() => {
    const newErrors: typeof errors = {};
    if (!usernameOrEmail.trim()) {
      newErrors.username = 'Username or email is required';
    }
    if (!password.trim()) {
      newErrors.password = 'Password is required';
    } else if (password.length < 4) {
      newErrors.password = 'Password must be at least 4 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [usernameOrEmail, password, errors]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setIsLoading(true);
    setErrors({});

    const result = await login(usernameOrEmail.trim(), password);

    setIsLoading(false);

    if (result.success) {
      onClose();
      addToast({ type: 'success', title: 'Welcome back!', message: `Signed in as ${usernameOrEmail.trim()}` });
    } else {
      setErrors({ general: result.error });
    }
  }, [validate, login, usernameOrEmail, password, onClose, addToast]);

  const handleSwitchToRegister = useCallback(() => {
    onClose();
    setTimeout(openRegister, 200);
  }, [onClose, openRegister]);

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

      {/* Content */}
      <div className="px-6 pb-8 pt-2">
        {/* Title */}
        <h2 className="text-lg font-bold text-white">Sign In</h2>
        <p className="text-sm text-[#8B949E] mt-1">Welcome back to Nepxbet</p>

        {/* General Error */}
        {errors.general && (
          <div className="mt-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-xs text-red-400">{errors.general}</p>
          </div>
        )}

        {/* Form Fields */}
        <div className="mt-5 space-y-4">
          {/* Username or Email */}
          <div>
            <label className="block text-xs font-medium text-[#8B949E] mb-1.5">
              Username or Email
            </label>
            <input
              type="text"
              value={usernameOrEmail}
              onChange={(e) => {
                setUsernameOrEmail(e.target.value);
                if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }));
                if (errors.general) setErrors((prev) => ({ ...prev, general: undefined }));
              }}
              placeholder="Enter your username or email"
              autoComplete="username"
              className="w-full h-11 px-3.5 rounded-lg text-sm text-white placeholder-[#6E7681] transition-all outline-none"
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

          {/* Password */}
          <div>
            <label className="block text-xs font-medium text-[#8B949E] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  if (errors.general) setErrors((prev) => ({ ...prev, general: undefined }));
                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full h-11 px-3.5 pr-10 rounded-lg text-sm text-white placeholder-[#6E7681] transition-all outline-none"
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
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6E7681] hover:text-white transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-400">{errors.password}</p>
            )}
          </div>

          {/* Forgot Password */}
          <div className="flex justify-end">
            <button className="text-xs text-[#1C6FBF] hover:text-[#1C6FBF]/80 transition-colors">
              Forgot Password?
            </button>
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
              Signing In...
            </>
          ) : (
            'Sign In'
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 mt-6">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-xs text-[#6E7681]">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Register Link */}
        <p className="text-center text-sm text-[#8B949E] mt-4">
          Don&apos;t have an account?{' '}
          <button
            onClick={handleSwitchToRegister}
            className="text-[#1C6FBF] font-semibold hover:text-[#1C6FBF]/80 transition-colors"
          >
            Register
          </button>
        </p>
      </div>
    </>
  );
}

// ─── LoginModal Component ───────────────────────────────────────────────────

export default function LoginModal() {
  const isLoginOpen = useUIStore((s) => s.isLoginOpen);
  const closeLogin = useUIStore((s) => s.closeLogin);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeLogin();
    },
    [closeLogin]
  );

  return (
    <AnimatePresence>
      {isLoginOpen && (
        <div
          className="fixed inset-0"
          style={{ zIndex: Z_INDEX.modal }}
        >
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
            style={{ maxWidth: '28rem', background: '#161B22' }}
            role="dialog"
            aria-modal="true"
            aria-label="Sign In"
          >
            <LoginForm key="login-form" onClose={closeLogin} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
