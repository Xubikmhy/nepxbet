'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import type { Match } from '@/types';
import MatchCard from '@/components/betting/MatchCard';
import LeagueHeader from '@/components/sports/LeagueHeader';
import { ANIMATION_TIMING, SPRING_CONFIGS } from '@/lib/constants';

// ─── Props ─────────────────────────────────────────────────────────────────────

interface MatchListProps {
  matches: Match[];
  showLeagueHeaders?: boolean;
  title?: string;
}

// ─── League Group ──────────────────────────────────────────────────────────────

interface LeagueGroup {
  leagueId: string;
  leagueName: string;
  countryCode: string;
  matches: Match[];
  hasLive: boolean;
}

// ─── Group matches by league ───────────────────────────────────────────────────

function groupByLeague(matches: Match[]): LeagueGroup[] {
  const groupMap = new Map<string, LeagueGroup>();

  for (const match of matches) {
    const existing = groupMap.get(match.leagueId);
    if (existing) {
      existing.matches.push(match);
      if (match.status === 'live') existing.hasLive = true;
    } else {
      groupMap.set(match.leagueId, {
        leagueId: match.leagueId,
        leagueName: match.leagueName,
        countryCode: match.countryCode,
        matches: [match],
        hasLive: match.status === 'live',
      });
    }
  }

  return Array.from(groupMap.values());
}

// ─── Empty State Illustration ──────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {/* Illustration: subtle sports icon with muted background */}
      <div className="relative mb-4">
        <div className="w-20 h-20 rounded-full bg-[#1E293B] border border-white/5 flex items-center justify-center">
          <Trophy className="w-9 h-9 text-[#334155]" />
        </div>
        {/* Decorative ring */}
        <div className="absolute -inset-2 rounded-full border border-white/5 pointer-events-none" />
      </div>

      <p className="text-[#94A3B8] text-sm font-medium mb-1">
        No matches available
      </p>
      <p className="text-[#64748B] text-xs max-w-[200px] leading-relaxed">
        Check back soon for upcoming events and live matches
      </p>
    </div>
  );
}

// ─── Match List Component ──────────────────────────────────────────────────────

const MatchList = React.memo<MatchListProps>(function MatchList({
  matches,
  showLeagueHeaders = true,
  title,
}) {
  const leagueGroups = useMemo(() => groupByLeague(matches), [matches]);

  if (matches.length === 0) {
    return <EmptyState />;
  }

  return (
    <section>
      {/* Optional title */}
      {title && (
        <motion.h2
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: ANIMATION_TIMING.normal / 1000, ...SPRING_CONFIGS.gentle }}
          className="text-base font-semibold text-white px-3 mb-3"
        >
          {title}
        </motion.h2>
      )}

      {showLeagueHeaders ? (
        /* Grouped by league with dividers between groups */
        <div className="flex flex-col">
          {leagueGroups.map((group, index) => (
            <React.Fragment key={group.leagueId}>
              {/* Subtle divider between league groups */}
              {index > 0 && (
                <div className="mx-3 border-t border-white/5" />
              )}
              <div className="flex flex-col gap-1 mt-1">
                <LeagueHeader
                  leagueName={group.leagueName}
                  countryCode={group.countryCode}
                  matchCount={group.matches.length}
                  isLive={group.hasLive}
                />
                {group.matches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </React.Fragment>
          ))}
        </div>
      ) : (
        /* Flat list */
        <div className="flex flex-col gap-2">
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </section>
  );
});

export default MatchList;
