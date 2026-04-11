'use client';

import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { Trophy, ChevronRight, Clock } from 'lucide-react';
import { allMatches } from '@/lib/mockData';
import type { Match } from '@/types';
import OddsButton from '@/components/betting/OddsButton';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';
import ClientTime from '@/components/ui/ClientTime';

// ─── Format time helpers (memoized for ClientTime) ───────────────────────

const formatStartTime = (iso: string): string => {
  const date = new Date(iso);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const formatTimeUntil = (iso: string): string => {
  const diff = new Date(iso).getTime() - Date.now();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 24) return `${Math.floor(hours / 24)}d`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
};

// ─── Popular Match Card ─────────────────────────────────────────────────────

function PopularMatchCard({ match }: { match: Match }) {
  const primaryMarket = match.markets[0];
  const outcomes = primaryMarket?.outcomes.slice(0, 3) ?? [];
  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;
  const marketName = primaryMarket?.displayName ?? 'Match Odds';

  const formatTime = useCallback((iso: string) => formatTimeUntil(iso), []);
  const formatStart = useCallback((iso: string) => formatStartTime(iso), []);

  return (
    <motion.div
      whileHover={{
        y: -2,
        boxShadow: '0 8px 24px -4px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.08)',
      }}
      whileTap={{ scale: 0.98 }}
      transition={{ ...SPRING_CONFIGS.gentle }}
      className="bg-[#1E293B] rounded-xl p-3 border border-white/5 hover:border-white/10 transition-all duration-200"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] text-[#64748B] truncate max-w-[75%]">
          {match.leagueName}
        </span>
        <div className="flex items-center gap-1 text-[#64748B]">
          <Clock className="w-3 h-3" />
          <span className="text-[10px] tabular-nums">
            <ClientTime iso={match.startTime} formatter={formatStart} />
          </span>
        </div>
      </div>

      {/* Teams */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-medium text-white truncate">
          {match.homeTeam.shortName}
        </span>
        <span className="text-[10px] text-[#64748B]">vs</span>
        <span className="text-xs font-medium text-white truncate text-right">
          {match.awayTeam.shortName}
        </span>
      </div>

      {/* Time until + Badges */}
      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-[10px] text-[#3B9EFF] font-semibold">
          Starts in <ClientTime iso={match.startTime} formatter={formatTime} />
        </span>
        {match.featured && (
          <span className="inline-flex items-center gap-0.5 text-[8px] bg-[#3B9EFF]/15 text-[#3B9EFF] px-1.5 py-0.5 rounded-full font-semibold">
            <span>🔥</span> Trending
          </span>
        )}
      </div>

      {/* Odds */}
      <div className="flex gap-1">
        {outcomes.map((outcome) => (
          <div key={outcome.id} className="flex-1">
            <OddsButton
              outcome={outcome}
              matchId={match.id}
              matchName={matchName}
              marketName={marketName}
              compact
            />
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Section Component ───────────────────────────────────────────────────────

export default function PopularBetsSection() {
  const popularMatches = allMatches
    .filter((m) => m.featured && m.status === 'upcoming')
    .slice(0, 4);

  // Fallback: if not enough featured upcoming, add some upcoming
  const matches =
    popularMatches.length >= 2
      ? popularMatches
      : [
          ...popularMatches,
          ...allMatches
            .filter((m) => m.status === 'upcoming' && !m.featured)
            .slice(0, 4 - popularMatches.length),
        ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_TIMING.slow / 1000, delay: 0.2 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#3B9EFF]" />
          <h2 className="text-sm font-bold text-white">Popular Bets</h2>
        </div>
        <button className="flex items-center gap-0.5 text-xs text-[#94A3B8] hover:text-[#1C6FBF] transition-colors duration-150">
          See All
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Responsive grid: 1 col mobile, 2 col tablet, 3 col desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {matches.map((match, i) => (
          <motion.div
            key={match.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              ...SPRING_CONFIGS.gentle,
              delay: i * 0.06,
            }}
          >
            <PopularMatchCard match={match} />
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
