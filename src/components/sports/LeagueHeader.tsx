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
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-r-md',
        'border-l-[3px] transition-all duration-200 ease-out',
        // Base background
        'bg-[#1E293B]',
        // Hover: slightly brighter
        'hover:bg-[#253040]',
        // Left border accent: blue for normal, red for live
        isLive ? 'border-l-[#FF4444]' : 'border-l-[#1C6FBF]',
        // Live: subtle red-tinted background glow
        isLive && 'hover:bg-[#2A1F1F]',
      )}
    >
      {/* Country flag */}
      <span className="text-sm shrink-0" role="img" aria-label={countryCode}>
        {countryCodeToFlag(countryCode)}
      </span>

      {/* League name */}
      <span className={cn(
        'text-sm font-medium truncate flex-1 transition-colors duration-200',
        isLive ? 'text-white' : 'text-white',
      )}>
        {leagueName}
      </span>

      {/* Right side: live dot or match count */}
      <div className="flex items-center gap-2 shrink-0">
        {isLive && (
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#FF4444]/10">
            <span className="live-dot live-dot-ring" />
            <span className="text-[10px] font-bold text-[#FF4444] uppercase tracking-wider">
              LIVE
            </span>
          </div>
        )}

        <span className={cn(
          'text-xs font-medium px-2 py-0.5 rounded-full tabular-nums',
          'bg-[#0D1117] transition-colors duration-200',
          isLive ? 'text-[#FF4444]' : 'text-[#64748B]',
        )}>
          {matchCount}
        </span>
      </div>
    </div>
  );
});

export default LeagueHeader;
