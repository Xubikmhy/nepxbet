'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import { allMatches } from '@/lib/mockData';
import type { Match } from '@/types';

// ─── Mock stat data for live matches ───────────────────────────────────────

interface LiveStats {
  match: Match;
  possession: [number, number];
  shots: [number, number];
  corners: [number, number];
}

function generateStats(match: Match): LiveStats {
  // Deterministic-ish stats based on match id
  const seed = match.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const homePoss = 45 + (seed % 20);
  const homeShots = 4 + (seed % 8);
  const awayShots = 2 + ((seed * 3) % 7);
  const homeCorners = 2 + (seed % 5);
  const awayCorners = 1 + ((seed * 2) % 4);

  return {
    match,
    possession: [homePoss, 100 - homePoss],
    shots: [homeShots, awayShots],
    corners: [homeCorners, awayCorners],
  };
}

// ─── Mini Stat Bar ─────────────────────────────────────────────────────────

function MiniStatBar({
  label,
  homeVal,
  awayVal,
  homeLabel,
  awayLabel,
}: {
  label: string;
  homeVal: number;
  awayVal: number;
  homeLabel?: string;
  awayLabel?: string;
}) {
  const total = homeVal + awayVal || 1;
  const homePercent = (homeVal / total) * 100;
  const awayPercent = (awayVal / total) * 100;

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-bold text-white tabular-nums">{homeLabel ?? homeVal}</span>
        <span className="text-[8px] text-[#64748B] uppercase tracking-wider">{label}</span>
        <span className="text-[9px] font-bold text-white/70 tabular-nums">{awayLabel ?? awayVal}</span>
      </div>
      <div className="flex h-1.5 rounded-full overflow-hidden bg-white/5">
        <div
          className="bg-[#1C6FBF] transition-all duration-500"
          style={{ width: `${homePercent}%` }}
        />
        <div
          className="bg-white/30 transition-all duration-500"
          style={{ width: `${awayPercent}%` }}
        />
      </div>
    </div>
  );
}

// ─── Single Stat Card ──────────────────────────────────────────────────────

function StatCard({ stats, index }: { stats: LiveStats; index: number }) {
  const { match, possession, shots, corners } = stats;
  const { homeTeam, awayTeam, score, liveData } = match;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: index * 0.1, ease: 'easeOut' }}
      className="min-w-[200px] shrink-0 bg-[#1E293B]/80 rounded-xl border border-white/5 p-3 flex flex-col gap-2.5"
    >
      {/* Match Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3 h-3 text-[#EF4444]" />
          <span className="text-[10px] font-semibold text-[#EF4444] tabular-nums">
            {liveData?.minute}&apos;
          </span>
        </div>
        <span className="text-[9px] text-[#64748B]">{liveData?.period}</span>
      </div>

      {/* Teams & Score */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-right flex-1 min-w-0">
          <p className="text-xs font-bold text-white truncate">{homeTeam.shortName}</p>
        </div>
        <div className="flex items-center gap-1.5 bg-black/30 rounded-lg px-2.5 py-1">
          <span className="text-sm font-bold text-white tabular-nums">{score.home}</span>
          <span className="text-[10px] text-[#64748B]">-</span>
          <span className="text-sm font-bold text-white tabular-nums">{score.away}</span>
        </div>
        <div className="text-left flex-1 min-w-0">
          <p className="text-xs font-bold text-white/70 truncate">{awayTeam.shortName}</p>
        </div>
      </div>

      {/* Mini Stats */}
      <div className="flex flex-col gap-1.5 pt-1 border-t border-white/5">
        <MiniStatBar
          label="Poss"
          homeVal={possession[0]}
          awayVal={possession[1]}
          homeLabel={`${possession[0]}%`}
          awayLabel={`${possession[1]}%`}
        />
        <MiniStatBar
          label="Shots"
          homeVal={shots[0]}
          awayVal={shots[1]}
        />
        <MiniStatBar
          label="Corners"
          homeVal={corners[0]}
          awayVal={corners[1]}
        />
      </div>
    </motion.div>
  );
}

// ─── Live Stats Bar Component ──────────────────────────────────────────────

export default function LiveStatsBar() {
  const liveStats = useMemo(() => {
    const liveMatches = allMatches.filter((m) => m.status === 'live');
    // Only show football live matches for stats (most relevant)
    const footballLive = liveMatches
      .filter((m) => m.sportId === 'football')
      .slice(0, 5);
    return footballLive.map(generateStats);
  }, []);

  if (liveStats.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex overflow-x-auto no-scrollbar gap-3 pb-1 -mx-1 px-1 border-l-2 border-[#EF4444] bg-gradient-to-r from-red-950/40 to-[#1E293B] rounded-r-xl p-3"
    >
      {liveStats.map((stats, i) => (
        <StatCard key={stats.match.id} stats={stats} index={i} />
      ))}
    </motion.div>
  );
}
