'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Radio } from 'lucide-react';
import { useMatchStore } from '@/store/useMatchStore';
import MatchCard from '@/components/betting/MatchCard';
import LeagueHeader from '@/components/sports/LeagueHeader';
import LiveStatsBar from '@/components/live/LiveStatsBar';
import type { Match } from '@/types';
import { SportId } from '@/types';

// ─── Sport Name Mapping ─────────────────────────────────────────────────────

const SPORT_NAMES: Record<string, string> = {
  [SportId.Football]: 'Football',
  [SportId.Cricket]: 'Cricket',
  [SportId.Basketball]: 'Basketball',
  [SportId.Tennis]: 'Tennis',
};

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

  const liveMatches = useMemo(
    () => liveMatchIds.map((id) => matches[id]).filter(Boolean) as Match[],
    [matches, liveMatchIds]
  );
  const sportGroups = useMemo(() => groupBySport(liveMatches), [liveMatches]);

  const totalLive = liveMatches.length;

  return (
    <div className="flex flex-col gap-4">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span className="live-dot" />
          <Radio className="w-5 h-5 text-red-500" />
        </div>
        <h2 className="text-lg font-bold text-white">LIVE NOW</h2>
        <span className="text-xs font-bold bg-red-500 text-white px-2 py-0.5 rounded-full tabular-nums">
          {totalLive}
        </span>
      </div>

      {/* Live Stats Bar */}
      {totalLive > 0 && <LiveStatsBar />}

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

      {/* Matches Grouped by Sport */}
      {Object.entries(sportGroups).map(([sportId, matches]) => {
        const leagueGroups = groupByLeague(matches);
        const sportName = SPORT_NAMES[sportId] || sportId;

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
                  {leagueMatches.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
