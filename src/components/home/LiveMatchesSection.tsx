'use client';

import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { allMatches } from '@/lib/mockData';
import type { Match } from '@/types';
import { SPRING_CONFIGS } from '@/lib/constants';

// ─── Compact Live Match Card ─────────────────────────────────────────────────

function CompactMatchCard({ match }: { match: Match }) {
  const primaryMarket = match.markets[0];
  const outcomes = primaryMarket?.outcomes.slice(0, 3) ?? [];

  return (
    <div className="min-w-[260px] sm:min-w-[300px] bg-[#161B22] rounded-xl p-3 flex-shrink-0 snap-start border border-border-subtle hover:border-border-default transition-colors duration-150">
      {/* Header: League + Live badge */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] text-text-muted truncate max-w-[70%]">
          {match.leagueName}
        </span>
        <div className="flex items-center gap-1">
          <span className="live-dot" />
          <span className="text-[10px] font-bold text-live tabular-nums">
            {match.liveData?.minute}&apos;
          </span>
        </div>
      </div>

      {/* Teams + Score */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-xs font-medium text-text-primary truncate">
              {match.homeTeam.shortName}
            </span>
            <span className="text-sm font-bold text-text-primary tabular-nums">
              {match.score.home}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-medium text-text-primary truncate">
              {match.awayTeam.shortName}
            </span>
            <span className="text-sm font-bold text-text-primary tabular-nums">
              {match.score.away}
            </span>
          </div>
        </div>
      </div>

      {/* Period indicator */}
      {match.liveData && (
        <p className="text-[10px] text-text-muted mb-2">
          {match.liveData.period}
          {match.liveData.isStoppage ? ' +{match.liveData.minute}' : ''}
        </p>
      )}

      {/* Odds row */}
      <div className="flex gap-1">
        {outcomes.map((outcome) => (
          <button
            key={outcome.id}
            className={`odds-btn flex-1 !h-8 !min-w-0 !text-xs ${
              outcome.suspended ? 'suspended' : ''
            }`}
          >
            <div className="flex flex-col items-center gap-0">
              <span className="text-[9px] text-text-muted leading-none mb-0.5">
                {outcome.shortLabel}
              </span>
              <span className="font-bold leading-none">{outcome.odds.toFixed(2)}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Section Component ───────────────────────────────────────────────────────

export default function LiveMatchesSection() {
  const liveMatches = allMatches.filter((m) => m.status === 'live');

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="live-dot" />
            <h2 className="text-sm font-bold text-text-primary uppercase tracking-wide">
              LIVE NOW
            </h2>
          </div>
          <span className="flex items-center justify-center min-w-[20px] h-[20px] rounded-full bg-live text-[10px] font-bold text-white leading-none px-1">
            {liveMatches.length}
          </span>
        </div>
        <button className="flex items-center gap-0.5 text-xs text-text-secondary hover:text-brand-primary transition-colors duration-150">
          See All
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Match Cards Row */}
      {liveMatches.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
          {liveMatches.map((match, i) => (
            <motion.div
              key={match.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                ...SPRING_CONFIGS.gentle,
                delay: i * 0.06,
              }}
            >
              <CompactMatchCard match={match} />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 bg-[#161B22] rounded-xl border border-border-subtle">
          <span className="text-xs text-text-muted">No live matches right now</span>
          <span className="text-[10px] text-text-muted mt-1">Check back later</span>
        </div>
      )}
    </motion.section>
  );
}
