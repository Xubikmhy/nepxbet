'use client';

import { useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  Settings,
  LogOut,
  Trophy,
  TrendingUp,
  TrendingDown,
  User as UserIcon,
  Mail,
  Calendar,
  Radio,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';

// ─── Animation Variants ──────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const sheetVariants = {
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

// ─── AccountSheet Component ─────────────────────────────────────────────────

export default function AccountSheet() {
  const isAccountSheetOpen = useUIStore((s) => s.isAccountSheetOpen);
  const closeAccountSheet = useUIStore((s) => s.closeAccountSheet);
  const openDepositModal = useUIStore((s) => s.openDepositModal);
  const openWithdrawModal = useUIStore((s) => s.openWithdrawModal);
  const addToast = useUIStore((s) => s.addToast);

  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const username = useUserStore((s) => s.username);
  const email = useUserStore((s) => s.email);
  const balance = useUserStore((s) => s.balance);
  const betStats = useUserStore((s) => s.betStats);
  const logout = useUserStore((s) => s.logout);
  const withdraw = useUserStore((s) => s.withdraw);

  const isSimulatingLive = useUIStore((s) => s.isSimulatingLive);
  const setSimulatingLive = useUIStore((s) => s.setSimulatingLive);

  // Lock body scroll when open
  useEffect(() => {
    if (isAccountSheetOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isAccountSheetOpen]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeAccountSheet();
    },
    [closeAccountSheet]
  );

  const handleDeposit = useCallback(() => {
    closeAccountSheet();
    setTimeout(openDepositModal, 200);
  }, [closeAccountSheet, openDepositModal]);

  const handleWithdraw = useCallback(() => {
    closeAccountSheet();
    setTimeout(openWithdrawModal, 200);
  }, [closeAccountSheet, openWithdrawModal]);

  const handleSettings = useCallback(() => {
    closeAccountSheet();
    addToast({ type: 'info', title: 'Settings', message: 'Settings page coming soon!' });
  }, [closeAccountSheet, addToast]);

  const handleLogout = useCallback(() => {
    closeAccountSheet();
    logout();
    addToast({ type: 'success', title: 'Logged Out', message: 'You have been signed out' });
  }, [closeAccountSheet, logout, addToast]);

  const winRate = betStats.totalBets > 0
    ? ((betStats.won / betStats.totalBets) * 100).toFixed(1)
    : '0.0';

  return (
    <AnimatePresence>
      {isAccountSheetOpen && isAuthenticated && (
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

          {/* Sheet */}
          <motion.div
            variants={sheetVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-0 left-0 right-0 flex flex-col rounded-t-2xl mx-auto"
            style={{ maxWidth: '28rem', background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
            role="dialog"
            aria-modal="true"
            aria-label="Account"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Close button */}
            <div className="flex justify-end px-4 pb-1 flex-shrink-0">
              <button
                onClick={closeAccountSheet}
                className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto overscroll-contain px-6 pb-8 pt-2 max-h-[85vh]">
              {/* User Profile Section */}
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(28,111,191,0.15)' }}
                >
                  <UserIcon className="h-7 w-7" style={{ color: '#1C6FBF' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-white truncate">{username}</h2>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Mail className="h-3 w-3 text-[#64748B]" />
                    <p className="text-xs text-[#94A3B8] truncate">{email}</p>
                  </div>
                </div>
              </div>

              {/* Balance Card */}
              <div
                className="mt-5 rounded-xl p-4"
                style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Wallet className="h-4 w-4 text-[#94A3B8]" />
                  <span className="text-xs text-[#94A3B8]">Total Balance</span>
                </div>
                <p className="text-2xl font-bold text-white tabular-nums">{formatCurrency(balance)}</p>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <button
                  onClick={handleDeposit}
                  className="h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all active:scale-[0.97]"
                  style={{
                    background: 'rgba(28,111,191,0.1)',
                    border: '1px solid rgba(28,111,191,0.3)',
                    color: '#1C6FBF',
                  }}
                >
                  <ArrowDownToLine className="h-4 w-4" />
                  Deposit
                </button>
                <button
                  onClick={handleWithdraw}
                  className="h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all active:scale-[0.97]"
                  style={{
                    background: 'rgba(28,111,191,0.1)',
                    border: '1px solid rgba(28,111,191,0.3)',
                    color: '#1C6FBF',
                  }}
                >
                  <ArrowUpFromLine className="h-4 w-4" />
                  Withdraw
                </button>
              </div>

              {/* Bet Statistics */}
              <div className="mt-5">
                <div className="flex items-center gap-2 mb-3">
                  <Trophy className="h-4 w-4 text-[#94A3B8]" />
                  <p className="text-sm font-semibold text-white">Bet Statistics</p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {/* Total Bets */}
                  <div
                    className="rounded-xl p-3 text-center"
                    style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <p className="text-lg font-bold text-white tabular-nums">{betStats.totalBets}</p>
                    <p className="text-[10px] text-[#64748B] mt-0.5">Total Bets</p>
                  </div>

                  {/* Won */}
                  <div
                    className="rounded-xl p-3 text-center"
                    style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <TrendingUp className="h-3 w-3 text-green-400" />
                      <p className="text-lg font-bold text-green-400 tabular-nums">{betStats.won}</p>
                    </div>
                    <p className="text-[10px] text-[#64748B] mt-0.5">Won</p>
                  </div>

                  {/* Lost */}
                  <div
                    className="rounded-xl p-3 text-center"
                    style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <TrendingDown className="h-3 w-3 text-red-400" />
                      <p className="text-lg font-bold text-red-400 tabular-nums">{betStats.lost}</p>
                    </div>
                    <p className="text-[10px] text-[#64748B] mt-0.5">Lost</p>
                  </div>
                </div>

                {/* Additional Stats Row */}
                <div
                  className="mt-2 rounded-xl p-3 grid grid-cols-2 gap-4"
                  style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <div>
                    <p className="text-[10px] text-[#64748B]">Win Rate</p>
                    <p className="text-sm font-semibold text-white tabular-nums">{winRate}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#64748B]">Total Staked</p>
                    <p className="text-sm font-semibold text-white tabular-nums">{formatCurrency(betStats.totalStaked)}</p>
                  </div>
                </div>
              </div>

              {/* Settings & Preferences */}
              <div className="mt-5">
                <div className="flex items-center gap-2 mb-3">
                  <Settings className="h-4 w-4 text-[#94A3B8]" />
                  <p className="text-sm font-semibold text-white">Settings & Preferences</p>
                </div>

                {/* Simulate Live Toggle */}
                <div
                  className="rounded-xl p-4"
                  style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: isSimulatingLive ? 'rgba(239,68,68,0.15)' : 'rgba(28,111,191,0.1)' }}
                      >
                        <Radio
                          className="h-4 w-4"
                          style={{ color: isSimulatingLive ? '#EF4444' : '#64748B' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white">Simulate Live Updates</p>
                        <p className="text-[10px] text-[#64748B] mt-0.5">
                          Auto-update scores, odds & minutes every 10s
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={isSimulatingLive}
                      onCheckedChange={setSimulatingLive}
                      aria-label="Toggle live simulation"
                      className="data-[state=checked]:bg-red-500 flex-shrink-0"
                    />
                  </div>

                  {isSimulatingLive && (
                    <div className="mt-3 pt-3 flex items-center gap-2" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <p className="text-[10px] text-red-400">Simulation active — live matches are being updated</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Account Actions */}
              <div className="mt-5 space-y-2">
                <button
                  onClick={handleSettings}
                  className="w-full h-11 rounded-xl flex items-center gap-3 px-4 text-sm font-medium text-[#94A3B8] hover:text-white hover:bg-white/5 transition-all"
                  style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full h-11 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all active:scale-[0.97]"
                  style={{
                    background: 'transparent',
                    border: '1px solid #EF4444',
                    color: '#EF4444',
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
