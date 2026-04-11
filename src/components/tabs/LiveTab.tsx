'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, Trophy, CircleDot, Disc, Gamepad2, Clock, Target, Zap } from 'lucide-react';
import { useMatchStore } from '@/store/useMatchStore';
import MatchCard from '@/components/betting/MatchCard';
import LeagueHeader from '@/components/sports/LeagueHeader';
import LiveStatsBar from '@/components/live/LiveStatsBar';
import LiveMatchStatsBar from '@/components/live/LiveMatchStatsBar';
import MatchTimeline from '@/components/live/MatchTimeline';
import { countryCodeToFlag } from '@/lib/countryUtils';
import type { Match } from '@/types';
import { SportId } from '@/types';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';

// ─── Sport Config ──────────────────────────────────────────────────────────

interface SportConfig {
  name: string;
  icon: string;
  accent: string;
  bgAccent: string;
  textAccent: string;
}

const SPORT_CONFIG: Record<string, SportConfig> = {
  [SportId.Football]: {
    name: 'Football',
    icon: '⚽',
    accent: '#22C55E',
    bgAccent: 'bg-[#22C55E]/10',
    textAccent: 'text-[#22C55E]',
  },
  [SportId.Cricket]: {
    name: 'Cricket',
    icon: '🏏',
    accent: '#1C6FBF',
    bgAccent: 'bg-[#1C6FBF]/10',
    textAccent: 'text-[#1C6FBF]',
  },
  [SportId.Basketball]: {
    name: 'Basketball',
    icon: '🏀',
    accent: '#F97316',
    bgAccent: 'bg-[#F97316]/10',
    textAccent: 'text-[#F97316]',
  },
  [SportId.Tennis]: {
    name: 'Tennis',
    icon: '🎾',
    accent: '#EAB308',
    bgAccent: 'bg-[#EAB308]/10',
    textAccent: 'text-[#EAB308]',
  },
};

// ─── Sport filter config ───────────────────────────────────────────────────

const SPORT_FILTERS = [
  { id: 'all', label: 'All', emoji: '📡' },
  { id: SportId.Football, label: 'Football', emoji: '⚽' },
  { id: SportId.Cricket, label: 'Cricket', emoji: '🏏' },
  { id: SportId.Basketball, label: 'Basketball', emoji: '🏀' },
  { id: SportId.Tennis, label: 'Tennis', emoji: '🎾' },
] as const;

// ─── Match status helper ───────────────────────────────────────────────────

function getMatchStatusBadge(match: Match): { label: string; color: string } | null {
  if (match.status === 'live' && match.liveData) {
    const period = match.liveData.period.toLowerCase();
    if (period.includes('half time') || period === 'ht') {
      return { label: 'HT', color: 'bg-[#3B9EFF] text-white' };
    }
  }
  if (match.status === 'finished') {
    return { label: 'FT', color: 'bg-[#64748B] text-white' };
  }
  return null;
}

// ─── Group matches by sport ─────────────────────────────────────────────────

function groupBySport(matches: Match[]): Record<string, Match[]> {
  const groups: Record<string, Match[]> = {};
  for (const match of matches) {
    const sportKey = match.sportId;
    if (!groups[sportKey]) groups[sportKey] = [];
    groups[sportKey].push(match);
  }
  return groups;
}

// ─── Group matches by league ────────────────────────────────────────────────

function groupByLeague(matches: Match[]): Record<string, Match[]> {
  const groups: Record<string, Match[]> = {};
  for (const match of matches) {
    if (!groups[match.leagueId]) groups[match.leagueId] = [];
    groups[match.leagueId].push(match);
  }
  return groups;
}

// ─── Live Clock Component ──────────────────────────────────────────────────

function LiveClock() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="text-[10px] font-mono text-[#64748B] tabular-nums tracking-wide">
      {time}
    </span>
  );
}

// ─── Aggregate Stats Bar ───────────────────────────────────────────────────

function AggregateStatsBar({ liveMatches }: { liveMatches: Match[] }) {
  const totalMatches = liveMatches.length;

  const totalGoals = useMemo(() => {
    return liveMatches.reduce((sum, m) => {
      if (m.sportId === SportId.Football) return sum + m.score.home + m.score.away;
      if (m.sportId === SportId.Basketball) return sum + m.score.home + m.score.away;
      return sum;
    }, 0);
  }, [liveMatches]);

  const avgMinute = useMemo(() => {
    const withMinute = liveMatches.filter((m) => m.liveData?.minute);
    if (withMinute.length === 0) return 0;
    const total = withMinute.reduce((s, m) => s + (m.liveData?.minute ?? 0), 0);
    return Math.round(total / withMinute.length);
  }, [liveMatches]);

  if (totalMatches === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_TIMING.normal / 1000, ease: 'easeOut' as const }}
      className="bg-[#1E293B] rounded-xl border border-white/5 p-3"
    >
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-[#FF4444] animate-ping opacity-30" />
            <span className="relative w-2.5 h-2.5 rounded-full bg-[#FF4444]" />
          </div>
          <span className="text-xs font-bold text-white uppercase tracking-wider">Live Now</span>
        </div>
        <LiveClock />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {/* Total Matches */}
        <div className="bg-[#0F172A] rounded-lg p-2 flex flex-col items-center gap-1">
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-[#FF4444]/15">
            <Radio className="w-3 h-3 text-[#FF4444]" />
          </div>
          <motion.span
            key={`total-${totalMatches}`}
            initial={{ scale: 1.4, color: '#3B9EFF' }}
            animate={{ scale: 1, color: '#FFFFFF' }}
            transition={{ ...SPRING_CONFIGS.bouncy }}
            className="text-sm font-bold text-white tabular-nums"
          >
            {totalMatches}
          </motion.span>
          <span className="text-[8px] text-[#64748B] leading-tight text-center">Matches Live</span>
        </div>

        {/* Goals/Points Today */}
        <div className="bg-[#0F172A] rounded-lg p-2 flex flex-col items-center gap-1">
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-[#3B9EFF]/15">
            <Target className="w-3 h-3 text-[#3B9EFF]" />
          </div>
          <motion.span
            key={`goals-${totalGoals}`}
            initial={{ scale: 1.4, color: '#22C55E' }}
            animate={{ scale: 1, color: '#FFFFFF' }}
            transition={{ ...SPRING_CONFIGS.bouncy }}
            className="text-sm font-bold text-white tabular-nums"
          >
            {totalGoals}
          </motion.span>
          <span className="text-[8px] text-[#64748B] leading-tight text-center">Goals/Points</span>
        </div>

        {/* Average Minute */}
        <div className="bg-[#0F172A] rounded-lg p-2 flex flex-col items-center gap-1">
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-[#1C6FBF]/15">
            <Clock className="w-3 h-3 text-[#1C6FBF]" />
          </div>
          <motion.span
            key={`min-${avgMinute}`}
            initial={{ scale: 1.3 }}
            animate={{ scale: 1 }}
            transition={{ ...SPRING_CONFIGS.bouncy }}
            className="text-sm font-bold text-white tabular-nums"
          >
            {avgMinute}&apos;
          </motion.span>
          <span className="text-[8px] text-[#64748B] leading-tight text-center">Avg Minute</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Featured Match Card ───────────────────────────────────────────────────

function FeaturedMatchCard({ match }: { match: Match }) {
  const config = SPORT_CONFIG[match.sportId] || SPORT_CONFIG[SportId.Football];
  const minute = match.liveData?.minute ?? 0;
  const period = match.liveData?.period ?? '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING_CONFIGS.smooth, duration: ANIMATION_TIMING.slow / 1000 }}
      className="rounded-xl border border-white/10 overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)' }}
    >
      {/* Featured Header */}
      <div
        className="flex items-center justify-between px-4 py-2"
        style={{
          background: `linear-gradient(90deg, ${config.accent}20, transparent)`,
          borderLeft: `3px solid ${config.accent}`,
        }}
      >
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5" style={{ color: config.accent }} />
          <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: config.accent }}>
            Featured Match
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative flex items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-[#FF4444] animate-ping opacity-30" />
            <span className="relative w-2 h-2 rounded-full bg-[#FF4444]" />
          </span>
          <span className="text-[10px] font-bold text-[#FF4444] tabular-nums">
            LIVE {minute}&apos;
          </span>
        </div>
      </div>

      {/* Teams & Score */}
      <div className="px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          {/* Home Team */}
          <div className="flex-1 flex flex-col items-center gap-1.5 text-center min-w-0">
            <span className="text-2xl">{countryCodeToFlag(match.homeTeam.countryCode || '')}</span>
            <p className="text-xs font-bold text-white truncate w-full">{match.homeTeam.shortName}</p>
          </div>

          {/* Score */}
          <div className="flex items-center gap-2 bg-black/30 rounded-xl px-5 py-3 border border-white/10">
            <motion.span
              key={`fh-${match.score.home}`}
              initial={{ scale: 1.5, color: '#3B9EFF' }}
              animate={{ scale: 1, color: '#FFFFFF' }}
              transition={{ ...SPRING_CONFIGS.bouncy }}
              className="text-2xl font-extrabold text-white tabular-nums min-w-[28px] text-center"
            >
              {match.score.home}
            </motion.span>
            <span className="text-sm text-[#64748B]">-</span>
            <motion.span
              key={`fa-${match.score.away}`}
              initial={{ scale: 1.5, color: '#3B9EFF' }}
              animate={{ scale: 1, color: '#FFFFFF' }}
              transition={{ ...SPRING_CONFIGS.bouncy }}
              className="text-2xl font-extrabold text-white tabular-nums min-w-[28px] text-center"
            >
              {match.score.away}
            </motion.span>
          </div>

          {/* Away Team */}
          <div className="flex-1 flex flex-col items-center gap-1.5 text-center min-w-0">
            <span className="text-2xl">{countryCodeToFlag(match.awayTeam.countryCode || '')}</span>
            <p className="text-xs font-bold text-white/80 truncate w-full">{match.awayTeam.shortName}</p>
          </div>
        </div>

        {/* Period / Status */}
        <p className="text-[10px] text-[#64748B] text-center mt-2 tabular-nums">{period}</p>
      </div>

      {/* Stats bar + Timeline inside featured card */}
      <div className="px-4 pb-3 flex flex-col gap-2">
        <LiveMatchStatsBar match={match} compact />
        <MatchTimeline match={match} compact />
      </div>
    </motion.div>
  );
}

// ─── Sport Header with colored accent ──────────────────────────────────────

function SportGroupHeader({
  sportId,
  matchCount,
}: {
  sportId: string;
  matchCount: number;
}) {
  const config = SPORT_CONFIG[sportId];

  if (!config) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: ANIMATION_TIMING.normal / 1000, ease: 'easeOut' as const }}
      className="flex items-center gap-2 px-1 pt-1"
    >
      <span className="text-base">{config.icon}</span>
      <h3 className="text-sm font-bold text-white">{config.name}</h3>
      <span
        className={`
          text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums
          ${config.bgAccent} ${config.textAccent}
        `}
      >
        {matchCount} match{matchCount > 1 ? 'es' : ''}
      </span>
      {/* Accent line */}
      <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${config.accent}30, transparent)` }} />
    </motion.div>
  );
}

// ─── Live Tab Component ─────────────────────────────────────────────────────

export default function LiveTab() {
  const matches = useMatchStore((s) => s.matches);
  const liveMatchIds = useMatchStore((s) => s.liveMatchIds);
  const [activeSportFilter, setActiveSportFilter] = useState<string>('all');

  const liveMatches = useMemo(
    () => liveMatchIds.map((id) => matches[id]).filter(Boolean) as Match[],
    [matches, liveMatchIds]
  );

  const filteredMatches = useMemo(() => {
    if (activeSportFilter === 'all') return liveMatches;
    return liveMatches.filter((m) => m.sportId === activeSportFilter);
  }, [liveMatches, activeSportFilter]);

  const sportGroups = useMemo(() => groupBySport(filteredMatches), [filteredMatches]);

  const totalLive = liveMatches.length;
  const filteredLive = filteredMatches.length;

  // First live football match for featured card
  const featuredMatch = useMemo(
    () => liveMatches.find((m) => m.sportId === SportId.Football),
    [liveMatches]
  );

  // Sport count per filter
  const getSportCount = useCallback(
    (sportId: string) => {
      if (sportId === 'all') return totalLive;
      return liveMatches.filter((m) => m.sportId === sportId).length;
    },
    [liveMatches, totalLive]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span className="live-dot live-indicator" />
          <Radio className="w-5 h-5 text-red-500" />
        </div>
        <h2 className="text-lg font-bold text-white">LIVE NOW</h2>
        {/* Pulsing live count badge */}
        <span className="relative">
          <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-40" />
          <span className="relative text-xs font-bold bg-red-500 text-white px-2.5 py-0.5 rounded-full tabular-nums">
            {totalLive}
          </span>
        </span>
      </div>

      {/* Aggregate Stats Bar */}
      {totalLive > 0 && <AggregateStatsBar liveMatches={filteredMatches} />}

      {/* Sport Filter Pills with emoji + colored active state */}
      {totalLive > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {SPORT_FILTERS.map((sport) => {
            const isActive = activeSportFilter === sport.id;
            const count = getSportCount(sport.id);
            const sportCfg = sport.id !== 'all' ? SPORT_CONFIG[sport.id] : null;
            const activeAccent = sportCfg?.accent || '#1C6FBF';

            return (
              <button
                key={sport.id}
                onClick={() => setActiveSportFilter(sport.id)}
                className={`
                  flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold
                  whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer border
                  ${isActive
                    ? 'text-white shadow-md border-white/10'
                    : 'bg-[#1E293B] text-[#94A3B8] hover:bg-[#253040] hover:text-white border-white/5'
                  }
                `}
                style={isActive ? {
                  background: `${activeAccent}25`,
                  borderColor: `${activeAccent}40`,
                  boxShadow: `0 2px 8px -2px ${activeAccent}50`,
                } : undefined}
              >
                <span className="text-sm">{sport.emoji}</span>
                {sport.label}
                <span className={`
                  text-[10px] font-bold tabular-nums rounded-full px-1.5 py-px
                  ${isActive ? 'bg-white/15' : 'bg-white/5'}
                `}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Live Stats Bar (existing horizontal scrolling stats cards) */}
      {filteredLive > 0 && <LiveStatsBar />}

      {/* No Live Matches */}
      {totalLive === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1E293B] flex items-center justify-center mb-4">
            <Radio className="w-7 h-7 text-[#64748B]" />
          </div>
          <p className="text-sm text-[#94A3B8]">No live matches right now</p>
          <p className="text-xs text-[#64748B] mt-1">Check back soon for live action</p>
        </div>
      )}

      {/* Filtered but no results */}
      {totalLive > 0 && filteredLive === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-[#94A3B8]">
            No live {activeSportFilter !== 'all' ? (SPORT_CONFIG[activeSportFilter]?.name || '') : ''} matches right now
          </p>
        </div>
      )}

      {/* Featured Match Card (first live football match, only when filter is 'all' or 'football') */}
      {featuredMatch && (activeSportFilter === 'all' || activeSportFilter === SportId.Football) && (
        <FeaturedMatchCard match={featuredMatch} />
      )}

      {/* Matches Grouped by Sport */}
      <AnimatePresence mode="wait">
        {Object.entries(sportGroups).map(([sportId, sportMatches]) => {
          const leagueGroups = groupByLeague(sportMatches);
          const isFeaturedSport = sportId === SportId.Football && featuredMatch;

          return (
            <motion.div
              key={sportId}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: ANIMATION_TIMING.normal / 1000 }}
              className="flex flex-col gap-2"
            >
              {/* Sport Header with colored accent */}
              <SportGroupHeader sportId={sportId} matchCount={sportMatches.length} />

              {/* Leagues */}
              {Object.entries(leagueGroups).map(([leagueId, leagueMatches]) => {
                const first = leagueMatches[0];

                // Skip the featured match from the list (it's shown above as a big card)
                const displayMatches = isFeaturedSport
                  ? leagueMatches.filter((m) => m.id !== featuredMatch.id)
                  : leagueMatches;

                if (displayMatches.length === 0) return null;

                return (
                  <div key={leagueId} className="flex flex-col gap-2">
                    <LeagueHeader
                      leagueName={first.leagueName}
                      countryCode={first.countryCode}
                      matchCount={displayMatches.length}
                      isLive
                    />
                    {displayMatches.map((match) => {
                      const statusBadge = getMatchStatusBadge(match);
                      return (
                        <div key={match.id} className="relative">
                          <MatchCard match={match} />
                          {/* HT / FT Status Badge overlay */}
                          {statusBadge && (
                            <span className={`
                              absolute top-2.5 left-1/2 -translate-x-1/2 z-10
                              text-[10px] font-extrabold px-2 py-0.5 rounded-sm
                              ${statusBadge.color}
                            `}>
                              {statusBadge.label}
                            </span>
                          )}
                          {/* Mini stats bar below match card */}
                          <div className="mt-1">
                            <LiveMatchStatsBar match={match} compact />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
