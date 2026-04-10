'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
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

// ─── Match List Component ──────────────────────────────────────────────────────

const MatchList = React.memo<MatchListProps>(function MatchList({
  matches,
  showLeagueHeaders = true,
  title,
}) {
  const leagueGroups = useMemo(() => groupByLeague(matches), [matches]);

  if (matches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-[#6E7681] text-sm">No matches available</p>
      </div>
    );
  }

  return (
    <section>
      {/* Optional title */}
      {title && (
        <motion.h2
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: ANIMATION_TIMING.normal / 1000, ...SPRING_CONFIGS.gentle }}
          className="text-base font-semibold text-[#E6EDF3] px-3 mb-3"
        >
          {title}
        </motion.h2>
      )}

      {showLeagueHeaders ? (
        /* Grouped by league */
        <div className="flex flex-col gap-1">
          {leagueGroups.map((group) => (
            <div key={group.leagueId} className="flex flex-col gap-1">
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
