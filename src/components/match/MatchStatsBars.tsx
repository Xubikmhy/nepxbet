'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMatchStore } from '@/store/useMatchStore';

// ─── Types ──────────────────────────────────────────────────────────────────────

interface StatCategory {
  label: string;
  home: number;
  away: number;
  isPercentage?: boolean;
  maxValue?: number;
}

interface MatchStatsBarsProps {
  matchId: string;
}

// ─── Deterministic Mock Data Generator ─────────────────────────────────────────

function generateStats(matchId: string, homeScore: number, awayScore: number): StatCategory[] {
  const seed = matchId.charCodeAt(matchId.length - 1) + (matchId.charCodeAt(0) * 3);
  const variation = (seed % 10) - 5;
  const homePoss = Math.min(72, Math.max(28, 52 + variation));

  return [
    {
      label: 'Possession',
      home: homePoss,
      away: 100 - homePoss,
      isPercentage: true,
      maxValue: 100,
    },
    {
      label: 'Shots',
      home: homeScore + 2 + (seed % 7),
      away: awayScore + 1 + ((seed + 3) % 6),
    },
    {
      label: 'Shots on Target',
      home: homeScore + 1 + (seed % 4),
      away: awayScore + 1 + ((seed + 2) % 3),
    },
    {
      label: 'Corners',
      home: 2 + (seed % 5),
      away: 1 + ((seed + 1) % 4),
    },
    {
      label: 'Fouls',
      home: 8 + (seed % 7),
      away: 6 + ((seed + 2) % 8),
    },
    {
      label: 'Offsides',
      home: 1 + (seed % 4),
      away: (seed + 3) % 4,
    },
  ];
}

// ─── Animation Variants ────────────────────────────────────────────────────────

const staggerContainer = {
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const rowVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.32, 0.72, 0, 1] as [number, number, number, number] } },
};

// ─── Sub-component: Single Stat Bar ─────────────────────────────────────────────

function StatBarRow({
  stat,
  index,
}: {
  stat: StatCategory;
  index: number;
}) {
  const max = (stat.maxValue ?? (stat.home + stat.away)) || 1;
  const homePct = (stat.home / max) * 100;
  const awayPct = (stat.away / max) * 100;
  const homeWins = stat.home > stat.away;
  const awayWins = stat.away > stat.home;
  const suffix = stat.isPercentage ? '%' : '';

  return (
    <motion.div variants={rowVariants} className="flex flex-col gap-1">
      {/* Label */}
      <div className="flex items-center justify-between">
        <span className="text-[9px] text-[#64748B] uppercase tracking-wider font-medium">
          {stat.label}
        </span>
      </div>

      {/* Bar Row */}
      <div className="flex items-center gap-2">
        {/* Home value */}
        <span
          className={`text-xs font-bold tabular-nums w-8 text-right shrink-0 ${
            homeWins ? 'text-white' : 'text-[#94A3B8]'
          }`}
        >
          {stat.home}{suffix}
        </span>

        {/* Dual bar container */}
        <div className="flex-1 h-2 bg-[#1E293B] rounded-full overflow-hidden flex gap-px">
          {/* Home bar — grows from left */}
          <motion.div
            className="h-full rounded-l-full"
            style={{ backgroundColor: '#1C6FBF' }}
            initial={{ width: 0 }}
            animate={{ width: `${homePct}%` }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1] as [number, number, number, number], delay: 0.15 + index * 0.08 }}
          />
          {/* Away bar — grows from right */}
          <motion.div
            className="h-full rounded-r-full"
            style={{ backgroundColor: '#F85149' }}
            initial={{ width: 0 }}
            animate={{ width: `${awayPct}%` }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1] as [number, number, number, number], delay: 0.15 + index * 0.08 }}
          />
        </div>

        {/* Away value */}
        <span
          className={`text-xs font-bold tabular-nums w-8 text-left shrink-0 ${
            awayWins ? 'text-white' : 'text-[#94A3B8]'
          }`}
        >
          {stat.away}{suffix}
        </span>
      </div>
    </motion.div>
  );
}

// ─── Momentum Indicator ─────────────────────────────────────────────────────────

function MomentumIndicator({ homeAdvantage }: { homeAdvantage: number }) {
  // homeAdvantage: -100 (full away) to +100 (full home), 0 = balanced
  const clampedAdvantage = Math.max(-100, Math.min(100, homeAdvantage));
  const indicatorPosition = 50 + clampedAdvantage / 2; // 0 to 100

  return (
    <motion.div
      variants={rowVariants}
      className="mt-2 pt-3 border-t border-[#2A2D42]/60"
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[9px] text-[#64748B] uppercase tracking-wider font-medium">
          Momentum
        </span>
      </div>
      <div className="relative h-2.5 bg-[#1E293B] rounded-full overflow-hidden">
        {/* Gradient background */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'linear-gradient(to right, #1C6FBF, #334155 50%, #F85149)',
          }}
        />
        {/* Center line */}
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-white/20" />
        {/* Indicator dot */}
        <motion.div
          className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white bg-[#FFB800] shadow-[0_0_8px_rgba(255,184,0,0.6)]"
          initial={{ left: '50%' }}
          animate={{ left: `${indicatorPosition}%` }}
          transition={{ duration: 1.2, ease: [0.32, 0.72, 0, 1] as [number, number, number, number], delay: 0.5 }}
        />
      </div>
      <div className="flex items-center justify-between mt-1">
        <span className="text-[8px] font-semibold text-[#1C6FBF]">HOME</span>
        <span className="text-[8px] font-semibold text-[#F85149]">AWAY</span>
      </div>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function MatchStatsBars({ matchId }: MatchStatsBarsProps) {
  const matches = useMatchStore((s) => s.matches);
  const match = matches[matchId];

  const homeTeam = match?.homeTeam.shortName ?? '';
  const awayTeam = match?.awayTeam.shortName ?? '';
  const homeScore = match?.score.home ?? 0;
  const awayScore = match?.score.away ?? 0;

  const stats = useMemo(
    () => generateStats(matchId, homeScore, awayScore),
    [matchId, homeScore, awayScore]
  );

  // Calculate momentum based on stats differential
  const momentum = useMemo(() => {
    const seed = matchId.charCodeAt(matchId.length - 1) + (matchId.charCodeAt(0) * 3);
    // Weighted score: possession + shots*2 + shotsOnTarget*3 + corners - fouls
    const possDiff = stats[0].home - stats[0].away;
    const shotsDiff = (stats[1].home - stats[1].away) * 2;
    const sotDiff = (stats[2].home - stats[2].away) * 3;
    const cornerDiff = (stats[3].home - stats[3].away) * 1.5;
    const foulDiff = (stats[4].home - stats[4].away) * -0.5;
    const raw = possDiff + shotsDiff + sotDiff + cornerDiff + foulDiff;
    const normalized = Math.max(-100, Math.min(100, raw + (seed % 10 - 5)));
    return normalized;
  }, [matchId, stats]);

  if (!match) return null;

  const isLive = match.status === 'live';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-[#1A1D2E] rounded-xl border border-[#2A2D42] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2D42]/60">
        <div className="flex items-center gap-2">
          <span className="text-sm">{'\uD83D\uDCCA'}</span>
          <span className="text-[11px] font-bold text-white uppercase tracking-wider">
            Statistics
          </span>
        </div>
        {isLive && (
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#F85149] animate-pulse" />
            <span className="text-[9px] text-[#F85149] font-semibold">LIVE</span>
          </div>
        )}
      </div>

      {/* Team names row */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#2A2D42]/30">
        <span className="flex-1 text-right text-[10px] font-bold text-[#1C6FBF] truncate">{homeTeam}</span>
        <div className="flex items-center gap-1">
          <span className="text-sm font-black text-white tabular-nums">{homeScore}</span>
          <span className="text-[10px] text-[#64748B]">-</span>
          <span className="text-sm font-black text-white tabular-nums">{awayScore}</span>
        </div>
        <span className="flex-1 text-left text-[10px] font-bold text-[#F85149] truncate">{awayTeam}</span>
      </div>

      {/* Stats Bars */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="px-4 py-3 flex flex-col gap-3"
      >
        {stats.map((stat, idx) => (
          <StatBarRow key={stat.label} stat={stat} index={idx} />
        ))}
        <MomentumIndicator homeAdvantage={momentum} />
      </motion.div>
    </motion.div>
  );
}
