'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  ArrowUpFromLine,
  Settings,
  LogOut,
  Trophy,
  TrendingUp,
  TrendingDown,
  User as UserIcon,
  Mail,
  Radio,
  Clock,
  ArrowDownCircle,
  ArrowUpCircle,
  Receipt,
  Trash2,
  ChevronRight,
  Shield,
  Info,
  Crown,
  Palette,
  Globe,
  Bell,
  Zap,
  Plus,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { useBettingStore } from '@/store/useBettingStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';
import type { Transaction } from '@/lib/localStorage';
import { findUserById, getTransactions } from '@/lib/localStorage';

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

function formatTimeAgo(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${diffDay}d ago`;
}

function getTransactionIcon(type: Transaction['type']) {
  switch (type) {
    case 'deposit':
      return <ArrowDownCircle className="h-4 w-4 text-green-400 flex-shrink-0" />;
    case 'withdraw':
      return <ArrowUpCircle className="h-4 w-4 text-red-400 flex-shrink-0" />;
    case 'win':
      return <ArrowDownCircle className="h-4 w-4 text-green-400 flex-shrink-0" />;
    case 'bet':
    default:
      return <Receipt className="h-4 w-4 text-[#1C6FBF] flex-shrink-0" />;
  }
}

function getTransactionAmount(type: Transaction['type'], amount: number) {
  switch (type) {
    case 'deposit':
    case 'win':
      return <span className="text-sm font-semibold text-green-400 tabular-nums">+{formatCurrency(amount)}</span>;
    case 'withdraw':
      return <span className="text-sm font-semibold text-red-400 tabular-nums">-{formatCurrency(amount)}</span>;
    case 'bet':
    default:
      return <span className="text-sm font-semibold text-[#1C6FBF] tabular-nums">{formatCurrency(amount)}</span>;
  }
}

// ─── AccountSheet Component ─────────────────────────────────────────────────

export default function AccountSheet() {
  const isAccountSheetOpen = useUIStore((s) => s.isAccountSheetOpen);
  const closeAccountSheet = useUIStore((s) => s.closeAccountSheet);
  const openDepositModal = useUIStore((s) => s.openDepositModal);
  const openWithdrawModal = useUIStore((s) => s.openWithdrawModal);
  const openTopUpRequest = useUIStore((s) => s.openTopUpRequest);
  const addToast = useUIStore((s) => s.addToast);

  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const username = useUserStore((s) => s.username);
  const email = useUserStore((s) => s.email);
  const balance = useUserStore((s) => s.balance);
  const betStats = useUserStore((s) => s.betStats);
  const role = useUserStore((s) => s.role);
  const parentId = useUserStore((s) => s.parentId);
  const logout = useUserStore((s) => s.logout);
  const isSimulatingLive = useUIStore((s) => s.isSimulatingLive);
  const setSimulatingLive = useUIStore((s) => s.setSimulatingLive);

  const recentTransactions = useUserStore((s) => s.recentTransactions);

  // Betting store for active bets
  const betHistory = useBettingStore((s) => s.betHistory);
  const loadBets = useBettingStore((s) => s.loadBets);

  const [activeTab, setActiveTab] = useState<'transactions' | 'settings'>('transactions');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // Load bet history when sheet opens
  useEffect(() => {
    if (isAccountSheetOpen && isAuthenticated) {
      loadBets();
    }
  }, [isAccountSheetOpen, isAuthenticated, loadBets]);

  // Animated balance counter
  const [displayBalance, setDisplayBalance] = useState(0);
  const prevBalanceRef = useRef(0);

  useEffect(() => {
    if (!isAccountSheetOpen) {
      setDisplayBalance(0);
      prevBalanceRef.current = 0;
      return;
    }
    const start = prevBalanceRef.current;
    const target = balance;
    if (start === target) return;
    const duration = 800;
    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayBalance(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        prevBalanceRef.current = target;
      }
    };
    requestAnimationFrame(animate);
  }, [isAccountSheetOpen, balance]);

  // Spending breakdown from all transactions
  const spendingBreakdown = useMemo(() => {
    const userId = useUserStore.getState().userId;
    if (!userId) return { totalDeposited: 0, totalWithdrawn: 0, totalWagered: 0, netPosition: 0 };
    const allTx = getTransactions(userId);
    const totalDeposited = allTx.filter((t) => t.type === 'deposit').reduce((sum, t) => sum + t.amount, 0);
    const totalWithdrawn = allTx.filter((t) => t.type === 'withdraw').reduce((sum, t) => sum + t.amount, 0);
    const totalWagered = allTx.filter((t) => t.type === 'bet').reduce((sum, t) => sum + t.amount, 0);
    const totalWon = allTx.filter((t) => t.type === 'win').reduce((sum, t) => sum + t.amount, 0);
    const netPosition = totalDeposited + totalWon - totalWithdrawn - totalWagered;
    return { totalDeposited, totalWithdrawn, totalWagered, netPosition };
  }, [recentTransactions]);

  // Active bets count
  const activeBetsCount = betHistory.filter((b) => b.status === 'pending').length;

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

  const handleTopUpRequest = useCallback(() => {
    closeAccountSheet();
    setTimeout(() => openTopUpRequest(), 200);
  }, [closeAccountSheet, openTopUpRequest]);

  // Resolve agent name for players
  const agentName = (() => {
    if (!parentId) return null;
    try {
      const agent = findUserById(parentId);
      return agent?.username ?? null;
    } catch {
      return null;
    }
  })();

  const handleLogout = useCallback(() => {
    closeAccountSheet();
    logout();
    addToast({ type: 'success', title: 'Logged Out', message: 'You have been signed out' });
  }, [closeAccountSheet, logout, addToast]);

  const handleClearData = useCallback(() => {
    localStorage.clear();
    window.location.reload();
  }, []);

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
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white truncate">{username}</h2>
                    {/* Role Badge */}
                    {role === 'SUPERADMIN' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                        <Shield className="h-3 w-3" />
                        SUPER ADMIN
                      </span>
                    )}
                    {role === 'AGENT' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/30">
                        <Crown className="h-3 w-3" />
                        AGENT
                      </span>
                    )}
                    {role === 'PLAYER' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#1C6FBF]/20 text-[#1C6FBF] border border-[#1C6FBF]/30">
                        <UserIcon className="h-3 w-3" />
                        PLAYER
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Mail className="h-3 w-3 text-[#64748B]" />
                    <p className="text-xs text-[#94A3B8] truncate">{email}</p>
                  </div>
                </div>
              </div>

              {/* Quick Balance */}
              <div
                className="mt-5 rounded-xl p-5 relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #0D1117 0%, #162032 100%)', border: '1px solid rgba(28,111,191,0.15)' }}
              >
                {/* Decorative glow */}
                <div className="absolute top-0 right-0 w-28 h-28 rounded-full opacity-[0.04]" style={{ background: '#1C6FBF', transform: 'translate(30%, -30%)' }} />

                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <Wallet className="h-4 w-4 text-[#94A3B8]" />
                    <span className="text-xs text-[#94A3B8]">Available Balance</span>
                  </div>
                  <p className="text-3xl font-bold text-white tabular-nums tracking-tight">{formatCurrency(displayBalance)}</p>

                  <div className={`grid gap-3 mt-4 ${parentId ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    <button
                      onClick={handleDeposit}
                      className="h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold text-white transition-all active:scale-[0.97]"
                      style={{ background: '#1C6FBF' }}
                    >
                      <Plus className="h-4 w-4" />
                      Add Funds
                    </button>
                    <button
                      onClick={handleWithdraw}
                      className="h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold transition-all active:scale-[0.97]"
                      style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#94A3B8' }}
                    >
                      <ArrowUpFromLine className="h-4 w-4" />
                      Withdraw
                    </button>
                    {parentId && (
                      <button
                        onClick={handleTopUpRequest}
                        className="h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold transition-all active:scale-[0.97]"
                        style={{ background: 'rgba(255,184,0,0.15)', border: '1px solid rgba(255,184,0,0.3)', color: '#FFB800' }}
                      >
                        <ArrowUpCircle className="h-4 w-4" />
                        Top-Up
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Agent Info (for players with assigned agent) */}
              {parentId && (
                <div
                  className="mt-3 rounded-xl px-4 py-3 flex items-center gap-3"
                  style={{ background: 'rgba(255,184,0,0.06)', border: '1px solid rgba(255,184,0,0.12)' }}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(255,184,0,0.15)' }}
                  >
                    <Info className="h-4 w-4" style={{ color: '#FFB800' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#FFB800]">Your Agent</p>
                    <p className="text-xs text-[#94A3B8] mt-0.5 truncate">
                      {agentName ? `Contact ${agentName} for top-ups` : 'Contact your agent for top-ups'}
                    </p>
                  </div>
                </div>
              )}

              {/* Active Bets Summary */}
              {activeBetsCount > 0 && (
                <div
                  className="mt-4 rounded-xl px-4 py-3 flex items-center gap-3"
                  style={{ background: 'rgba(28,111,191,0.08)', border: '1px solid rgba(28,111,191,0.2)' }}
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(28,111,191,0.15)' }}
                  >
                    <Zap className="h-4 w-4" style={{ color: '#1C6FBF' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white">{activeBetsCount} Active Bet{activeBetsCount !== 1 ? 's' : ''}</p>
                    <p className="text-[10px] text-[#64748B] mt-0.5">Waiting for results</p>
                  </div>
                  <div className="w-2 h-2 rounded-full bg-[#1C6FBF] animate-pulse" />
                </div>
              )}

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

              {/* Spending Breakdown */}
              <div className="mt-5">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="h-4 w-4 text-[#94A3B8]" />
                  <p className="text-sm font-semibold text-white">Spending Breakdown</p>
                </div>

                <div
                  className="rounded-xl p-4 space-y-3"
                  style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                >
                  {/* Total Deposited */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-400" />
                      <span className="text-sm text-[#94A3B8]">Total Deposited</span>
                    </div>
                    <span className="text-sm font-semibold text-green-400 tabular-nums">{formatCurrency(spendingBreakdown.totalDeposited)}</span>
                  </div>

                  {/* Total Withdrawn */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-400" />
                      <span className="text-sm text-[#94A3B8]">Total Withdrawn</span>
                    </div>
                    <span className="text-sm font-semibold text-red-400 tabular-nums">{formatCurrency(spendingBreakdown.totalWithdrawn)}</span>
                  </div>

                  {/* Total Wagered */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-[#FFB800]" />
                      <span className="text-sm text-[#94A3B8]">Total Wagered</span>
                    </div>
                    <span className="text-sm font-semibold text-[#FFB800] tabular-nums">{formatCurrency(spendingBreakdown.totalWagered)}</span>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-white/5" />

                  {/* Net Position */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${spendingBreakdown.netPosition >= 0 ? 'bg-green-400' : 'bg-red-400'}`} />
                      <span className="text-sm font-medium text-white">Net Position</span>
                    </div>
                    <span className={`text-sm font-bold tabular-nums ${spendingBreakdown.netPosition >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {spendingBreakdown.netPosition >= 0 ? '+' : ''}{formatCurrency(spendingBreakdown.netPosition)}
                    </span>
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

              {/* Tabbed Section: Transactions & Settings */}
              <div className="mt-5">
                <div className="border-t border-white/10 pt-5">
                  {/* Tab Bar */}
                  <div className="flex gap-2 p-1 rounded-lg bg-[#0D1117]/50">
                    <button
                      onClick={() => setActiveTab('transactions')}
                      className={`flex-1 flex items-center justify-center gap-2 h-10 rounded-lg text-sm font-medium transition-all ${
                        activeTab === 'transactions'
                          ? 'bg-[#1C6FBF] text-white'
                          : 'bg-transparent text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Transactions
                    </button>
                    <button
                      onClick={() => setActiveTab('settings')}
                      className={`flex-1 flex items-center justify-center gap-2 h-10 rounded-lg text-sm font-medium transition-all ${
                        activeTab === 'settings'
                          ? 'bg-[#1C6FBF] text-white'
                          : 'bg-transparent text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Settings
                    </button>
                  </div>

                  {/* Tab Content */}
                  <div className="mt-4">
                    <AnimatePresence mode="wait">
                      {activeTab === 'transactions' && (
                        <motion.div
                          key="transactions"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: ANIMATION_TIMING.fast / 1000 }}
                        >
                          {recentTransactions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 gap-2">
                              <Clock className="h-8 w-8 text-[#64748B]" />
                              <p className="text-sm text-[#64748B]">No transactions yet</p>
                            </div>
                          ) : (
                            <>
                              <div className="max-h-[300px] overflow-y-auto space-y-1.5 no-scrollbar">
                                {recentTransactions.map((tx) => (
                                  <div
                                    key={tx.id}
                                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#0D1117]/50 border border-white/5"
                                  >
                                    {getTransactionIcon(tx.type)}
                                    <span className="text-sm text-white truncate flex-1">{tx.description}</span>
                                    {getTransactionAmount(tx.type, tx.amount)}
                                    <span className="text-[10px] text-[#64748B] tabular-nums flex-shrink-0">{formatTimeAgo(tx.timestamp)}</span>
                                  </div>
                                ))}
                              </div>
                              <button
                                className="w-full mt-3 flex items-center justify-center gap-1 text-xs text-[#94A3B8] hover:text-white transition-colors py-2"
                              >
                                View All
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            </>
                          )}
                        </motion.div>
                      )}

                      {activeTab === 'settings' && (
                        <motion.div
                          key="settings"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: ANIMATION_TIMING.fast / 1000 }}
                          className="space-y-3"
                        >
                          {/* Theme */}
                          <div
                            className="rounded-xl p-4 flex items-center justify-between"
                            style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'rgba(28,111,191,0.1)' }}>
                                <Palette className="h-4 w-4" style={{ color: '#1C6FBF' }} />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-white">Theme</p>
                                <p className="text-[10px] text-[#64748B] mt-0.5">App appearance</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm text-[#94A3B8]">Dark</span>
                              <ChevronRight className="h-4 w-4 text-[#64748B]" />
                            </div>
                          </div>

                          {/* Language */}
                          <div
                            className="rounded-xl p-4 flex items-center justify-between"
                            style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'rgba(28,111,191,0.1)' }}>
                                <Globe className="h-4 w-4" style={{ color: '#1C6FBF' }} />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-white">Language</p>
                                <p className="text-[10px] text-[#64748B] mt-0.5">Display language</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm text-[#94A3B8]">English</span>
                              <ChevronRight className="h-4 w-4 text-[#64748B]" />
                            </div>
                          </div>

                          {/* Notifications */}
                          <div
                            className="rounded-xl p-4 flex items-center justify-between"
                            style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: notificationsEnabled ? 'rgba(28,111,191,0.1)' : 'rgba(100,116,139,0.1)' }}>
                                <Bell className="h-4 w-4" style={{ color: notificationsEnabled ? '#1C6FBF' : '#64748B' }} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white">Notifications</p>
                                <p className="text-[10px] text-[#64748B] mt-0.5">Bet results & promotions</p>
                              </div>
                            </div>
                            <Switch
                              checked={notificationsEnabled}
                              onCheckedChange={setNotificationsEnabled}
                              aria-label="Toggle notifications"
                              className="data-[state=checked]:bg-[#1C6FBF] flex-shrink-0"
                            />
                          </div>

                          {/* Divider */}
                          <div className="border-t border-white/5 pt-1" />

                          {/* Clear All Data */}
                          <button
                            onClick={handleClearData}
                            className="w-full h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-all active:scale-[0.97]"
                            style={{
                              background: 'transparent',
                              border: '1px solid #EF4444',
                              color: '#EF4444',
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                            Clear All Data
                          </button>

                          {/* App Version */}
                          <div className="text-center py-2">
                            <p className="text-xs text-[#64748B]">Nepxbet v1.0.0</p>
                          </div>

                          {/* Log Out */}
                          <button
                            onClick={handleLogout}
                            className="w-full h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold text-white transition-all active:scale-[0.97]"
                            style={{ background: '#F85149' }}
                          >
                            <LogOut className="h-4 w-4" />
                            Log Out
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
