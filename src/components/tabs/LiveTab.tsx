'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Radio, Trophy, CircleDot, Disc, Gamepad2 } from 'lucide-react';
import { useMatchStore } from '@/store/useMatchStore';
import MatchCard from '@/components/betting/MatchCard';
import LeagueHeader from '@/components/sports/LeagueHeader';
import LiveStatsBar from '@/components/live/LiveStatsBar';
import MatchStatsWidget from '@/components/match/MatchStatsWidget';
import type { Match } from '@/types';
import { SportId } from '@/types';

// ─── Sport Name Mapping ─────────────────────────────────────────────────────

const SPORT_NAMES: Record<string, string> = {
  [SportId.Football]: 'Football',
  [SportId.Cricket]: 'Cricket',
  [SportId.Basketball]: 'Basketball',
  [SportId.Tennis]: 'Tennis',
};

// ─── Sport filter config ───────────────────────────────────────────────────

const SPORT_FILTERS = [
  { id: 'all', label: 'All', icon: Radio },
  { id: SportId.Football, label: 'Football', icon: Trophy },
  { id: SportId.Cricket, label: 'Cricket', icon: CircleDot },
  { id: SportId.Basketball, label: 'Basketball', icon: Disc },
  { id: SportId.Tennis, label: 'Tennis', icon: Gamepad2 },
] as const;

// ─── Match status helper ───────────────────────────────────────────────────

function getMatchStatusBadge(match: Match): { label: string; color: string } | null {
  if (match.status === 'live' && match.liveData) {
    const period = match.liveData.period.toLowerCase();
    if (period.includes('half time') || period === 'ht') {
      return { label: 'HT', color: 'bg-[#FFB800] text-black' };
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

  // First football match for stats widget
  const firstFootballMatch = useMemo(
    () => liveMatches.find((m) => m.sportId === SportId.Football),
    [liveMatches]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span className="live-dot" />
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

      {/* Sport Filter Pills */}
      {totalLive > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {SPORT_FILTERS.map((sport) => {
            const isActive = activeSportFilter === sport.id;
            const count = sport.id === 'all'
              ? totalLive
              : liveMatches.filter((m) => m.sportId === sport.id).length;
            return (
              <button
                key={sport.id}
                onClick={() => setActiveSportFilter(sport.id)}
                className={`
                  flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold
                  whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer
                  ${isActive
                    ? 'bg-[#1C6FBF] text-white shadow-[0_2px_8px_-2px_rgba(28,111,191,0.5)]'
                    : 'bg-[#1E293B] text-[#94A3B8] hover:bg-[#253040] hover:text-white'
                  }
                `}
              >
                <sport.icon className="w-3.5 h-3.5" />
                {sport.label}
                <span className={`
                  text-[10px] font-bold tabular-nums rounded-full px-1.5 py-px
                  ${isActive ? 'bg-white/20' : 'bg-white/5'}
                `}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Live Stats Bar */}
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
          <p className="text-sm text-[#94A3B8]">No live {SPORT_NAMES[activeSportFilter] || ''} matches right now</p>
        </div>
      )}

      {/* Matches Grouped by Sport */}
      {Object.entries(sportGroups).map(([sportId, matches]) => {
        const leagueGroups = groupByLeague(matches);
        const sportName = SPORT_NAMES[sportId] || sportId;
        const isFirstFootballGroup = sportId === SportId.Football && firstFootballMatch;

        return (
          <div key={sportId} className="flex flex-col gap-2">
            {/* Sport Header */}
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 px-1 pt-2"
            >
              <h3 className="text-sm font-bold text-white">{sportName}</h3>
              <span className="text-[10px] font-semibold text-[#94A3B8] bg-white/5 px-2 py-0.5 rounded-full tabular-nums">
                {matches.length} match{matches.length > 1 ? 'es' : ''}
              </span>
            </motion.div>

            {/* Leagues */}
            {Object.entries(leagueGroups).map(([leagueId, leagueMatches]) => {
              const first = leagueMatches[0];
              return (
                <div key={leagueId} className="flex flex-col gap-2">
                  <LeagueHeader
                    leagueName={first.leagueName}
                    countryCode={first.countryCode}
                    matchCount={leagueMatches.length}
                    isLive
                  />
                  {leagueMatches.map((match) => {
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
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Match Stats Widget below first football match group */}
            {isFirstFootballGroup && firstFootballMatch && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.15 }}
              >
                <MatchStatsWidget
                  homeTeam={firstFootballMatch.homeTeam.shortName}
                  awayTeam={firstFootballMatch.awayTeam.shortName}
                  sport="football"
                />
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}
