'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMatchStore } from '@/store/useMatchStore';
import type { Match } from '@/types';

// ─── Types ──────────────────────────────────────────────────────────────────────

interface MatchStatsPanelProps {
  matchId: string;
}

interface GoalEvent {
  minute: number;
  team: 'home' | 'away';
  scorer: string;
  isPenalty?: boolean;
}

interface MockStats {
  possession: { home: number; away: number };
  shotsOnTarget: { home: number; away: number };
  shotsOffTarget: { home: number; away: number };
  corners: { home: number; away: number };
  yellowCards: { home: number; away: number };
  redCards: { home: number; away: number };
  goalEvents: GoalEvent[];
}

// ─── Deterministic Mock Data Generator ─────────────────────────────────────────

function generateMockStats(matchId: string, match: Match | undefined): MockStats {
  const seed = matchId.charCodeAt(matchId.length - 1) + matchId.charCodeAt(0);
  const variation = (seed % 10) - 5;
  const baseHome = 52 + variation;
  const homePoss = Math.min(70, Math.max(30, baseHome));

  const homeTeam = match?.homeTeam.shortName ?? 'Home';
  const awayTeam = match?.awayTeam.shortName ?? 'Away';
  const homeScore = match?.score.home ?? 0;
  const awayScore = match?.score.away ?? 0;

  // Generate goal events based on actual score
  const goalEvents: GoalEvent[] = [];
  const scorersHome = ['Player A', 'Player B', 'Player C', 'Player D', 'Player E'];
  const scorersAway = ['Player F', 'Player G', 'Player H', 'Player I', 'Player J'];

  let minuteCursor = 5 + (seed % 15);
  for (let i = 0; i < homeScore; i++) {
    goalEvents.push({
      minute: Math.min(90, minuteCursor + i * (8 + (seed + i * 3) % 12)),
      team: 'home',
      scorer: scorersHome[i % scorersHome.length],
      isPenalty: i === 0 && seed % 7 === 0,
    });
  }
  minuteCursor = 3 + ((seed + 4) % 12);
  for (let i = 0; i < awayScore; i++) {
    goalEvents.push({
      minute: Math.min(90, minuteCursor + i * (10 + (seed + i * 5) % 14)),
      team: 'away',
      scorer: scorersAway[i % scorersAway.length],
      isPenalty: i === 0 && (seed + 3) % 7 === 0,
    });
  }
  goalEvents.sort((a, b) => a.minute - b.minute);

  return {
    possession: { home: homePoss, away: 100 - homePoss },
    shotsOnTarget: { home: homeScore + 2 + (seed % 4), away: awayScore + 1 + ((seed + 2) % 4) },
    shotsOffTarget: { home: 3 + (seed % 5), away: 2 + ((seed + 3) % 5) },
    corners: { home: 2 + (seed % 4), away: 1 + ((seed + 1) % 3) },
    yellowCards: { home: Math.min(3, (seed % 3)), away: Math.min(3, ((seed + 2) % 3)) },
    redCards: { home: seed % 5 === 0 ? 1 : 0, away: (seed + 3) % 5 === 0 ? 1 : 0 },
    goalEvents,
  };
}

// ─── Animation helpers ─────────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.32, 0.72, 0, 1] as [number, number, number, number] },
  },
};

const staggerContainer = {
  visible: {
    transition: { staggerChildren: 0.06, delayChildren: 0.15 },
  },
};

const rowVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};

// ─── Sub-components ────────────────────────────────────────────────────────────

function ComparisonBar({
  label,
  home,
  away,
  delay = 0,
}: {
  label: string;
  home: number;
  away: number;
  delay?: number;
}) {
  const total = home + away || 1;
  const homePct = (home / total) * 100;

  return (
    <motion.div
      variants={rowVariants}
      className="flex items-center gap-3 py-1.5"
    >
      <span className="text-sm font-bold text-white tabular-nums w-8 text-right shrink-0">
        {home}
      </span>
      <div className="flex-1 flex flex-col gap-0.5">
        <div className="h-1.5 bg-[#1E293B] rounded-full overflow-hidden flex">
          <motion.div
            className="h-full bg-[#1C6FBF] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${homePct}%` }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1] as [number, number, number, number], delay: 0.3 + delay }}
          />
          <motion.div
            className="h-full bg-[#F85149] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${100 - homePct}%` }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1] as [number, number, number, number], delay: 0.3 + delay }}
          />
        </div>
        <span className="text-[9px] text-[#64748B] text-center leading-tight">{label}</span>
      </div>
      <span className="text-sm font-bold text-white tabular-nums w-8 text-left shrink-0">
        {away}
      </span>
    </motion.div>
  );
}

function StatCount({
  label,
  home,
  away,
  delay = 0,
}: {
  label: string;
  home: number;
  away: number;
  delay?: number;
}) {
  return (
    <motion.div variants={rowVariants} className="flex items-center gap-3 py-1.5">
      <span className="text-sm font-bold text-white tabular-nums w-8 text-right shrink-0">
        {home}
      </span>
      <div className="flex-1 flex items-center justify-center">
        <span className="text-[9px] text-[#64748B] uppercase tracking-wider font-medium">
          {label}
        </span>
      </div>
      <span className="text-sm font-bold text-white tabular-nums w-8 text-left shrink-0">
        {away}
      </span>
    </motion.div>
  );
}

function CardsRow({
  yellow,
  red,
}: {
  yellow: { home: number; away: number };
  red: { home: number; away: number };
}) {
  return (
    <motion.div variants={rowVariants} className="flex items-center gap-3 py-1.5">
      {/* Home cards */}
      <div className="w-8 flex justify-end gap-0.5 shrink-0 flex-wrap">
        {Array.from({ length: yellow.home }).map((_, i) => (
          <div key={`yh-${i}`} className="w-2.5 h-3 rounded-sm bg-yellow-400" />
        ))}
        {Array.from({ length: red.home }).map((_, i) => (
          <div key={`rh-${i}`} className="w-2.5 h-3 rounded-sm bg-[#F85149]" />
        ))}
      </div>
      <div className="flex-1 flex items-center justify-center">
        <span className="text-[9px] text-[#64748B] uppercase tracking-wider font-medium">
          Cards
        </span>
      </div>
      {/* Away cards */}
      <div className="w-8 flex justify-start gap-0.5 shrink-0 flex-wrap">
        {Array.from({ length: yellow.away }).map((_, i) => (
          <div key={`ya-${i}`} className="w-2.5 h-3 rounded-sm bg-yellow-400" />
        ))}
        {Array.from({ length: red.away }).map((_, i) => (
          <div key={`ra-${i}`} className="w-2.5 h-3 rounded-sm bg-[#F85149]" />
        ))}
      </div>
    </motion.div>
  );
}

function GoalTimeline({ events }: { events: GoalEvent[] }) {
  if (events.length === 0) return null;

  return (
    <motion.div variants={rowVariants} className="pt-2 pb-1">
      <p className="text-[9px] text-[#64748B] uppercase tracking-wider font-medium mb-2 text-center">
        Goal Timeline
      </p>
      <div className="relative">
        {/* Timeline bar */}
        <div className="h-1 bg-[#1E293B] rounded-full mx-4 relative">
          {/* 45' marker */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-2.5 bg-[#334155] rounded-full" />
        </div>

        {/* Goal markers */}
        <div className="flex justify-between px-2 mt-0.5">
          {events.map((event, idx) => {
            const leftPct = (event.minute / 90) * 100;
            return (
              <motion.div
                key={idx}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6 + idx * 0.1, type: 'spring', stiffness: 400, damping: 15 }}
                className="absolute flex flex-col items-center"
                style={{
                  left: `${leftPct}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                {/* Football icon */}
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] -mt-[14px] ${
                    event.team === 'home'
                      ? 'bg-[#1C6FBF] text-white'
                      : 'bg-[#F85149] text-white'
                  }`}
                  title={`${event.scorer} ${event.minute}'${event.isPenalty ? ' (P)' : ''}`}
                >
                  ⚽
                </div>
                {/* Minute label */}
                <span className="text-[7px] text-[#94A3B8] tabular-nums mt-0.5 whitespace-nowrap font-medium">
                  {event.minute}&apos;{event.isPenalty ? '(P)' : ''}
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* Minute labels */}
        <div className="flex justify-between px-4 mt-5">
          <span className="text-[7px] text-[#64748B] tabular-nums">0&apos;</span>
          <span className="text-[7px] text-[#64748B] tabular-nums">45&apos;</span>
          <span className="text-[7px] text-[#64748B] tabular-nums">90&apos;</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function MatchStatsPanel({ matchId }: MatchStatsPanelProps) {
  const matches = useMatchStore((s) => s.matches);
  const match = matches[matchId];

  const homeTeam = match?.homeTeam.shortName ?? '';
  const awayTeam = match?.awayTeam.shortName ?? '';

  const stats = useMemo(() => generateMockStats(matchId, match), [matchId, match]);

  if (!match) return null;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="bg-[#1A1D2E] rounded-xl border border-[#2A2D42] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2D42]/60">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#3B9EFF] animate-pulse" />
          <span className="text-[11px] font-bold text-white uppercase tracking-wider">
            Match Statistics
          </span>
        </div>
        <span className="text-[9px] text-[#64748B] font-medium">
          {match.status === 'live' ? 'Live' : 'Full Time'}
        </span>
      </div>

      {/* Team names */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-[#2A2D42]/40">
        <span className="text-[10px] font-semibold text-[#1C6FBF] w-8 text-right truncate shrink-0">
          {homeTeam}
        </span>
        <div className="flex-1" />
        <span className="text-[10px] font-semibold text-[#F85149] w-8 text-left truncate shrink-0">
          {awayTeam}
        </span>
      </div>

      {/* Stats Rows */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="px-4 py-2 flex flex-col gap-0.5"
      >
        <ComparisonBar
          label="Possession %"
          home={stats.possession.home}
          away={stats.possession.away}
          delay={0}
        />
        <ComparisonBar
          label="Shots on Target"
          home={stats.shotsOnTarget.home}
          away={stats.shotsOnTarget.away}
          delay={0.05}
        />
        <ComparisonBar
          label="Shots off Target"
          home={stats.shotsOffTarget.home}
          away={stats.shotsOffTarget.away}
          delay={0.1}
        />
        <StatCount
          label="Corners"
          home={stats.corners.home}
          away={stats.corners.away}
          delay={0.15}
        />
        <CardsRow
          yellow={stats.yellowCards}
          red={stats.redCards}
        />

        {/* Divider */}
        <div className="border-t border-[#2A2D42]/60 my-1" />

        {/* Goal Timeline */}
        <GoalTimeline events={stats.goalEvents} />
      </motion.div>
    </motion.div>
  );
}
