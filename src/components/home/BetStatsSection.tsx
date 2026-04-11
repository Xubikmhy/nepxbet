'use client';

import { useMemo, useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Trophy,
  TrendingUp,
  Flame,
  Target,
  Layers,
  Users,
  Zap,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useBettingStore } from '@/store/useBettingStore';

// ─── Animated Counter Hook ────────────────────────────────────────────────────

function useAnimatedNumber(target: number, duration = 800): number {
  const rafRef = useRef(0);
  const [display, setDisplay] = useState(target);
  const prevTargetRef = useRef(target);

  useEffect(() => {
    if (prevTargetRef.current === target) return;
    prevTargetRef.current = target;

    cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return display;
}

// ─── Circular Progress Ring ───────────────────────────────────────────────────

function ProgressRing({
  value,
  size = 56,
  strokeWidth = 4,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  const color =
    value >= 60 ? '#3FB950' : value >= 40 ? '#FFB800' : '#F85149';

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#1E293B"
        strokeWidth={strokeWidth}
      />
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
        transition={{ duration: 1, ease: [0.32, 0.72, 0, 1], delay: 0.3 }}
      />
    </svg>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  iconBg,
  label,
  value,
  subtext,
  delay = 0,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  label: string;
  value: string;
  subtext?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay, ease: [0.32, 0.72, 0, 1] }}
      whileTap={{ scale: 0.97 }}
      className="relative min-w-[130px] shrink-0 rounded-xl p-4 border border-white/10 overflow-hidden"
      style={{
        background: 'rgba(30, 41, 59, 0.6)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />

      <div className="relative z-10">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2.5 ${iconBg}`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
        <p className="text-[10px] text-[#94A3B8] font-medium uppercase tracking-wider mb-1">
          {label}
        </p>
        <p className="text-base font-bold text-white tabular-nums leading-tight">
          {value}
        </p>
        {subtext && (
          <p className="text-[9px] text-[#64748B] mt-1 truncate">{subtext}</p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Mock Community Stats (Guest Users) ───────────────────────────────────────

const MOCK_COMMUNITY_STATS = {
  totalBets: 14832,
  winRate: 47,
  mostBetSport: { name: 'Cricket', icon: Zap },
  biggestWin: 85420,
  streak: { type: 'win' as const, count: 7 },
  favoriteBetType: { name: 'Single', count: 10891 },
};

// ─── Main Component ────────────────────────────────────────────────────────────

export default function BetStatsSection() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const betStats = useUserStore((s) => s.betStats);
  const betHistory = useBettingStore((s) => s.betHistory);

  const stats = useMemo(() => {
    if (isAuthenticated) {
      const totalBets = betStats.totalBets;
      const winRate =
        totalBets > 0
          ? Math.round((betStats.won / totalBets) * 100)
          : 0;

      // Calculate biggest win from bet history
      let biggestWin = 0;
      for (const bet of betHistory) {
        if (bet.status === 'won' && bet.potentialWin > biggestWin) {
          biggestWin = bet.potentialWin;
        }
      }

      // Determine streak from bet history (last 10 bets)
      let streakCount = 0;
      let streakType: 'win' | 'loss' | null = null;
      const recentBets = betHistory.slice(0, 10);
      for (const bet of recentBets) {
        const isWin = bet.status === 'won';
        if (streakType === null) {
          streakType = isWin ? 'win' : 'loss';
          streakCount = 1;
        } else if ((isWin && streakType === 'win') || (!isWin && streakType === 'loss')) {
          streakCount++;
        } else {
          break;
        }
      }

      // Count singles vs accumulators
      let singleCount = 0;
      let accumCount = 0;
      for (const bet of betHistory) {
        if (bet.betType === 'single') singleCount++;
        else accumCount++;
      }

      return {
        totalBets,
        winRate,
        biggestWin,
        streak: {
          type: streakType ?? 'win',
          count: streakCount,
        },
        favoriteBetType: singleCount >= accumCount
          ? { name: 'Single', count: singleCount }
          : { name: 'Accumulator', count: accumCount },
      };
    }
    return MOCK_COMMUNITY_STATS;
  }, [isAuthenticated, betStats, betHistory]);

  const animatedTotalBets = useAnimatedNumber(stats.totalBets);
  const animatedBiggestWin = useAnimatedNumber(stats.biggestWin);

  const formatCurrency = (v: number) =>
    v >= 1000 ? `₹${(v / 1000).toFixed(1)}K` : `₹${v}`;

  const isGoodWinRate = stats.winRate >= 45;

  return (
    <section>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 className="w-4 h-4 text-[#1C6FBF]" />
        <h2 className="text-sm font-bold text-white uppercase tracking-wide">
          {isAuthenticated ? 'Your Stats' : 'Community Stats'}
        </h2>
        {isAuthenticated && isGoodWinRate && (
          <Trophy className="w-3.5 h-3.5 text-[#FFB800]" />
        )}
        <span className="text-[9px] text-[#64748B] ml-auto bg-white/5 px-2 py-0.5 rounded-full">
          {isAuthenticated ? 'Personal' : 'Mock'}
        </span>
      </div>

      {/* Horizontal scrollable stat cards */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
        {/* 1. Total Bets */}
        <StatCard
          icon={Target}
          iconBg="bg-[#1C6FBF]/20"
          label="Total Bets"
          value={animatedTotalBets.toLocaleString('en-IN')}
          subtext={isAuthenticated ? 'All time' : 'Platform-wide'}
          delay={0}
        />

        {/* 2. Win Rate (with progress ring) */}
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.06, ease: [0.32, 0.72, 0, 1] }}
          whileTap={{ scale: 0.97 }}
          className="relative min-w-[130px] shrink-0 rounded-xl p-4 border border-white/10 overflow-hidden"
          style={{
            background: 'rgba(30, 41, 59, 0.6)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#3FB950]/20">
                <TrendingUp className="w-4 h-4 text-[#3FB950]" />
              </div>
              <div className="relative">
                <ProgressRing value={stats.winRate} size={48} strokeWidth={3.5} />
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white tabular-nums">
                  {stats.winRate}%
                </span>
              </div>
            </div>
            <p className="text-[10px] text-[#94A3B8] font-medium uppercase tracking-wider mb-1">
              Win Rate
            </p>
            <p className="text-[9px] text-[#64748B]">
              {stats.winRate >= 60
                ? 'Hot streak! 🔥'
                : stats.winRate >= 45
                  ? 'Keep going'
                  : 'Room to improve'}
            </p>
          </div>
        </motion.div>

        {/* 3. Most Bet Sport */}
        <StatCard
          icon={Flame}
          iconBg="bg-[#FF4444]/20"
          label="Top Sport"
          value={stats === MOCK_COMMUNITY_STATS ? 'Cricket' : 'Football'}
          subtext={isAuthenticated ? 'Based on history' : 'Community favorite'}
          delay={0.12}
        />

        {/* 4. Biggest Win */}
        <StatCard
          icon={Trophy}
          iconBg="bg-[#FFB800]/20"
          label="Biggest Win"
          value={formatCurrency(animatedBiggestWin)}
          subtext={isAuthenticated ? 'Personal best' : 'Top winner'}
          delay={0.18}
        />

        {/* 5. Current Streak */}
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.24, ease: [0.32, 0.72, 0, 1] }}
          whileTap={{ scale: 0.97 }}
          className="relative min-w-[130px] shrink-0 rounded-xl p-4 border border-white/10 overflow-hidden"
          style={{
            background: 'rgba(30, 41, 59, 0.6)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
          <div className="relative z-10">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2.5 bg-[#3B9EFF]/20">
              <Zap className="w-4 h-4 text-[#3B9EFF]" />
            </div>
            <p className="text-[10px] text-[#94A3B8] font-medium uppercase tracking-wider mb-1">
              Streak
            </p>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold text-white tabular-nums leading-tight">
                {stats.streak.count}
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  stats.streak.type === 'win'
                    ? 'bg-[#3FB950]/20 text-[#3FB950]'
                    : 'bg-[#F85149]/20 text-[#F85149]'
                }`}
              >
                {stats.streak.type === 'win' ? 'W' : 'L'}
              </span>
            </div>
            <p className="text-[9px] text-[#64748B] mt-1">
              {stats.streak.type === 'win' ? 'Wins in a row' : 'Losses in a row'}
            </p>
          </div>
        </motion.div>

        {/* 6. Favorite Bet Type */}
        <StatCard
          icon={Layers}
          iconBg="bg-[#A855F7]/20"
          label="Fav. Bet Type"
          value={stats.favoriteBetType.name}
          subtext={`${stats.favoriteBetType.count.toLocaleString('en-IN')} bets`}
          delay={0.3}
        />
      </div>
    </section>
  );
}
