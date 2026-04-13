'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMatchStore } from '@/store/useMatchStore';

// ─── Types ──────────────────────────────────────────────────────────────────────

export type TimelineEventType = 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'var' | 'penalty_missed' | 'half_time' | 'kick_off';

export interface TimelineEvent {
  minute: number;
  type: TimelineEventType;
  team: 'home' | 'away' | 'neutral';
  description: string;
  player?: string;
  playerOut?: string; // for substitutions
}

interface MatchTimelineProps {
  matchId: string;
}

// ─── Event Icon Map ─────────────────────────────────────────────────────────────

const EVENT_ICONS: Record<TimelineEventType, { icon: string; bgColor: string }> = {
  goal: { icon: '\u26BD', bgColor: 'bg-[#1C6FBF]' },
  yellow_card: { icon: '\uD83D\uDFE8', bgColor: 'bg-yellow-500/20' },
  red_card: { icon: '\uD83D\uDFE5', bgColor: 'bg-red-500/20' },
  substitution: { icon: '\uD83D\uDD04', bgColor: 'bg-[#334155]' },
  var: { icon: '\u23F1\uFE0F', bgColor: 'bg-purple-500/20' },
  penalty_missed: { icon: '\u274C', bgColor: 'bg-red-500/15' },
  half_time: { icon: '\uD83D\uDD34', bgColor: 'bg-[#2A2D42]' },
  kick_off: { icon: '\uD83C\uDFC1', bgColor: 'bg-[#22C55E]/20' },
};

// ─── Mock Data Generator ────────────────────────────────────────────────────────

function generateTimelineEvents(matchId: string, homeScore: number, awayScore: number): TimelineEvent[] {
  const seed = matchId.charCodeAt(matchId.length - 1) + (matchId.charCodeAt(0) * 3);
  const events: TimelineEvent[] = [];

  // Kick off
  events.push({ minute: 0, type: 'kick_off', team: 'neutral', description: 'Kick Off' });

  // Home scorers
  const homeScorers = ['M. Salah', 'V. Jr.', 'K. Havertz', 'B. Saka', 'E. Haaland', 'M. Rashford', 'R. Sterling', 'D. Nunez'];
  let homeMinuteCursor = 5 + (seed % 15);
  for (let i = 0; i < homeScore; i++) {
    events.push({
      minute: Math.min(88, homeMinuteCursor),
      type: 'goal',
      team: 'home',
      description: 'Goal',
      player: homeScorers[(seed + i) % homeScorers.length],
    });
    homeMinuteCursor += 8 + ((seed + i * 7) % 15);
  }

  // Away scorers
  const awayScorers = ['C. Palmer', 'N. Jackson', 'M. Madrid', 'Son Heung-min', 'R. Jimenez', 'Gabriel Jesus', 'A. Isak'];
  let awayMinuteCursor = 3 + ((seed + 4) % 12);
  for (let i = 0; i < awayScore; i++) {
    events.push({
      minute: Math.min(89, awayMinuteCursor),
      type: 'goal',
      team: 'away',
      description: 'Goal',
      player: awayScorers[(seed + i + 3) % awayScorers.length],
    });
    awayMinuteCursor += 10 + ((seed + i * 5) % 14);
  }

  // Yellow cards
  const yellowCount = 1 + (seed % 4);
  for (let i = 0; i < yellowCount; i++) {
    const team = i % 2 === 0 ? 'home' : 'away';
    const min = 10 + ((seed + i * 17) % 70);
    const players = ['B. Fernandes', 'J. Rodri', 'T. Partey', 'M. Rice', 'F. Caicedo', 'Fabinho'];
    events.push({
      minute: min,
      type: 'yellow_card',
      team,
      description: 'Yellow Card',
      player: players[(seed + i) % players.length],
    });
  }

  // Red card (occasional)
  if (seed % 5 === 0) {
    const team = (seed % 3 === 0) ? 'home' : 'away';
    events.push({
      minute: 55 + (seed % 25),
      type: 'red_card',
      team,
      description: 'Red Card',
      player: 'Defender',
    });
  }

  // Substitutions
  const subCount = 2 + (seed % 3);
  for (let i = 0; i < subCount; i++) {
    const team = i % 2 === 0 ? 'home' : 'away';
    const min = 55 + (i * 10) + (seed % 8);
    const playersIn = ['T. Nkunku', 'O. Watkins', 'P. Foden', 'J. Bowen', 'Alejandro Garnacho'];
    const playersOut = ['F. Anguissa', 'J. Ward-Prowse', 'C. Nkunku', 'D. Solanke', 'A. Mitrovic'];
    events.push({
      minute: Math.min(90, min),
      type: 'substitution',
      team,
      description: 'Substitution',
      player: playersIn[(seed + i) % playersIn.length],
      playerOut: playersOut[(seed + i + 2) % playersOut.length],
    });
  }

  // VAR review (occasional)
  if (seed % 4 === 1 && homeScore + awayScore > 0) {
    events.push({
      minute: 35 + (seed % 30),
      type: 'var',
      team: 'neutral',
      description: 'VAR Review — Goal Confirmed',
    });
  }

  // Half time
  events.push({ minute: 45, type: 'half_time', team: 'neutral', description: 'Half Time' });

  // Sort by minute
  events.sort((a, b) => a.minute - b.minute);

  return events;
}

// ─── Single Timeline Event Row ──────────────────────────────────────────────────

function TimelineEventRow({
  event,
  homeTeamColor,
  awayTeamColor,
  index,
}: {
  event: TimelineEvent;
  homeTeamColor: string;
  awayTeamColor: string;
  index: number;
}) {
  const config = EVENT_ICONS[event.type];
  const isHome = event.team === 'home';
  const isAway = event.team === 'away';
  const isNeutral = event.team === 'neutral';
  const accentColor = isHome ? homeTeamColor : isAway ? awayTeamColor : '#64748B';

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: [0.32, 0.72, 0, 1] }}
      className="flex items-start gap-3 relative"
    >
      {/* Left side: home team events aligned right */}
      <div className="flex-1 flex flex-col items-end">
        {isHome && (
          <div className="flex items-center gap-2 max-w-[70%]">
            <span className="text-[11px] text-[#94A3B8] truncate text-right">{event.player}</span>
            <span
              className="text-[10px] font-bold truncate max-w-[80px]"
              style={{ color: accentColor }}
            >
              {event.description}
            </span>
          </div>
        )}
        {isNeutral && <div />}
      </div>

      {/* Center: timeline dot + line */}
      <div className="flex flex-col items-center shrink-0 w-[44px]">
        {/* Icon badge */}
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border ${
            isHome ? 'border-[#1C6FBF]/40' : isAway ? 'border-[#F85149]/40' : 'border-[#334155]'
          } ${config.bgColor}`}
          style={{ boxShadow: isNeutral ? 'none' : `0 0 8px ${accentColor}22` }}
        >
          {config.icon}
        </div>
        {/* Minute label */}
        <span className="text-[9px] font-bold text-[#64748B] tabular-nums mt-1">
          {event.minute}&apos;
        </span>
        {/* Connecting line (not for last) */}
        <div className="w-px h-3 bg-[#2A2D42] mt-1" />
      </div>

      {/* Right side: away team events aligned left */}
      <div className="flex-1 flex flex-col items-start">
        {isAway && (
          <div className="flex items-center gap-2 max-w-[70%]">
            <span
              className="text-[10px] font-bold truncate max-w-[80px]"
              style={{ color: accentColor }}
            >
              {event.description}
            </span>
            <span className="text-[11px] text-[#94A3B8] truncate">{event.player}</span>
          </div>
        )}
        {isNeutral && (
          <span className="text-[9px] text-[#64748B] font-medium">{event.description}</span>
        )}
        {isHome && <div />}
      </div>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function MatchTimeline({ matchId }: MatchTimelineProps) {
  const matches = useMatchStore((s) => s.matches);
  const match = matches[matchId];

  const homeScore = match?.score.home ?? 0;
  const awayScore = match?.score.away ?? 0;

  const events = useMemo(
    () => generateTimelineEvents(matchId, homeScore, awayScore),
    [matchId, homeScore, awayScore]
  );

  if (!match || match.status === 'upcoming' || events.length === 0) return null;

  // Filter out non-visual events (kick_off, half_time show differently)
  const mainEvents = events.filter(
    (e) => e.type !== 'kick_off' && e.type !== 'half_time'
  );
  const kickoffEvent = events.find((e) => e.type === 'kick_off');
  const halfTimeEvent = events.find((e) => e.type === 'half_time');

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
          <span className="text-sm">{'\uD83D\uDCD6'}</span>
          <span className="text-[11px] font-bold text-white uppercase tracking-wider">
            Match Events
          </span>
        </div>
        <span className="text-[9px] text-[#64748B]">{mainEvents.length} events</span>
      </div>

      {/* Kick off badge */}
      {kickoffEvent && (
        <div className="flex justify-center py-2 border-b border-[#2A2D42]/30">
          <span className="text-[9px] font-semibold text-[#22C55E] bg-[#22C55E]/10 px-2.5 py-1 rounded-full">
            {'\uD83C\uDFC1'} {kickoffEvent.minute}&apos; — Kick Off
          </span>
        </div>
      )}

      {/* Timeline */}
      <div className="px-3 py-3 flex flex-col gap-1.5">
        {events
          .filter((e) => e.type !== 'kick_off')
          .map((event, idx) => (
            <TimelineEventRow
              key={`${event.type}-${event.minute}-${idx}`}
              event={event}
              homeTeamColor="#1C6FBF"
              awayTeamColor="#F85149"
              index={idx}
            />
          ))}
      </div>
    </motion.div>
  );
}
