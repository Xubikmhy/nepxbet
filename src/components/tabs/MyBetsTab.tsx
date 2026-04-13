'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Receipt, LogIn, RefreshCw, Clock, HandCoins, Share2, ChevronDown,
  ChevronUp, Filter, TrendingUp, TrendingDown, Wallet,
  Check, X, Trophy, Target, BarChart3, ArrowUpDown,
  Dribbble, CircleDollarSign, Hash, Inbox, XCircle, CalendarDays
} from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { cn } from '@/lib/utils';
import FormattedDate from '@/components/ui/FormattedDate';
import { apiFetch } from '@/lib/api';
import type { StoredBet } from '@/store/useBettingStore';

// ─── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  pending: { label: 'Pending', bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  won: { label: 'Won', bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  lost: { label: 'Lost', bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
  cash_out: { label: 'Cash Out', bg: 'bg-[#3B9EFF]/20', text: 'text-[#3B9EFF]', border: 'border-[#3B9EFF]/30' },
} as const;

// ─── Filter Config ────────────────────────────────────────────────────────────

type BetFilter = 'all' | 'pending' | 'won' | 'lost' | 'cash_out';
type SortMode = 'newest' | 'highest_stake';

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
  { value: 'cash_out', label: 'Cash Out' },
];

// ─── Sport Emoji Map ──────────────────────────────────────────────────────────

const SPORT_EMOJIS: Record<string, string> = {
  football: '⚽',
  soccer: '⚽',
  basketball: '🏀',
  tennis: '🎾',
  cricket: '🏏',
  hockey: '🏒',
  baseball: '⚾',
  volleyball: '🏐',
  rugby: '🏉',
  mma: '🥊',
  boxing: '🥊',
  esports: '🎮',
  kabaddi: '🤼',
  badminton: '🏸',
  table_tennis: '🏓',
  darts: '🎯',
  snooker: '🎱',
  golf: '⛳',
  cycling: '🚴',
  f1: '🏎️',
  formula1: '🏎️',
  motorsport: '🏎️',
  american_football: '🏈',
  handball: '🤾',
  water_polo: '🏊',
  floorball: '🏑',
  bandy: '🏒',
  aussie_rules: '🏉',
};

function getSportEmoji(matchName: string): string {
  const lower = matchName.toLowerCase();
  for (const [key, emoji] of Object.entries(SPORT_EMOJIS)) {
    if (lower.includes(key)) return emoji;
  }
  return '🏅';
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calculateCashOutAmount(potentialWin: number): number {
  const factor = 0.70 + Math.random() * 0.25;
  return Math.round(potentialWin * factor * 100) / 100;
}

function formatCurrency(amount: number): string {
  return amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function truncateId(id: string, headLen = 6, tailLen = 4): string {
  if (id.length <= headLen + tailLen + 3) return id;
  return `${id.slice(0, headLen)}...${id.slice(-tailLen)}`;
}

// ─── Time Group Helpers ────────────────────────────────────────────────────────

type TimeGroup = 'today' | 'yesterday' | 'this_week' | 'earlier';

interface TimeGroupDef {
  key: TimeGroup;
  label: string;
  icon: typeof CalendarDays;
}

const TIME_GROUPS: TimeGroupDef[] = [
  { key: 'today', label: 'Today', icon: Clock },
  { key: 'yesterday', label: 'Yesterday', icon: CalendarDays },
  { key: 'this_week', label: 'This Week', icon: CalendarDays },
  { key: 'earlier', label: 'Earlier', icon: Inbox },
];

function getTimeGroup(isoDate: string): TimeGroup {
  const now = new Date();
  const date = new Date(isoDate);

  const todayStr = now.toISOString().split('T')[0];
  const dateStr = date.toISOString().split('T')[0];

  if (dateStr === todayStr) return 'today';

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateStr === yesterday.toISOString().split('T')[0]) return 'yesterday';

  // Start of week (Monday)
  const dayOfWeek = now.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() + diffToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  if (date >= startOfWeek) return 'this_week';

  return 'earlier';
}

function groupBetsByTime(bets: StoredBet[]): Record<TimeGroup, StoredBet[]> {
  const groups: Record<TimeGroup, StoredBet[]> = {
    today: [],
    yesterday: [],
    this_week: [],
    earlier: [],
  };
  for (const bet of bets) {
    const group = getTimeGroup(bet.createdAt);
    groups[group].push(bet);
  }
  return groups;
}

// ─── Statistics Dashboard ─────────────────────────────────────────────────────

function StatsDashboard({ bets }: { bets: StoredBet[] }) {
  const computed = useMemo(() => {
    const totalBets = bets.length;
    const wonCount = bets.filter((b) => b.status === 'won' || b.status === 'cash_out').length;
    const pendingCount = bets.filter((b) => b.status === 'pending').length;
    const settledCount = totalBets - pendingCount;
    const winRate = settledCount > 0 ? Math.round((wonCount / settledCount) * 100) : 0;

    const totalWonAmount = bets
      .filter((b) => b.status === 'won')
      .reduce((sum, b) => sum + b.potentialWin, 0);
    const totalCashedOut = bets
      .filter((b) => b.status === 'cash_out')
      .reduce((sum, b) => sum + b.potentialWin, 0);
    const totalStaked = bets.reduce((sum, b) => sum + b.totalStake, 0);
    const totalLostAmount = bets
      .filter((b) => b.status === 'lost')
      .reduce((sum, b) => sum + b.totalStake, 0);

    // Net profit: total won + cashed out - total staked
    const profitLoss = (totalWonAmount + totalCashedOut) - totalStaked;

    return { totalBets, winRate, profitLoss, totalWonAmount, totalStaked, settledCount };
  }, [bets]);

  const hasData = bets.length > 0;

  const cards = [
    {
      label: 'Total Bets',
      value: hasData ? computed.totalBets : '--',
      icon: Trophy,
      iconColor: 'text-[#1C6FBF]',
      iconBg: 'bg-[#1C6FBF]/15',
      accent: 'border-[#1C6FBF]/20',
    },
    {
      label: 'Total Stake',
      value: hasData ? `₹${formatCurrency(computed.totalStaked)}` : '--',
      icon: Wallet,
      iconColor: 'text-[#3B9EFF]',
      iconBg: 'bg-[#3B9EFF]/15',
      accent: 'border-[#3B9EFF]/20',
    },
    {
      label: 'Total Won',
      value: hasData ? `₹${formatCurrency(computed.totalWonAmount)}` : '--',
      icon: TrendingUp,
      iconColor: 'text-[#22C55E]',
      iconBg: 'bg-[#22C55E]/15',
      accent: 'border-[#22C55E]/20',
      valueColor: 'text-[#22C55E]',
    },
    {
      label: 'Profit / Loss',
      value: hasData
        ? `${computed.profitLoss >= 0 ? '+' : ''}₹${formatCurrency(computed.profitLoss)}`
        : '--',
      icon: computed.profitLoss >= 0 ? TrendingUp : TrendingDown,
      iconColor: !hasData ? 'text-[#94A3B8]' : computed.profitLoss >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]',
      iconBg: !hasData ? 'bg-[#334155]' : computed.profitLoss >= 0 ? 'bg-[#22C55E]/15' : 'bg-[#EF4444]/15',
      accent: !hasData ? 'border-white/5' : computed.profitLoss >= 0 ? 'border-[#22C55E]/20' : 'border-[#EF4444]/20',
      valueColor: !hasData ? 'text-[#94A3B8]' : computed.profitLoss >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]',
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, staggerChildren: 0.06 }}
        className="grid grid-cols-2 gap-3"
      >
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, delay: idx * 0.06 }}
              className={cn(
                'relative bg-[#1E293B] rounded-xl border border-white/5 p-3.5 overflow-hidden group',
                card.accent,
              )}
            >
              {/* Subtle gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
              <div className="relative flex items-start gap-3">
                <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', card.iconBg)}>
                  <Icon className={cn('w-[18px] h-[18px]', card.iconColor)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider leading-tight">{card.label}</p>
                  <p className={cn(
                    'text-lg font-bold leading-tight mt-0.5 tabular-nums truncate',
                    (card as any).valueColor || 'text-white',
                  )}>
                    {card.value}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Win Rate Progress Bar */}
      {hasData && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="bg-[#1E293B] rounded-xl border border-white/5 p-4"
        >
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#1C6FBF]" />
              <span className="text-xs font-semibold text-white">Win Rate</span>
            </div>
            <span className={cn(
              'text-sm font-bold tabular-nums',
              computed.winRate >= 50 ? 'text-[#22C55E]' : computed.winRate > 0 ? 'text-[#EF4444]' : 'text-[#94A3B8]',
            )}>
              {computed.winRate}%
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#0F172A] rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(computed.winRate, 0)}%` }}
              transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
              className={cn(
                'h-full rounded-full',
                computed.winRate >= 50
                  ? 'bg-gradient-to-r from-[#1C6FBF] to-[#22C55E]'
                  : computed.winRate > 0
                    ? 'bg-gradient-to-r from-[#EF4444] to-[#1C6FBF]'
                    : 'bg-[#334155]',
              )}
            />
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] text-[#64748B]">{computed.settledCount} settled bets</span>
            <span className="text-[10px] text-[#64748B]">
              {bets.filter((b) => b.status === 'pending').length} pending
            </span>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ─── Top-Up Request Card ─────────────────────────────────────────────────────

interface TopUpRequestLocal {
  id: string;
  playerId: string;
  playerName: string;
  agentId: string;
  amount: number;
  method: string;
  screenshotDataUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  processedAt?: string;
  note?: string;
}

function TopUpRequestCard({ request, index }: { request: TopUpRequestLocal; index: number }) {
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
            <Wallet className="w-4 h-4 text-[#3B9EFF]" />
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
  const userId = useUserStore((s) => s.userId);
  const loadBets = useBettingStore((s) => s.loadBets);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const status = STATUS_CONFIG[bet.status] || STATUS_CONFIG.pending;
  const isPending = bet.status === 'pending';
  const isSettled = bet.status === 'won' || bet.status === 'lost';
  const isCashOut = bet.status === 'cash_out';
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

  const handleCashOut = useCallback(async () => {
    if (bet.status !== 'pending' || !userId) return;

    const factor = 0.70 + Math.random() * 0.25;

    try {
      const { data, error } = await apiFetch<{
        success: boolean;
        cashoutAmount: number;
        newBalance: number;
      }>(`/api/bets/${bet.id}/cashout`, {
        method: 'POST',
        body: JSON.stringify({ multiplier: factor }),
      });

      if (error || !data?.success) {
        addToast({ type: 'error', title: 'Cash Out Failed', message: error || 'Try again later' });
        return;
      }

      updateBalance(data.newBalance);
      useUserStore.getState().refreshTransactions();
      loadBets();

      addToast({
        type: 'success',
        title: 'Cash out requested!',
        message: `₹${data.cashoutAmount.toLocaleString('en-IN')} credited to your account`,
      });
    } catch {
      addToast({ type: 'error', title: 'Cash Out Failed', message: 'Try again later' });
    }
  }, [bet, userId, updateBalance, loadBets, addToast]);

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
        ? 'border-l-[#3B9EFF]'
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
      {/* Top Row: Type + Bet Slip ID + Date + Status */}
      <div className="flex items-center justify-between p-4 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-[#1C6FBF] bg-[#1C6FBF]/10 px-2 py-0.5 rounded">
            {bet.betType === 'accumulator' ? 'ACCUMULATOR' : 'SINGLE'}
          </span>
          {/* Bet Slip ID Badge */}
          <span className="text-[10px] text-[#64748B] bg-[#0F172A] border border-white/5 px-1.5 py-0.5 rounded font-mono flex items-center gap-1">
            <Hash className="w-2.5 h-2.5" />
            {truncateId(bet.id)}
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
          {/* Prominent Result Badge */}
          {bet.status === 'won' && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.1 }}
              className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-green-500/20 border border-green-500/30 text-green-400"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
                transition={{ type: 'spring', stiffness: 500, damping: 12, delay: 0.15 }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </motion.div>
              WON ₹{formatCurrency(bet.potentialWin)}
            </motion.span>
          )}
          {bet.status === 'lost' && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.1 }}
              className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-500/20 border border-red-500/30 text-red-400"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <X className="w-3.5 h-3.5" strokeWidth={3} />
              </motion.div>
              LOST
            </motion.span>
          )}
          {bet.status === 'cash_out' && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.1 }}
              className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#3B9EFF]/20 border border-[#3B9EFF]/30 text-[#3B9EFF]"
            >
              <CircleDollarSign className="w-3 h-3" />
              CASHED OUT
            </motion.span>
          )}
          {isPending && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${status.bg} ${status.text} ${status.border} border`}>
              {status.label}
            </span>
          )}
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
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="text-base shrink-0">{getSportEmoji(sel.matchName)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white truncate">{sel.matchName}</p>
                  <p className="text-[10px] text-[#94A3B8] mt-0.5">
                    {sel.outcomeName} · <span className="text-[#64748B]">{sel.marketName}</span>
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#3B9EFF] ml-2 tabular-nums shrink-0">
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

      {/* View Details Expandable Section */}
      {!isPending && (
        <div className="px-4 pt-1 pb-1">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="btn-press flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#94A3B8] 
                       font-medium transition-colors cursor-pointer"
          >
            {showDetails ? (
              <>Hide Details <ChevronUp className="w-3 h-3" /></>
            ) : (
              <>View Details <ChevronDown className="w-3 h-3" /></>
            )}
          </button>
        </div>
      )}

      <AnimatePresence>
        {showDetails && !isPending && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-4 my-2 p-3 rounded-lg bg-[#0F172A]/60 border border-white/5">
              <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider mb-2">All Selections</p>
              <div className="flex flex-col gap-2">
                {bet.selections.map((sel, i) => (
                  <div key={`detail-${bet.id}-${i}`} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-sm shrink-0">{getSportEmoji(sel.matchName)}</span>
                      <div className="min-w-0">
                        <p className="text-[11px] text-white font-medium truncate">{sel.matchName}</p>
                        <p className="text-[10px] text-[#64748B]">{sel.marketName} → {sel.outcomeName}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#3B9EFF] tabular-nums shrink-0 bg-[#3B9EFF]/10 px-2 py-0.5 rounded">
                      {sel.odds.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              {/* Summary line */}
              <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between">
                <span className="text-[10px] text-[#64748B]">
                  {bet.selections.length} selection{bet.selections.length > 1 ? 's' : ''}
                  {bet.betType === 'accumulator' ? ' · ACCA' : ''}
                </span>
                <span className="text-[10px] font-bold text-[#94A3B8]">
                  Combined odds: {Number(bet.totalOdds).toFixed(2)}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Row: Stake + Potential Return + Cash Out */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0F172A]/40 mt-1">
        <div>
          <p className="text-[10px] text-[#64748B]">Stake</p>
          <p className="text-sm font-bold text-white tabular-nums">₹{formatCurrency(bet.totalStake)}</p>
        </div>

        {bet.betType === 'accumulator' && (
          <div className="text-center">
            <p className="text-[10px] text-[#64748B]">Total Odds</p>
            <p className="text-sm font-bold text-[#94A3B8] tabular-nums">{Number(bet.totalOdds).toFixed(2)}</p>
          </div>
        )}

        {isPending ? (
          <div className="text-right">
            <p className="text-[10px] text-[#64748B]">Potential Win</p>
            <p className="text-sm font-bold text-[#22C55E] tabular-nums">
              ₹{formatCurrency(bet.potentialWin)}
            </p>
          </div>
        ) : (
          <div className="text-right">
            <p className="text-[10px] text-[#64748B]">
              {isCashOut ? 'Cashed Out' : bet.status === 'won' ? 'Won' : 'Lost'}
            </p>
            <p className={`text-sm font-bold tabular-nums ${
              bet.status === 'won' || isCashOut ? 'text-[#22C55E]' : 'text-[#EF4444]'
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
              background: 'linear-gradient(135deg, #FFB800, #E6A600)',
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

// ─── Enhanced Empty State ─────────────────────────────────────────────────────

function EmptyBetsState() {
  const setActiveTab = useUIStore((s) => s.setActiveTab);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      {/* Multi-icon illustration */}
      <div className="relative w-28 h-28 mb-6">
        {/* Outer ring pulse */}
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.15, 0.3, 0.15] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full border-2 border-[#1C6FBF]/20"
        />
        <motion.div
          animate={{ scale: [1, 1.05, 1], opacity: [0.08, 0.2, 0.08] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          className="absolute -inset-2 rounded-full border border-[#3B9EFF]/10"
        />

        {/* Main circle */}
        <div className="absolute inset-2 rounded-full bg-[#1E293B] flex items-center justify-center border border-white/5">
          <Receipt className="w-10 h-10 text-[#334155]" />
        </div>

        {/* Floating badges */}
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-1 -right-1 w-10 h-10 rounded-xl bg-[#1E293B] border border-white/5 flex items-center justify-center shadow-lg"
        >
          <Target className="w-5 h-5 text-[#1C6FBF]" />
        </motion.div>

        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          className="absolute -bottom-1 -left-1 w-9 h-9 rounded-xl bg-[#1E293B] border border-white/5 flex items-center justify-center shadow-lg"
        >
          <Trophy className="w-4 h-4 text-[#3B9EFF]" />
        </motion.div>

        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
          className="absolute top-0 -left-3 w-8 h-8 rounded-lg bg-[#1E293B] border border-white/5 flex items-center justify-center shadow-lg"
        >
          <Dribbble className="w-4 h-4 text-[#22C55E]" />
        </motion.div>

        {/* Shadow */}
        <motion.div
          animate={{ scaleX: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-16 h-2 rounded-full bg-[#334155]/50 blur-sm"
        />
      </div>

      <p className="text-sm font-semibold text-[#94A3B8] mb-1">No bets placed yet</p>
      <p className="text-xs text-[#64748B] max-w-[260px] mb-5 leading-relaxed">
        Start placing bets to see your history here. Track performance, view results, and manage your wagers.
      </p>

      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setActiveTab('sports')}
        className="btn-press flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold
                   text-white transition-all cursor-pointer"
        style={{
          background: 'linear-gradient(135deg, #1C6FBF, #145A9C)',
        }}
      >
        <Dribbble className="w-4 h-4" />
        Browse Sports
      </motion.button>
    </motion.div>
  );
}

// ─── No Results State (contextual per filter) ─────────────────────────────────

function NoResultsState({ filter }: { filter: BetFilter }) {
  const config: Record<BetFilter, { icon: typeof Inbox; message: string; subMessage: string; iconColor: string; iconBg: string }> = {
    all: {
      icon: Inbox,
      message: 'No bets found',
      subMessage: 'Your bet history will appear here once you start betting.',
      iconColor: 'text-[#64748B]',
      iconBg: 'bg-[#1E293B]',
    },
    pending: {
      icon: Clock,
      message: 'No pending bets',
      subMessage: 'All your bets have been settled.',
      iconColor: 'text-yellow-400',
      iconBg: 'bg-yellow-500/10',
    },
    won: {
      icon: Trophy,
      message: 'No winning bets yet',
      subMessage: 'Keep trying — your next win could be around the corner!',
      iconColor: 'text-[#22C55E]',
      iconBg: 'bg-[#22C55E]/10',
    },
    lost: {
      icon: XCircle,
      message: 'No lost bets — nice!',
      subMessage: 'You\'re on a clean streak. Keep it going!',
      iconColor: 'text-[#22C55E]',
      iconBg: 'bg-[#22C55E]/10',
    },
    cash_out: {
      icon: HandCoins,
      message: 'No cashed out bets',
      subMessage: 'Cash out a pending bet early to secure your winnings.',
      iconColor: 'text-[#FFB800]',
      iconBg: 'bg-[#FFB800]/10',
    },
  };

  const { icon: Icon, message, subMessage, iconColor, iconBg } = config[filter];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center py-14 text-center"
    >
      <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border border-white/5', iconBg)}>
        <Icon className={cn('w-7 h-7', iconColor)} />
      </div>
      <p className="text-sm font-semibold text-[#94A3B8] mb-1">{message}</p>
      <p className="text-xs text-[#64748B] max-w-[240px] leading-relaxed">{subMessage}</p>
    </motion.div>
  );
}

// ─── Collapsible Time Group Section ───────────────────────────────────────────

function TimeGroupSection({
  group,
  bets,
  startIndex,
  collapsed,
  onToggle,
}: {
  group: TimeGroupDef;
  bets: StoredBet[];
  startIndex: number;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const Icon = group.icon;

  return (
    <div className="flex flex-col gap-3">
      {/* Group Header */}
      <button
        onClick={onToggle}
        className="btn-press flex items-center justify-between py-2 cursor-pointer group"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#1C6FBF]/10 flex items-center justify-center">
            <Icon className="w-3.5 h-3.5 text-[#1C6FBF]" />
          </div>
          <span className="text-xs font-semibold text-white">{group.label}</span>
          <span className="text-[10px] text-[#64748B] bg-[#1E293B] border border-white/5 px-2 py-0.5 rounded-full tabular-nums">
            {bets.length}
          </span>
        </div>
        <motion.div
          animate={{ rotate: collapsed ? 0 : 180 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4 text-[#64748B] group-hover:text-[#94A3B8] transition-colors" />
        </motion.div>
      </button>

      {/* Collapsible Content */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3">
              {bets.map((bet, i) => (
                <BetCard key={bet.id} bet={bet} index={startIndex + i} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [topUpRequests, setTopUpRequests] = useState<TopUpRequestLocal[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<TimeGroup>>(new Set());

  const toggleGroup = useCallback((group: TimeGroup) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  }, []);

  const loadTopUpRequests = useCallback(async () => {
    if (userId) {
      try {
        const { data } = await apiFetch<Record<string, unknown>[]>('/api/topup');
        if (Array.isArray(data)) {
          const mapped = data.map((r) => ({
            id: r.id as string,
            playerId: (r.playerId as string) ?? '',
            playerName: (r.playerName as string) ?? '',
            agentId: (r.agentId as string) ?? '',
            amount: (r.amount as number) ?? 0,
            method: (r.method as string) ?? '',
            screenshotDataUrl: (r.proofUrl as string) ?? '',
            status: (r.status as 'PENDING' | 'APPROVED' | 'REJECTED') ?? 'PENDING',
            createdAt: (r.createdAt as string) ?? '',
            processedAt: ((r.updatedAt as string) !== (r.createdAt as string))
              ? (r.updatedAt as string) ?? undefined
              : undefined,
            note: (r.rejectReason as string) ?? undefined,
          }));
          setTopUpRequests(mapped);
        }
      } catch {
        // silent
      }
    }
  }, [userId]);

  useEffect(() => {
    loadBets();
  }, [loadBets]);

  useEffect(() => {
    loadTopUpRequests(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [loadTopUpRequests]);

  // Filter and sort bets
  const filteredBets = useMemo(() => {
    let filtered: StoredBet[];
    if (activeFilter === 'all') filtered = [...betHistory];
    else if (activeFilter === 'pending') filtered = betHistory.filter((b) => b.status === 'pending');
    else if (activeFilter === 'won') filtered = betHistory.filter((b) => b.status === 'won' || b.status === 'cash_out');
    else if (activeFilter === 'lost') filtered = betHistory.filter((b) => b.status === 'lost');
    else if (activeFilter === 'cash_out') filtered = betHistory.filter((b) => b.status === 'cash_out');
    else filtered = [...betHistory];

    // Sort
    if (sortMode === 'highest_stake') {
      filtered.sort((a, b) => b.totalStake - a.totalStake);
    }
    // 'newest' is already sorted from the store

    return filtered;
  }, [betHistory, activeFilter, sortMode]);

  // Group filtered bets by time
  const timeGroupedBets = useMemo(() => groupBetsByTime(filteredBets), [filteredBets]);

  const filterCounts = useMemo(() => ({
    all: betHistory.length,
    pending: betHistory.filter((b) => b.status === 'pending').length,
    won: betHistory.filter((b) => b.status === 'won').length,
    lost: betHistory.filter((b) => b.status === 'lost').length,
    cash_out: betHistory.filter((b) => b.status === 'cash_out').length,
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
          onClick={() => { loadBets(); useUserStore.getState().refreshBetStats(); }}
          className="btn-press flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Statistics Dashboard */}
      {betHistory.length > 0 && <StatsDashboard bets={betHistory} />}

      {/* Filter Bar + Sort Toggle */}
      {betHistory.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setActiveFilter(opt.value)}
                className={`btn-press flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-medium
                           whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                             activeFilter === opt.value
                               ? 'bg-[#1C6FBF] text-white'
                               : 'bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#1E293B]/80 border border-white/5'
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

          {/* Sort Toggle */}
          <button
            onClick={() => setSortMode(sortMode === 'newest' ? 'highest_stake' : 'newest')}
            className="btn-press flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium
                       whitespace-nowrap bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#1E293B]/80
                       transition-all cursor-pointer shrink-0 border border-white/5"
          >
            <ArrowUpDown className="w-3 h-3" />
            {sortMode === 'newest' ? 'Newest' : 'Top Stake'}
          </button>
        </div>
      )}

      {/* No Bets (overall) */}
      {betHistory.length === 0 && <EmptyBetsState />}

      {/* No Results for Filter */}
      {betHistory.length > 0 && filteredBets.length === 0 && (
        <NoResultsState filter={activeFilter} />
      )}

      {/* Time-Grouped Bet Cards */}
      {filteredBets.length > 0 && (
        <div className="flex flex-col gap-2">
          {TIME_GROUPS.map((groupDef) => {
            const groupBets = timeGroupedBets[groupDef.key];
            if (groupBets.length === 0) return null;

            // Calculate start index for animation stagger
            let startIndex = 0;
            for (const prevGroup of TIME_GROUPS) {
              if (prevGroup.key === groupDef.key) break;
              startIndex += timeGroupedBets[prevGroup.key].length;
            }

            return (
              <TimeGroupSection
                key={groupDef.key}
                group={groupDef}
                bets={groupBets}
                startIndex={startIndex}
                collapsed={collapsedGroups.has(groupDef.key)}
                onToggle={() => toggleGroup(groupDef.key)}
              />
            );
          })}
        </div>
      )}

      {/* ── My Top-Up Requests Section ── */}
      <div className="flex flex-col gap-3 mt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#3B9EFF]" />
            <h2 className="text-lg font-bold text-white">My Top-Up Requests</h2>
            {topUpRequests.length > 0 && (
              <span className="text-xs font-bold text-[#3B9EFF] bg-[#3B9EFF]/10 px-2 py-0.5 rounded-full">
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
