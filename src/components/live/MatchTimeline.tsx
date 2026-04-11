'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { Match } from '@/types';
import { SportId } from '@/types';
import { ANIMATION_TIMING, SPRING_CONFIGS } from '@/lib/constants';

// ─── Event Types ───────────────────────────────────────────────────────────

interface TimelineEvent {
  id: string;
  icon: string;
  label: string;
  minute: number | string;
  isHome: boolean;
}

// ─── Generate mock events based on sport, score, and minute ────────────────

function generateFootballEvents(match: Match): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  const score = match.score;
  const minute = match.liveData?.minute ?? 0;
  const seed = match.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);

  // Generate goal events based on score
  const homeGoals = score.home;
  const awayGoals = score.away;
  let eventId = 0;

  for (let i = 0; i < homeGoals; i++) {
    const goalMin = Math.min(Math.floor((i + 1) * (45 / (homeGoals + 1)) + (seed % 10)), minute);
    events.push({
      id: `goal-h-${eventId++}`,
      icon: '⚽',
      label: 'Goal',
      minute: goalMin,
      isHome: true,
    });
  }

  for (let i = 0; i < awayGoals; i++) {
    const goalMin = Math.min(Math.floor((i + 1) * (45 / (awayGoals + 1)) + ((seed * 2) % 15)), minute);
    events.push({
      id: `goal-a-${eventId++}`,
      icon: '⚽',
      label: 'Goal',
      minute: goalMin,
      isHome: false,
    });
  }

  // Yellow cards
  const yellowCount = 1 + (seed % 4);
  for (let i = 0; i < yellowCount; i++) {
    const cardMin = Math.floor((i * 20) + (seed % 15) + 5);
    if (cardMin <= minute) {
      events.push({
        id: `yc-${eventId++}`,
        icon: '🟨',
        label: 'Yellow Card',
        minute: cardMin,
        isHome: i % 2 === 0,
      });
    }
  }

  // Substitutions (1-2)
  const subCount = minute > 45 ? 1 + (seed % 2) : 0;
  for (let i = 0; i < subCount; i++) {
    const subMin = 46 + i * 20;
    if (subMin <= minute) {
      events.push({
        id: `sub-${eventId++}`,
        icon: '🔄',
        label: 'Substitution',
        minute: subMin,
        isHome: i % 2 === 0,
      });
    }
  }

  return events.sort((a, b) => (a.minute as number) - (b.minute as number)).slice(-8);
}

function generateCricketEvents(match: Match): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  const score = match.score;
  const minute = match.liveData?.minute ?? 0;
  const seed = match.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  let eventId = 0;

  // Wickets - approximate based on score and overs
  const wicketCount = Math.floor(score.away / 30);
  for (let i = 0; i < Math.min(wicketCount, 6); i++) {
    const wicketOver = (i + 1) * 3 + (seed % 2);
    if (wicketOver <= minute) {
      events.push({
        id: `wick-${eventId++}`,
        icon: '💥',
        label: 'Wicket',
        minute: `Ov ${wicketOver}`,
        isHome: false,
      });
    }
  }

  // Fours
  const fourCount = Math.floor(score.home / 25) + (seed % 3);
  for (let i = 0; i < Math.min(fourCount, 5); i++) {
    const over = (i * 2) + 1 + (seed % 2);
    if (over <= minute) {
      events.push({
        id: `four-${eventId++}`,
        icon: '🏃',
        label: 'Four',
        minute: `Ov ${over}`,
        isHome: true,
      });
    }
  }

  // Sixes
  const sixCount = Math.floor(score.home / 60) + (seed % 2);
  for (let i = 0; i < Math.min(sixCount, 4); i++) {
    const over = (i * 3) + 2;
    if (over <= minute) {
      events.push({
        id: `six-${eventId++}`,
        icon: '🚀',
        label: 'Six',
        minute: `Ov ${over}`,
        isHome: true,
      });
    }
  }

  return events.sort((a, b) => {
    const aNum = typeof a.minute === 'number' ? a.minute : parseInt(String(a.minute).replace(/\D/g, ''), 10);
    const bNum = typeof b.minute === 'number' ? b.minute : parseInt(String(b.minute).replace(/\D/g, ''), 10);
    return aNum - bNum;
  }).slice(-8);
}

function generateBasketballEvents(match: Match): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  const score = match.score;
  const minute = match.liveData?.minute ?? 0;
  const seed = match.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  let eventId = 0;

  // Key scoring runs / time-outs
  const homePoints = score.home;
  const awayPoints = score.away;

  // Highlight quarter breakdowns
  const quarters = Math.floor((minute - 1) / 12) + 1;
  for (let q = 0; q < quarters && q < 4; q++) {
    const qStart = q * 12;
    const qPoints = q === 0
      ? Math.floor(homePoints / 4)
      : Math.floor(homePoints / 4) + (seed % 5);
    events.push({
      id: `q${q + 1}-h`,
      icon: '🏀',
      label: `Q${q + 1} Run`,
      minute: `${qStart}m`,
      isHome: q % 2 === 0,
    });
    events.push({
      id: `q${q + 1}-a`,
      icon: '🏀',
      label: `Q${q + 1} Run`,
      minute: `${qStart}m`,
      isHome: false,
    });
  }

  return events.slice(-8);
}

function generateTennisEvents(match: Match): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  const score = match.score;
  const seed = match.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  let eventId = 0;

  // Sets won
  const homeSets = score.homeSets ?? 0;
  const awaySets = score.awaySets ?? 0;

  for (let i = 0; i < homeSets; i++) {
    events.push({
      id: `set-h-${eventId++}`,
      icon: '🎾',
      label: `Set ${i + 1}`,
      minute: 'Won',
      isHome: true,
    });
  }

  for (let i = 0; i < awaySets; i++) {
    events.push({
      id: `set-a-${eventId++}`,
      icon: '🎾',
      label: `Set ${i + 1}`,
      minute: 'Won',
      isHome: false,
    });
  }

  // Break points
  const breakCount = 1 + (seed % 3);
  for (let i = 0; i < breakCount; i++) {
    events.push({
      id: `bp-${eventId++}`,
      icon: '⚡',
      label: 'Break',
      minute: 'Saved',
      isHome: i % 2 === 0,
    });
  }

  return events.slice(-8);
}

function generateEvents(match: Match): TimelineEvent[] {
  switch (match.sportId) {
    case SportId.Football:
      return generateFootballEvents(match);
    case SportId.Cricket:
      return generateCricketEvents(match);
    case SportId.Basketball:
      return generateBasketballEvents(match);
    case SportId.Tennis:
      return generateTennisEvents(match);
    default:
      return [];
  }
}

// ─── Single Event Chip ─────────────────────────────────────────────────────

function EventChip({ event, index }: { event: TimelineEvent; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, x: 20 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      transition={{
        ...SPRING_CONFIGS.gentle,
        delay: index * 0.06,
      }}
      className={`
        flex items-center gap-1 px-2 py-1 rounded-md shrink-0
        ${event.isHome
          ? 'bg-[#22C55E]/10 border border-[#22C55E]/20'
          : 'bg-[#FF4444]/10 border border-[#FF4444]/20'
        }
      `}
    >
      <span className="text-xs">{event.icon}</span>
      <span className="text-[9px] font-medium text-[#94A3B8] whitespace-nowrap">
        {event.label}
      </span>
      <span className="text-[9px] font-bold text-white tabular-nums">
        {event.minute}&apos;
      </span>
    </motion.div>
  );
}

// ─── Sport Accent Colors ───────────────────────────────────────────────────

const SPORT_ACCENT: Record<string, string> = {
  [SportId.Football]: '#22C55E',
  [SportId.Cricket]: '#1C6FBF',
  [SportId.Basketball]: '#F97316',
  [SportId.Tennis]: '#EAB308',
};

// ─── Main Component ────────────────────────────────────────────────────────

interface MatchTimelineProps {
  match: Match;
  compact?: boolean;
}

export default function MatchTimeline({ match, compact = false }: MatchTimelineProps) {
  const events = useMemo(() => generateEvents(match), [match]);
  const accent = SPORT_ACCENT[match.sportId] || '#1C6FBF';

  if (events.length === 0) return null;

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
        ${compact ? 'p-2' : 'p-3'}
      `}
      style={{ borderLeft: `2px solid ${accent}` }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-wider">
          Match Events
        </span>
        <span className="text-[8px] text-[#64748B] tabular-nums">
          {events.length} event{events.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Horizontal scrollable event chips */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {events.map((event, i) => (
          <EventChip key={event.id} event={event} index={i} />
        ))}
      </div>
    </motion.div>
  );
}
