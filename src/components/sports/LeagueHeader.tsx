'use client';

import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { countryCodeToFlag } from '@/lib/countryUtils';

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
        'relative flex items-center gap-2 px-3 py-2.5 rounded-r-lg',
        'transition-all duration-200 ease-out group cursor-pointer',
        // Base background
        'bg-[#1E293B]',
        // Hover: slightly brighter
        'hover:bg-[#253040]',
      )}
    >
      {/* Left gradient accent — brand-blue fade to transparent */}
      <div
        className={cn(
          'absolute left-0 top-0 bottom-0 w-[6px] rounded-l-lg',
          isLive
            ? 'bg-gradient-to-b from-[#FF4444] via-[#FF4444]/60 to-transparent'
            : 'bg-gradient-to-b from-[#1C6FBF] via-[#1C6FBF]/50 to-transparent',
        )}
        aria-hidden="true"
      />

      {/* Country flag */}
      <span className="text-sm shrink-0" role="img" aria-label={countryCode}>
        {countryCodeToFlag(countryCode)}
      </span>

      {/* League name — improved contrast & sizing */}
      <span className={cn(
        'text-[13px] font-semibold truncate flex-1 transition-colors duration-200',
        'text-white',
      )}>
        {leagueName}
      </span>

      {/* Right side: live pulse or match count + chevron */}
      <div className="flex items-center gap-2 shrink-0">
        {isLive && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FF4444]/10">
            <span className="live-dot" />
            <span className="text-[10px] font-bold text-[#FF4444] uppercase tracking-wider">
              LIVE
            </span>
          </div>
        )}

        <span className={cn(
          'text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums',
          'bg-[#0D1117] transition-colors duration-200',
          isLive ? 'text-[#FF4444]' : 'text-[#94A3B8]',
        )}>
          {matchCount}
        </span>

        {/* Expand chevron */}
        <ChevronRight className="w-3.5 h-3.5 text-[#475569] group-hover:text-[#94A3B8] transition-colors duration-200" />
      </div>
    </div>
  );
});

export default LeagueHeader;
