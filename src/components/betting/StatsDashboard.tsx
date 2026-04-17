'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Trophy,
  Wallet,
  TrendingUp,
  TrendingDown,
  Target,
  BarChart3,
  Flame,
  CircleDot,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StoredBet } from '@/store/useBettingStore';

// ─── Time Filter ──────────────────────────────────────────────────────────────

type TimeFilter = 'today' | 'week' | 'month' | 'all';

const TIME_FILTERS: { value: TimeFilter; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'all', label: 'All Time' },
];

function filterBetsByTime(bets: StoredBet[], filter: TimeFilter): StoredBet[] {
  if (filter === 'all') return bets;
  const now = new Date();
  return bets.filter((b) => {
    const d = new Date(b.createdAt);
    if (filter === 'today') {
      return d.toDateString() === now.toDateString();
    }
    if (filter === 'week') {
      const startOfWeek = new Date(now);
      const day = now.getDay();
      startOfWeek.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
      startOfWeek.setHours(0, 0, 0, 0);
      return d >= startOfWeek;
    }
    if (filter === 'month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function formatCompact(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

// ─── Circular Progress (SVG Ring) ─────────────────────────────────────────────

function CircularProgress({ percentage, size = 120, strokeWidth = 8, color = '#22C55E' }: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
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
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-2xl font-bold tabular-nums"
          style={{ color }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {Math.round(percentage)}%
        </motion.span>
        <span className="text-[9px] text-[#64748B] mt-0.5">Win Rate</span>
      </div>
    </div>
  );
}

// ─── Mini Bar Chart ───────────────────────────────────────────────────────────

function HorizontalBar({ label, value, max, color, icon }: {
  label: string;
  value: number;
  max: number;
  color: string;
  icon: string;
}) {
  const width = max > 0 ? (value / max) * 100 : 0;

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-sm shrink-0 w-5 text-center">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-medium text-[#94A3B8] truncate">{label}</span>
          <span className="text-[10px] font-bold tabular-nums text-white">{value}</span>
        </div>
        <div className="w-full h-2 bg-[#0F172A] rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: color }}
            initial={{ width: 0 }}
            animate={{ width: `${width}%` }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Recent Performance Dots ─────────────────────────────────────────────────

function PerformanceDots({ bets }: { bets: StoredBet[] }) {
  const last10 = bets.slice(0, 10).reverse();

  const getDotColor = (status: string) => {
    switch (status) {
      case 'won': return 'bg-[#22C55E]';
      case 'lost': return 'bg-[#EF4444]';
      case 'cash_out': return 'bg-[#3B9EFF]';
      default: return 'bg-[#FFB800]';
    }
  };

  // Compute streak
  let winStreak = 0;
  let lossStreak = 0;
  for (const b of last10) {
    if (b.status === 'won' || b.status === 'cash_out') {
      if (lossStreak === 0) winStreak++;
      else break;
    } else if (b.status === 'lost') {
      if (winStreak === 0) lossStreak++;
      else break;
    }
  }

  const streakLabel = winStreak > 1 ? `${winStreak}W streak 🔥` : lossStreak > 1 ? `${lossStreak}L streak 💔` : '';

  return (
    <div className="bg-[#1E293B] rounded-xl border border-white/5 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#FFB800]" />
          <span className="text-xs font-semibold text-white">Recent Performance</span>
        </div>
        {streakLabel && (
          <motion.span
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[10px] font-bold text-[#FFB800]"
          >
            {streakLabel}
          </motion.span>
        )}
      </div>

      {/* Dots row */}
      <div className="flex items-center justify-center gap-2">
        {last10.map((b, i) => (
          <motion.div
            key={b.id}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15, delay: i * 0.05 }}
            className="relative group"
          >
            <div
              className={cn(
                'w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold cursor-default',
                getDotColor(b.status),
              )}
            >
              {b.status === 'won' ? 'W' : b.status === 'lost' ? 'L' : b.status === 'cash_out' ? 'C' : 'P'}
            </div>
            {/* Tooltip on hover - simplified as title */}
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#0F172A] text-white text-[9px] px-2 py-1 rounded whitespace-nowrap pointer-events-none border border-white/10 z-10">
              {b.selections[0]?.matchName || 'Bet'} — ₹{formatCurrency(b.totalStake)}
            </div>
          </motion.div>
        ))}
        {last10.length === 0 && (
          <p className="text-[11px] text-[#64748B]">No recent bets</p>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-3">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-[#22C55E]" />
          <span className="text-[9px] text-[#64748B]">Won</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-[#EF4444]" />
          <span className="text-[9px] text-[#64748B]">Lost</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-[#FFB800]" />
          <span className="text-[9px] text-[#64748B]">Pending</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-[#3B9EFF]" />
          <span className="text-[9px] text-[#64748B]">Cash Out</span>
        </div>
      </div>
    </div>
  );
}

// ─── Main StatsDashboard ─────────────────────────────────────────────────────

export default function StatsDashboard({ bets }: { bets: StoredBet[] }) {
  const [activeFilter, setActiveFilter] = useState<TimeFilter>('all');

  const filteredBets = useMemo(() => filterBetsByTime(bets, activeFilter), [bets, activeFilter]);

  const computed = useMemo(() => {
    const totalBets = filteredBets.length;
    const wonCount = filteredBets.filter((b) => b.status === 'won' || b.status === 'cash_out').length;
    const pendingCount = filteredBets.filter((b) => b.status === 'pending').length;
    const lostCount = filteredBets.filter((b) => b.status === 'lost').length;
    const settledCount = totalBets - pendingCount;
    const winRate = settledCount > 0 ? Math.round((wonCount / settledCount) * 100) : 0;

    const totalWonAmount = filteredBets
      .filter((b) => b.status === 'won')
      .reduce((sum, b) => sum + b.potentialWin, 0);
    const totalCashedOut = filteredBets
      .filter((b) => b.status === 'cash_out')
      .reduce((sum, b) => sum + b.potentialWin, 0);
    const totalStaked = filteredBets.reduce((sum, b) => sum + b.totalStake, 0);
    const profitLoss = (totalWonAmount + totalCashedOut) - totalStaked;

    // Bet type distribution
    const singleCount = filteredBets.filter((b) => b.betType === 'single').length;
    const accumCount = filteredBets.filter((b) => b.betType === 'accumulator').length;

    // Sport distribution from match names
    const sportMap: Record<string, number> = {};
    for (const b of filteredBets) {
      for (const sel of b.selections) {
        const name = sel.matchName.toLowerCase();
        let sport = 'Other';
        if (name.includes('football') || name.includes('soccer') || name.includes('premier') || name.includes('la liga') || name.includes('champions')) sport = 'Football';
        else if (name.includes('cricket') || name.includes('ipl') || name.includes('t20') || name.includes('test')) sport = 'Cricket';
        else if (name.includes('basketball') || name.includes('nba')) sport = 'Basketball';
        else if (name.includes('tennis') || name.includes('wimbledon') || name.includes('atp')) sport = 'Tennis';
        else if (name.includes('hockey')) sport = 'Hockey';
        else if (name.includes('baseball') || name.includes('mlb')) sport = 'Baseball';
        sportMap[sport] = (sportMap[sport] || 0) + 1;
      }
    }
    const sportEntries = Object.entries(sportMap).sort((a, b) => b[1] - a[1]);

    // Mock trend percentages (based on total data)
    const trendBase = bets.length > 0 ? Math.min(50, bets.length * 2) : 0;
    const betsTrend = activeFilter === 'all' ? `↑${Math.min(trendBase, 40)}%` : trendBase > 10 ? `↑${Math.min(trendBase, 30)}%` : '--';
    const stakeTrend = activeFilter === 'all' ? `↑${Math.min(trendBase + 5, 45)}%` : trendBase > 10 ? `↑${Math.min(trendBase + 3, 35)}%` : '--';

    return {
      totalBets, wonCount, pendingCount, lostCount, settledCount, winRate,
      totalWonAmount, totalCashedOut, totalStaked, profitLoss,
      singleCount, accumCount, sportEntries,
      betsTrend, stakeTrend,
    };
  }, [filteredBets, bets.length, activeFilter]);

  const hasData = filteredBets.length > 0;
  const winColor = computed.winRate >= 50 ? '#22C55E' : computed.winRate >= 30 ? '#FFB800' : '#EF4444';

  const statCards = [
    {
      label: 'Total Bets',
      value: hasData ? computed.totalBets : '--',
      icon: Trophy,
      iconColor: 'text-[#1C6FBF]',
      iconBg: 'bg-[#1C6FBF]/15',
      accent: 'border-[#1C6FBF]/20',
      trend: computed.betsTrend,
      trendColor: 'text-[#22C55E]',
    },
    {
      label: 'Total Wagered',
      value: hasData ? formatCompact(computed.totalStaked) : '--',
      icon: Wallet,
      iconColor: 'text-[#3B9EFF]',
      iconBg: 'bg-[#3B9EFF]/15',
      accent: 'border-[#3B9EFF]/20',
      trend: computed.stakeTrend,
      trendColor: 'text-[#22C55E]',
    },
    {
      label: 'Total Won',
      value: hasData ? `₹${formatCurrency(computed.totalWonAmount + computed.totalCashedOut)}` : '--',
      icon: TrendingUp,
      iconColor: 'text-[#22C55E]',
      iconBg: 'bg-[#22C55E]/15',
      accent: 'border-[#22C55E]/20',
      valueColor: 'text-[#22C55E]',
      trend: computed.totalWonAmount > 0 ? '↑' : '--',
      trendColor: 'text-[#22C55E]',
    },
    {
      label: 'Net Profit/Loss',
      value: hasData
        ? `${computed.profitLoss >= 0 ? '+' : ''}₹${formatCurrency(Math.abs(computed.profitLoss))}`
        : '--',
      icon: computed.profitLoss >= 0 ? TrendingUp : TrendingDown,
      iconColor: !hasData ? 'text-[#94A3B8]' : computed.profitLoss >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]',
      iconBg: !hasData ? 'bg-[#334155]' : computed.profitLoss >= 0 ? 'bg-[#22C55E]/15' : 'bg-[#EF4444]/15',
      accent: !hasData ? 'border-white/5' : computed.profitLoss >= 0 ? 'border-[#22C55E]/20' : 'border-[#EF4444]/20',
      valueColor: !hasData ? 'text-[#94A3B8]' : computed.profitLoss >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]',
      trend: hasData ? (computed.profitLoss >= 0 ? 'profit' : 'loss') : '',
      trendColor: !hasData ? 'text-[#94A3B8]' : computed.profitLoss >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]',
    },
  ];

  const sportEmojis: Record<string, string> = {
    Football: '⚽', Cricket: '🏏', Basketball: '🏀', Tennis: '🎾',
    Hockey: '🏒', Baseball: '⚾', Other: '🏅',
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Time Filter Tabs */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex gap-1 bg-[#0F172A] p-1 rounded-lg"
      >
        {TIME_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setActiveFilter(f.value)}
            className={cn(
              'flex-1 h-8 rounded-md text-[11px] font-semibold transition-all cursor-pointer',
              activeFilter === f.value
                ? 'bg-[#1E293B] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#94A3B8]',
            )}
          >
            {f.label}
          </button>
        ))}
      </motion.div>

      {/* Stats Cards Grid 2x2 */}
      <div className="grid grid-cols-2 gap-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, delay: idx * 0.06 }}
              className={cn(
                'relative bg-[#1E293B] rounded-xl border border-white/5 p-3.5 overflow-hidden',
                card.accent,
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
              <div className="relative flex items-start gap-3">
                <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', card.iconBg)}>
                  <Icon className={cn('w-[18px] h-[18px]', card.iconColor)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider leading-tight">
                    {card.label}
                  </p>
                  <p className={cn(
                    'text-lg font-bold leading-tight mt-0.5 tabular-nums truncate',
                    (card as any).valueColor || 'text-white',
                  )}>
                    {card.value}
                  </p>
                  {card.trend && card.trend !== '--' && (
                    <span className={cn('text-[9px] font-bold mt-0.5 inline-block', (card as any).trendColor)}>
                      {card.trend} this period
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Win Rate + Breakdown */}
      {hasData && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-[#1E293B] rounded-xl border border-white/5 p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-4 h-4 text-[#1C6FBF]" />
            <span className="text-xs font-semibold text-white">Win Rate</span>
          </div>

          <div className="flex items-center gap-6">
            {/* Circular progress */}
            <CircularProgress percentage={computed.winRate} color={winColor} />

            {/* Breakdown */}
            <div className="flex-1 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                  <span className="text-[11px] text-[#94A3B8]">Won</span>
                </div>
                <span className="text-sm font-bold text-[#22C55E] tabular-nums">{computed.wonCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                  <span className="text-[11px] text-[#94A3B8]">Lost</span>
                </div>
                <span className="text-sm font-bold text-[#EF4444] tabular-nums">{computed.lostCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FFB800]" />
                  <span className="text-[11px] text-[#94A3B8]">Pending</span>
                </div>
                <span className="text-sm font-bold text-[#FFB800] tabular-nums">{computed.pendingCount}</span>
              </div>
              <div className="pt-1 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[#64748B]">Settled</span>
                  <span className="text-[10px] font-bold text-[#94A3B8] tabular-nums">{computed.settledCount} bets</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Bet Distribution */}
      {hasData && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="bg-[#1E293B] rounded-xl border border-white/5 p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-[#3B9EFF]" />
            <span className="text-xs font-semibold text-white">Bet Distribution</span>
          </div>

          {/* Bet Type */}
          <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider mb-2">Bet Type</p>
          <div className="flex flex-col gap-2 mb-4">
            <HorizontalBar
              label="Single"
              value={computed.singleCount}
              max={Math.max(computed.singleCount, computed.accumCount, 1)}
              color="linear-gradient(90deg, #1C6FBF, #3B9EFF)"
              icon="🎯"
            />
            <HorizontalBar
              label="Accumulator"
              value={computed.accumCount}
              max={Math.max(computed.singleCount, computed.accumCount, 1)}
              color="linear-gradient(90deg, #FFB800, #E6A600)"
              icon="🎯"
            />
          </div>

          {/* Sport Distribution */}
          {computed.sportEntries.length > 0 && (
            <>
              <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider mb-2">By Sport</p>
              <div className="flex flex-col gap-2.5">
                {computed.sportEntries.slice(0, 5).map(([sport, count]) => (
                  <HorizontalBar
                    key={sport}
                    label={sport}
                    value={count}
                    max={computed.sportEntries[0]?.[1] || 1}
                    color="linear-gradient(90deg, #22C55E, #16A34A)"
                    icon={sportEmojis[sport] || '🏅'}
                  />
                ))}
              </div>
            </>
          )}
        </motion.div>
      )}

      {/* Recent Performance */}
      {hasData && <PerformanceDots bets={filteredBets} />}
    </div>
  );
}
