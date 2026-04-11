'use client';

import { useMemo } from 'react';
import { motion, useSpring } from 'framer-motion';
import { useMatchStore } from '@/store/useMatchStore';
import type { Match } from '@/types';
import { SportId } from '@/types';
import { ANIMATION_TIMING, SPRING_CONFIGS } from '@/lib/constants';

// ─── Stat Row Definition ───────────────────────────────────────────────────

interface StatRow {
  label: string;
  homeVal: number;
  awayVal: number;
  homeSuffix?: string;
  awaySuffix?: string;
}

// ─── Generate stats for a match based on sport ─────────────────────────────

function generateMatchStats(match: Match): StatRow[] {
  const seed = match.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const score = match.score;

  switch (match.sportId) {
    case SportId.Football:
      return [
        {
          label: 'Possession',
          homeVal: 45 + (seed % 20),
          awayVal: 35 + ((seed * 3) % 20),
          homeSuffix: '%',
          awaySuffix: '%',
        },
        {
          label: 'Shots on Target',
          homeVal: 2 + (seed % 6),
          awayVal: 1 + ((seed * 2) % 5),
        },
        {
          label: 'Dangerous Attacks',
          homeVal: 15 + (seed % 30),
          awayVal: 10 + ((seed * 3) % 25),
        },
        {
          label: 'Corners',
          homeVal: 1 + (seed % 6),
          awayVal: 1 + ((seed * 2) % 5),
        },
      ];

    case SportId.Cricket: {
      const totalOvers = match.liveData?.minute ?? 15;
      const homeRunRate = totalOvers > 0 ? parseFloat((score.home / totalOvers).toFixed(2)) : 0;
      const awayInningsProgress = totalOvers > 0 ? parseFloat((score.away / Math.max(totalOvers - 3, 1)).toFixed(2)) : 0;
      return [
        {
          label: 'Run Rate',
          homeVal: Math.round(homeRunRate * 100) / 100,
          awayVal: Math.round(awayInningsProgress * 100) / 100,
        },
        {
          label: 'Wickets Fallen',
          homeVal: match.liveData?.period === '2nd Innings' ? 3 + (seed % 5) : 0,
          awayVal: 2 + (seed % 6),
        },
        {
          label: 'Overs Bowled',
          homeVal: totalOvers,
          awayVal: Math.max(totalOvers - 3, 1),
        },
      ];
    }

    case SportId.Basketball:
      return [
        {
          label: 'Points / Quarter',
          homeVal: Math.round(score.home / 4),
          awayVal: Math.round(score.away / 4),
        },
        {
          label: 'Assists',
          homeVal: 8 + (seed % 15),
          awayVal: 6 + ((seed * 2) % 12),
        },
        {
          label: 'Rebounds',
          homeVal: 20 + (seed % 20),
          awayVal: 18 + ((seed * 3) % 18),
        },
      ];

    case SportId.Tennis:
      return [
        {
          label: 'Aces',
          homeVal: 2 + (seed % 8),
          awayVal: 1 + ((seed * 2) % 6),
        },
        {
          label: 'Winners',
          homeVal: 10 + (seed % 20),
          awayVal: 8 + ((seed * 3) % 18),
        },
        {
          label: 'Unforced Errors',
          homeVal: 5 + (seed % 12),
          awayVal: 6 + ((seed * 2) % 10),
        },
      ];

    default:
      return [];
  }
}

// ─── Animated Stat Row ─────────────────────────────────────────────────────

function AnimatedStatRow({
  stat,
  index,
  accentColor,
}: {
  stat: StatRow;
  index: number;
  accentColor: string;
}) {
  const total = stat.homeVal + stat.awayVal || 1;
  const homePercent = (stat.homeVal / total) * 100;
  const awayPercent = (stat.awayVal / total) * 100;

  // Use spring animation for the bar widths
  const springHome = useSpring(0, { ...SPRING_CONFIGS.smooth, duration: 0.6 });
  const springAway = useSpring(0, { ...SPRING_CONFIGS.smooth, duration: 0.6 });

  // We trigger the animation by setting the values after mount
  // The spring values are used via motion.div's `style` prop
  const homeDisplay = stat.homeSuffix ? `${stat.homeVal}${stat.homeSuffix}` : String(stat.homeVal);
  const awayDisplay = stat.awaySuffix ? `${stat.awayVal}${stat.awaySuffix}` : String(stat.awayVal);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: ANIMATION_TIMING.normal / 1000,
        delay: index * 0.08,
        ease: 'easeOut' as const,
      }}
      className="flex flex-col gap-[3px]"
    >
      <div className="flex items-center justify-between">
        <motion.span
          key={`h-${stat.homeVal}`}
          initial={{ scale: 1.3, color: '#3B9EFF' }}
          animate={{ scale: 1, color: '#FFFFFF' }}
          transition={{ ...SPRING_CONFIGS.bouncy }}
          className="text-[9px] font-bold tabular-nums min-w-[28px] text-right"
        >
          {homeDisplay}
        </motion.span>
        <span className="text-[8px] text-[#64748B] uppercase tracking-wider px-1 flex-shrink-0">
          {stat.label}
        </span>
        <motion.span
          key={`a-${stat.awayVal}`}
          initial={{ scale: 1.3, color: '#3B9EFF' }}
          animate={{ scale: 1, color: 'rgba(255,255,255,0.7)' }}
          transition={{ ...SPRING_CONFIGS.bouncy }}
          className="text-[9px] font-bold tabular-nums min-w-[28px] text-left"
        >
          {awayDisplay}
        </motion.span>
      </div>
      <div className="flex h-[5px] rounded-full overflow-hidden bg-white/5 gap-[2px]">
        <motion.div
          className="h-full rounded-l-full"
          style={{ backgroundColor: accentColor }}
          initial={{ width: 0 }}
          animate={{ width: `${homePercent}%` }}
          transition={{
            duration: (ANIMATION_TIMING.slow / 1000),
            delay: index * 0.08,
            ease: 'easeOut' as const,
          }}
        />
        <motion.div
          className="h-full rounded-r-full bg-white/25"
          initial={{ width: 0 }}
          animate={{ width: `${awayPercent}%` }}
          transition={{
            duration: (ANIMATION_TIMING.slow / 1000),
            delay: index * 0.08 + 0.05,
            ease: 'easeOut' as const,
          }}
        />
      </div>
    </motion.div>
  );
}

// ─── Sport Accent Colors ───────────────────────────────────────────────────

const SPORT_ACCENTS: Record<string, string> = {
  [SportId.Football]: '#22C55E',
  [SportId.Cricket]: '#1C6FBF',
  [SportId.Basketball]: '#F97316',
  [SportId.Tennis]: '#EAB308',
};

// ─── Main Component ────────────────────────────────────────────────────────

interface LiveMatchStatsBarProps {
  match: Match;
  compact?: boolean;
}

export default function LiveMatchStatsBar({ match, compact = false }: LiveMatchStatsBarProps) {
  const stats = useMemo(() => generateMatchStats(match), [match]);
  const accentColor = SPORT_ACCENTS[match.sportId] || '#1C6FBF';

  if (stats.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: ANIMATION_TIMING.normal / 1000,
        ease: 'easeOut' as const,
      }}
      className={`
        bg-[#1E293B] rounded-lg border border-white/5 overflow-hidden
        ${compact ? 'p-2.5 gap-1.5' : 'p-3 gap-2'}
        flex flex-col
      `}
      style={{ borderLeft: `2px solid ${accentColor}` }}
    >
      {stats.map((stat, i) => (
        <AnimatedStatRow key={stat.label} stat={stat} index={i} accentColor={accentColor} />
      ))}
    </motion.div>
  );
}
