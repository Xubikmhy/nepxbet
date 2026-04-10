'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Receipt, LogIn, RefreshCw, Clock, HandCoins, Share2, ChevronDown,
  ChevronUp, Filter, TrendingUp, Target, Wallet,
  Check, X
} from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { cn } from '@/lib/utils';
import FormattedDate from '@/components/ui/FormattedDate';
import { updateBet, addTransaction, getPlayerTopUpRequests } from '@/lib/localStorage';
import type { StoredBet, TopUpRequest } from '@/lib/localStorage';

// ─── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  pending: { label: 'Pending', bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  won: { label: 'Won', bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  lost: { label: 'Lost', bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
  cash_out: { label: 'Cash Out', bg: 'bg-[#FFB800]/20', text: 'text-[#FFB800]', border: 'border-[#FFB800]/30' },
} as const;

// ─── Filter Config ────────────────────────────────────────────────────────────

type BetFilter = 'all' | 'pending' | 'won' | 'lost';

// ─── Top-Up Status Config ──────────────────────────────────────────────────────

const TOPUP_STATUS_CONFIG = {
  PENDING: { label: 'Pending', bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  APPROVED: { label: 'Approved', bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  REJECTED: { label: 'Rejected', bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
} as const;

const FILTER_OPTIONS: { value: BetFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calculateCashOutAmount(potentialWin: number): number {
  const factor = 0.70 + Math.random() * 0.25;
  return Math.round(potentialWin * factor * 100) / 100;
}

function formatCurrency(amount: number): string {
  return amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

// ─── Bet Card Component ───────────────────────────────────────────────────────

// ─── Top-Up Request Card ─────────────────────────────────────────────────────

function TopUpRequestCard({ request, index }: { request: TopUpRequest; index: number }) {
  const status = TOPUP_STATUS_CONFIG[request.status] || TOPUP_STATUS_CONFIG.PENDING;

  const fmtDate = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    [],
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden"
    >
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#334155] flex items-center justify-center">
            <Wallet className="w-4 h-4 text-[#FFB800]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">₹{formatCurrency(request.amount)}</p>
            <p className="text-[10px] text-[#64748B] mt-0.5">
              {request.method}
              <span className="mx-1.5">·</span>
              <span className="flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" />
                <FormattedDate iso={request.createdAt} formatter={fmtDate} />
              </span>
            </p>
          </div>
        </div>
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${status.bg} ${status.text} ${status.border}`}>
          {status.label}
        </span>
      </div>
    </motion.div>
  );
}

// ─── Bet Card Component ───────────────────────────────────────────────────────

function BetCard({ bet, index }: { bet: StoredBet; index: number }) {
  const addToast = useUIStore((s) => s.addToast);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const balance = useUserStore((s) => s.balance);
  const userId = useUserStore((s) => s.userId);
  const loadBets = useBettingStore((s) => s.loadBets);
  const [isExpanded, setIsExpanded] = useState(false);

  const status = STATUS_CONFIG[bet.status] || STATUS_CONFIG.pending;
  const isPending = bet.status === 'pending';
  const isSettled = bet.status === 'won' || bet.status === 'lost';
  const hasMultipleSelections = bet.selections.length > 1;

  // Memoized date formatter (client-only to avoid hydration mismatch)
  const fmtBetDate = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    [],
  );

  const cashOutAmount = isPending ? calculateCashOutAmount(bet.potentialWin) : 0;

  const handleCashOut = useCallback(() => {
    if (bet.status !== 'pending' || !userId) return;

    const amount = calculateCashOutAmount(bet.potentialWin);

    updateBet(bet.id, { status: 'cash_out' });

    const newBalance = balance + amount;
    updateBalance(newBalance);

    addTransaction({
      userId,
      type: 'win',
      amount,
      balanceAfter: newBalance,
      description: `Cash Out: ${bet.selections[0]?.matchName || 'Bet'} — ₹${amount.toLocaleString('en-IN')}`,
    });

    useUserStore.getState().refreshTransactions();
    loadBets();

    addToast({
      type: 'success',
      title: 'Cash out requested!',
      message: `₹${formatCurrency(amount)} credited to your account`,
    });
  }, [bet, userId, balance, updateBalance, loadBets, addToast]);

  const handleShareBet = useCallback(() => {
    addToast({
      type: 'success',
      title: 'Bet link copied!',
      message: 'Share this link with your friends',
    });
  }, [addToast]);

  // Selections to show collapsed vs expanded
  const collapsedSelections = bet.selections.slice(0, 2);
  const expandedSelections = bet.selections;
  const hiddenCount = bet.selections.length - 2;

  const borderColor = bet.status === 'won'
    ? 'border-l-green-500'
    : bet.status === 'lost'
      ? 'border-l-red-500'
      : bet.status === 'cash_out'
        ? 'border-l-[#FFB800]'
        : 'border-l-yellow-500';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className={cn(
        'bg-[#1E293B] rounded-xl border border-white/5 border-l-[3px] overflow-hidden',
        borderColor,
      )}
    >
      {/* Top Row: Type + Date + Status */}
      <div className="flex items-center justify-between p-4 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#1C6FBF] bg-[#1C6FBF]/10 px-2 py-0.5 rounded">
            {bet.betType === 'accumulator' ? 'ACCUMULATOR' : 'SINGLE'}
          </span>
          <span className="text-[10px] text-[#64748B] flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <FormattedDate iso={bet.createdAt} formatter={fmtBetDate} />
          </span>
          {hasMultipleSelections && (
            <span className="text-[10px] text-[#94A3B8] bg-[#334155] px-1.5 py-0.5 rounded">
              {bet.selections.length} legs
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {bet.status === 'won' && (
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-green-500/20 border border-green-500/30">
              <Check className="w-3 h-3 text-green-400" strokeWidth={3} />
            </span>
          )}
          {bet.status === 'lost' && (
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-500/20 border border-red-500/30">
              <X className="w-3 h-3 text-red-400" strokeWidth={3} />
            </span>
          )}
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${status.bg} ${status.text} ${status.border} border`}>
            {status.label}
          </span>
        </div>
      </div>

      {/* Selections List */}
      <div className="px-4">
        <div className="flex flex-col gap-0">
          {(isExpanded ? expandedSelections : collapsedSelections).map((sel, i) => (
            <motion.div
              key={`${bet.id}-${i}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className={`flex items-center justify-between py-2.5 border-b border-white/5 last:border-0 ${
                !isExpanded && i >= 2 ? 'hidden' : ''
              }`}
            >
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white truncate">{sel.matchName}</p>
                <p className="text-[10px] text-[#94A3B8] mt-0.5">
                  {sel.outcomeName} · <span className="text-[#64748B]">{sel.marketName}</span>
                </p>
              </div>
              <span className="text-xs font-bold text-[#FFB800] ml-2 tabular-nums shrink-0">
                {sel.odds.toFixed(2)}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Expand/Collapse Toggle */}
        {hasMultipleSelections && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="btn-press flex items-center justify-center gap-1 w-full py-2 text-[11px] text-[#1C6FBF] 
                       font-medium hover:text-[#1C6FBF]/80 transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>Show Less <ChevronUp className="w-3 h-3" /></>
            ) : (
              <>+{hiddenCount} more selections <ChevronDown className="w-3 h-3" /></>
            )}
          </button>
        )}
      </div>

      {/* Bottom Row: Stake + Potential Return + Cash Out */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0F172A]/40 mt-1">
        <div>
          <p className="text-[10px] text-[#64748B]">Stake</p>
          <p className="text-sm font-bold text-white tabular-nums">₹{formatCurrency(bet.totalStake)}</p>
        </div>

        {bet.betType === 'accumulator' && (
          <div className="text-center">
            <p className="text-[10px] text-[#64748B]">Total Odds</p>
            <p className="text-sm font-bold text-[#94A3B8] tabular-nums">{bet.totalOdds.toFixed(2)}</p>
          </div>
        )}

        {isPending ? (
          <div className="text-right">
            <p className="text-[10px] text-[#64748B]">Potential Return</p>
            <p className="text-sm font-bold text-green-400 tabular-nums">
              ₹{formatCurrency(bet.potentialWin)}
            </p>
          </div>
        ) : (
          <div className="text-right">
            <p className="text-[10px] text-[#64748B]">
              {bet.status === 'cash_out' ? 'Cashed Out' : bet.status === 'won' ? 'Won' : 'Lost'}
            </p>
            <p className={`text-sm font-bold tabular-nums ${
              bet.status === 'won' || bet.status === 'cash_out' ? 'text-green-400' : 'text-red-400'
            }`}>
              {bet.status === 'lost' ? '-₹' + formatCurrency(bet.totalStake) : '₹' + formatCurrency(bet.potentialWin)}
            </p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="px-4 pb-4 flex gap-2">
        {isPending && (
          <motion.button
            onClick={handleCashOut}
            whileTap={{ scale: 0.97 }}
            className="btn-press flex-1 h-10 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold
                       transition-all cursor-pointer"
            style={{
              background: 'linear-gradient(135deg, #FFB800, #FF8C00)',
              color: '#0D1117',
            }}
          >
            <HandCoins className="h-4 w-4" />
            Cash Out ₹{formatCurrency(cashOutAmount)}
          </motion.button>
        )}

        {isSettled && (
          <motion.button
            onClick={handleShareBet}
            whileTap={{ scale: 0.97 }}
            className="btn-press flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg
                       bg-[#334155] text-white text-sm font-medium hover:bg-[#475569]
                       transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Share Bet
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}

// ─── Statistics Summary Bar (Compact 3‑pill design) ──────────────────────────

function StatisticsSummaryBar({ bets }: { bets: StoredBet[] }) {
  const totalBets = bets.length;
  const wonBets = bets.filter((b) => b.status === 'won' || b.status === 'cash_out').length;
  const pendingBets = bets.filter((b) => b.status === 'pending').length;
  const settledBets = totalBets - pendingBets;
  const winRate = settledBets > 0 ? Math.round((wonBets / settledBets) * 100) : 0;
  const totalWagered = bets.reduce((sum, b) => sum + b.totalStake, 0);

  const pills = [
    {
      label: 'Total Bets',
      value: totalBets,
      icon: <Receipt className="w-3.5 h-3.5" />,
      bg: 'bg-[#1E293B]',
      iconColor: 'text-[#1C6FBF]',
    },
    {
      label: 'Total Wagered',
      value: `₹${formatCurrency(totalWagered)}`,
      icon: <Wallet className="w-3.5 h-3.5" />,
      bg: 'bg-[#1E293B]',
      iconColor: 'text-[#FFB800]',
    },
    {
      label: 'Win Rate',
      value: `${winRate}%`,
      icon: <TrendingUp className="w-3.5 h-3.5" />,
      bg: 'bg-[#22C55E]/10 border border-[#22C55E]/20',
      iconColor: 'text-[#22C55E]',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="grid grid-cols-3 gap-2"
    >
      {pills.map((pill) => (
        <div
          key={pill.label}
          className={cn('flex items-center gap-2 rounded-lg px-3 py-2.5', pill.bg)}
        >
          <span className={cn('shrink-0', pill.iconColor)}>{pill.icon}</span>
          <div className="min-w-0">
            <p className="text-[10px] text-[#64748B] leading-tight truncate">{pill.label}</p>
            <p className="text-xs font-bold text-white tabular-nums leading-tight truncate">
              {pill.value}
            </p>
          </div>
        </div>
      ))}
    </motion.div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyBetsState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {/* Illustration */}
      <div className="relative w-24 h-24 mb-6">
        <div className="absolute inset-0 rounded-full bg-[#1E293B] flex items-center justify-center">
          <Receipt className="w-10 h-10 text-[#334155]" />
        </div>
        <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-[#1C6FBF]/10 flex items-center justify-center">
          <Target className="w-4 h-4 text-[#1C6FBF]" />
        </div>
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-2 left-1/2 -translate-x-1/2"
        >
          <div className="w-12 h-2 rounded-full bg-[#334155]/50 blur-sm" />
        </motion.div>
      </div>
      <p className="text-sm font-semibold text-[#94A3B8] mb-1">No bets placed yet</p>
      <p className="text-xs text-[#64748B] max-w-[240px]">
        Start betting on your favorite sports and casino games to see your history here
      </p>
    </div>
  );
}

// ─── No Results State ─────────────────────────────────────────────────────────

function NoResultsState({ filter }: { filter: BetFilter }) {
  const messages: Record<BetFilter, string> = {
    all: 'No bets found',
    pending: 'No pending bets',
    won: 'No winning bets yet',
    lost: 'No lost bets — nice!',
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-14 h-14 rounded-full bg-[#1E293B] flex items-center justify-center mb-3">
        <Filter className="w-5 h-5 text-[#64748B]" />
      </div>
      <p className="text-sm text-[#94A3B8]">{messages[filter]}</p>
    </div>
  );
}

// ─── My Bets Tab Component ────────────────────────────────────────────────────

export default function MyBetsTab() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const userId = useUserStore((s) => s.userId);
  const betHistory = useBettingStore((s) => s.betHistory);
  const loadBets = useBettingStore((s) => s.loadBets);
  const openLogin = useUIStore((s) => s.openLogin);
  const [activeFilter, setActiveFilter] = useState<BetFilter>('all');
  const [topUpRequests, setTopUpRequests] = useState<TopUpRequest[]>([]);

  const loadTopUpRequests = useCallback(() => {
    if (userId) {
      setTopUpRequests(getPlayerTopUpRequests(userId));
    }
  }, [userId]);

  useEffect(() => {
    loadBets();
  }, [loadBets]);

  useEffect(() => {
    loadTopUpRequests(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [loadTopUpRequests]);

  // Filter bets
  const filteredBets = useMemo(() => {
    if (activeFilter === 'all') return betHistory;
    if (activeFilter === 'pending') return betHistory.filter((b) => b.status === 'pending');
    if (activeFilter === 'won') return betHistory.filter((b) => b.status === 'won' || b.status === 'cash_out');
    if (activeFilter === 'lost') return betHistory.filter((b) => b.status === 'lost');
    return betHistory;
  }, [betHistory, activeFilter]);

  const filterCounts = useMemo(() => ({
    all: betHistory.length,
    pending: betHistory.filter((b) => b.status === 'pending').length,
    won: betHistory.filter((b) => b.status === 'won' || b.status === 'cash_out').length,
    lost: betHistory.filter((b) => b.status === 'lost').length,
  }), [betHistory]);

  // ── Not Authenticated ──
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-[#1C6FBF]" />
          <h2 className="text-lg font-bold text-white">My Bets</h2>
        </div>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          {/* Login illustration */}
          <div className="relative w-24 h-24 mb-6">
            <div className="absolute inset-0 rounded-full bg-[#1E293B] flex items-center justify-center">
              <LogIn className="w-10 h-10 text-[#334155]" />
            </div>
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full border-2 border-[#1C6FBF]/20"
            />
          </div>
          <p className="text-sm font-semibold text-[#94A3B8] mb-1">Sign in to view your bets</p>
          <p className="text-xs text-[#64748B] mb-4">Track your betting history and performance</p>
          <button
            onClick={openLogin}
            className="btn-press bg-[#1C6FBF] text-white text-sm font-semibold px-6 py-2.5 rounded-full
                       hover:bg-[#165AA7] transition-colors cursor-pointer"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  // ── Authenticated ──
  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-[#1C6FBF]" />
          <h2 className="text-lg font-bold text-white">My Bets</h2>
          {betHistory.length > 0 && (
            <span className="text-xs font-bold text-[#1C6FBF] bg-[#1C6FBF]/10 px-2 py-0.5 rounded-full">
              {betHistory.length}
            </span>
          )}
        </div>
        <button
          onClick={loadBets}
          className="btn-press flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Statistics Summary Bar */}
      {betHistory.length > 0 && <StatisticsSummaryBar bets={betHistory} />}

      {/* Filter Bar */}
      {betHistory.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setActiveFilter(opt.value)}
              className={`btn-press flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-medium
                         whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                           activeFilter === opt.value
                             ? 'bg-[#1C6FBF] text-white'
                             : 'bg-white/5 text-[#94A3B8] hover:text-white hover:bg-white/10'
                         }`}
            >
              {opt.label}
              {filterCounts[opt.value] > 0 && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  activeFilter === opt.value ? 'bg-white/20' : 'bg-[#334155]'
                }`}>
                  {filterCounts[opt.value]}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* No Bets (overall) */}
      {betHistory.length === 0 && <EmptyBetsState />}

      {/* No Results for Filter */}
      {betHistory.length > 0 && filteredBets.length === 0 && (
        <NoResultsState filter={activeFilter} />
      )}

      {/* Bet Cards */}
      <AnimatePresence mode="popLayout">
        <motion.div layout className="flex flex-col gap-3">
          {filteredBets.map((bet, i) => (
            <BetCard key={bet.id} bet={bet} index={i} />
          ))}
        </motion.div>
      </AnimatePresence>

      {/* ── My Top-Up Requests Section ── */}
      <div className="flex flex-col gap-3 mt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#FFB800]" />
            <h2 className="text-lg font-bold text-white">My Top-Up Requests</h2>
            {topUpRequests.length > 0 && (
              <span className="text-xs font-bold text-[#FFB800] bg-[#FFB800]/10 px-2 py-0.5 rounded-full">
                {topUpRequests.length}
              </span>
            )}
          </div>
          <button
            onClick={loadTopUpRequests}
            className="btn-press flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {topUpRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-14 h-14 rounded-full bg-[#1E293B] flex items-center justify-center mb-3">
              <Wallet className="w-5 h-5 text-[#334155]" />
            </div>
            <p className="text-sm text-[#94A3B8]">No top-up requests yet</p>
            <p className="text-xs text-[#64748B] mt-1">Your deposit requests will appear here</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {topUpRequests.map((req, i) => (
              <TopUpRequestCard key={req.id} request={req} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
