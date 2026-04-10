'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Receipt, LogIn, RefreshCw, Clock, HandCoins, Share2, ChevronDown,
  ChevronUp, Filter, TrendingUp, Target, BarChart3, Copy, Wallet, Trophy
} from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { cn } from '@/lib/utils';
import FormattedDate from '@/components/ui/FormattedDate';
import { updateBet, addTransaction } from '@/lib/localStorage';
import type { StoredBet } from '@/lib/localStorage';

// ─── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  pending: { label: 'Pending', bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  won: { label: 'Won', bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  lost: { label: 'Lost', bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
  cash_out: { label: 'Cash Out', bg: 'bg-[#FFB800]/20', text: 'text-[#FFB800]', border: 'border-[#FFB800]/30' },
} as const;

// ─── Filter Config ────────────────────────────────────────────────────────────

type BetFilter = 'all' | 'pending' | 'won' | 'lost';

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

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.05 }}
      className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden"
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
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${status.bg} ${status.text} ${status.border} border`}>
          {status.label}
        </span>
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

// ─── Win Rate Progress Ring ──────────────────────────────────────────────────

function WinRateRing({ winRate }: { winRate: number }) {
  const size = 80;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (winRate / 100) * circumference;

  return (
    <div className="relative w-20 h-20 shrink-0">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#0F172A"
          strokeWidth={strokeWidth}
        />
        {/* Progress ring */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={winRate >= 50 ? '#22C55E' : winRate >= 25 ? '#FFB800' : '#F85149'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.15 }}
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          className="text-lg font-extrabold text-white tabular-nums leading-none"
        >
          {winRate}%
        </motion.span>
        <span className="text-[8px] text-[#64748B] mt-0.5">WIN RATE</span>
      </div>
    </div>
  );
}

// ─── Stats Summary Card ───────────────────────────────────────────────────────

function StatsSummary({ bets }: { bets: StoredBet[] }) {
  const totalBets = bets.length;
  const wonBets = bets.filter((b) => b.status === 'won' || b.status === 'cash_out').length;
  const pendingBets = bets.filter((b) => b.status === 'pending').length;
  const lostBets = bets.filter((b) => b.status === 'lost').length;
  const winRate = totalBets > 0 ? Math.round(((wonBets) / (totalBets - pendingBets || 1)) * 100) : 0;
  const totalStaked = bets.reduce((sum, b) => sum + b.totalStake, 0);
  const totalWinnings = bets
    .filter((b) => b.status === 'won' || b.status === 'cash_out')
    .reduce((sum, b) => sum + b.potentialWin, 0);

  const stats = [
    { label: 'Total Bets', value: totalBets, icon: <BarChart3 className="w-3.5 h-3.5" />, color: 'text-[#1C6FBF]', bg: 'bg-[#1C6FBF]/10' },
    { label: 'Won', value: wonBets, icon: <Trophy className="w-3.5 h-3.5" />, color: 'text-green-400', bg: 'bg-green-500/10' },
    { label: 'Lost', value: lostBets, icon: <Target className="w-3.5 h-3.5" />, color: 'text-red-400', bg: 'bg-red-500/10' },
    { label: 'Pending', value: pendingBets, icon: <Clock className="w-3.5 h-3.5" />, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
  ];

  const netPL = totalWinnings - totalStaked;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden"
    >
      {/* Top Section: Win Rate Ring + Quick Stats */}
      <div className="flex items-center gap-4 p-4">
        {/* Progress Ring */}
        <WinRateRing winRate={winRate} />

        {/* Quick Stats Column */}
        <div className="flex-1 grid grid-cols-2 gap-2">
          {stats.map((stat) => (
            <div key={stat.label} className={cn('rounded-lg px-2.5 py-2', stat.bg)}>
              <div className={cn('mb-0.5', stat.color)}>{stat.icon}</div>
              <p className="text-base font-bold text-white tabular-nums leading-tight">{stat.value}</p>
              <p className="text-[9px] text-[#64748B]">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Win Rate Bar */}
      <div className="px-4 pb-2">
        <div className="h-1.5 bg-[#0F172A] rounded-full overflow-hidden flex">
          <motion.div
            className="h-full bg-green-500 rounded-l-full"
            initial={{ width: 0 }}
            animate={{ width: `${winRate}%` }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.2 }}
          />
          <motion.div
            className="h-full bg-red-500 rounded-r-full"
            initial={{ width: 0 }}
            animate={{ width: `${100 - winRate}%` }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.2 }}
          />
        </div>
      </div>

      {/* Financial Summary */}
      <div className="mx-4 py-3 border-t border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-[#64748B]" />
            <span className="text-[11px] text-[#94A3B8]">Total Staked</span>
          </div>
          <span className="text-xs font-semibold text-white tabular-nums">₹{formatCurrency(totalStaked)}</span>
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-green-500" />
            <span className="text-[11px] text-[#94A3B8]">Total Winnings</span>
          </div>
          <span className="text-xs font-semibold text-green-400 tabular-nums">₹{formatCurrency(totalWinnings)}</span>
        </div>
        <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-white/5">
          <span className="text-[11px] font-semibold text-[#94A3B8]">Net P/L</span>
          <span className={cn(
            'text-sm font-bold tabular-nums',
            netPL >= 0 ? 'text-green-400' : 'text-red-400',
          )}>
            {netPL >= 0 ? '+' : ''}₹{formatCurrency(netPL)}
          </span>
        </div>
      </div>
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
  const betHistory = useBettingStore((s) => s.betHistory);
  const loadBets = useBettingStore((s) => s.loadBets);
  const openLogin = useUIStore((s) => s.openLogin);
  const [activeFilter, setActiveFilter] = useState<BetFilter>('all');

  useEffect(() => {
    loadBets();
  }, [loadBets]);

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

      {/* Stats Summary */}
      {betHistory.length > 0 && <StatsSummary bets={betHistory} />}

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
                             : 'bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#334155]'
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
        <div className="flex flex-col gap-3">
          {filteredBets.map((bet, i) => (
            <BetCard key={bet.id} bet={bet} index={i} />
          ))}
        </div>
      </AnimatePresence>
    </div>
  );
}
