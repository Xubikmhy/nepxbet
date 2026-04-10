'use client';

import React from 'react';
import { cn } from '@/lib/utils';

// ─── Country Code → Flag Emoji ──────────────────────────────────────────────────

function countryCodeToFlag(code: string): string {
  if (code.length !== 2) return '🌐';
  const offset = 127397;
  return String.fromCodePoint(
    ...code.toUpperCase().split('').map((c) => c.charCodeAt(0) + offset),
  );
}

// ─── Props ─────────────────────────────────────────────────────────────────────

interface LeagueHeaderProps {
  leagueName: string;
  countryCode: string;
  matchCount: number;
  isLive?: boolean;
}

// ─── League Header Component ───────────────────────────────────────────────────

const LeagueHeader = React.memo<LeagueHeaderProps>(function LeagueHeader({
  leagueName,
  countryCode,
  matchCount,
  isLive = false,
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-[#161B22] border-l-[3px] border-l-brand-primary rounded-r-md">
      {/* Country flag */}
      <span className="text-sm shrink-0" role="img" aria-label={countryCode}>
        {countryCodeToFlag(countryCode)}
      </span>

      {/* League name */}
      <span className="text-sm font-medium text-[#E6EDF3] truncate flex-1">
        {leagueName}
      </span>

      {/* Right side: live dot or match count */}
      <div className="flex items-center gap-2 shrink-0">
        {isLive && (
          <div className="flex items-center gap-1">
            <span className="live-dot" />
            <span className="text-xs font-semibold text-live">LIVE</span>
          </div>
        )}

        <span className="text-xs font-medium text-[#6E7681] bg-[#0D1117] px-2 py-0.5 rounded-full tabular-nums">
          {matchCount}
        </span>
      </div>
    </div>
  );
});

export default LeagueHeader;
