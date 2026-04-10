'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { allMatches } from '@/lib/mockData';
import { SPRING_CONFIGS } from '@/lib/constants';
import type { Match, Score } from '@/types';

// ─── Deterministic half-time score generator (seeded by match id) ──────────

function generateHalfTimeScore(match: Match): { homeHT: number; awayHT: number } | null {
  // If half-time data already exists, use it
  if (match.score.homeHT !== undefined && match.score.awayHT !== undefined) {
    return { homeHT: match.score.homeHT, awayHT: match.score.awayHT };
  }

  // Generate a deterministic pseudo-random based on match id characters
  let seed = 0;
  for (let i = 0; i < match.id.length; i++) {
    seed += match.id.charCodeAt(i);
  }
  seed = seed % 1000;

  // Home half-time: random between 0 and full-time home score (but different)
  const maxHome = Math.max(0, match.score.home - 1);
  const homeHT = seed % (maxHome + 1);

  // Away half-time: random between 0 and full-time away score (but different)
  const awaySeed = (seed + 137) % 1000;
  const maxAway = Math.max(0, match.score.away - 1);
  const awayHT = awaySeed % (maxAway + 1);

  // Ensure at least one half-time score differs from full-time
  const ftSame = homeHT === match.score.home && awayHT === match.score.away;
  if (ftSame) {
    // Adjust: reduce one score by 1 if possible
    const newHome = homeHT > 0 ? homeHT - 1 : homeHT;
    const newAway = awayHT > 0 ? awayHT - 1 : awayHT;
    return { homeHT: newHome !== match.score.home || newAway !== match.score.away ? newHome : homeHT, awayHT: newAway };
  }

  return { homeHT, awayHT };
}

// ─── Determine match result ────────────────────────────────────────────────

type MatchResult = 'home_win' | 'away_win' | 'draw';

function getMatchResult(match: Match): MatchResult {
  if (match.score.home > match.score.away) return 'home_win';
  if (match.score.away > match.score.home) return 'away_win';
  return 'draw';
}

// ─── Finished Match Card ──────────────────────────────────────────────────

function FinishedMatchCard({ match }: { match: Match }) {
  const result = getMatchResult(match);
  const htScore = generateHalfTimeScore(match);

  return (
    <div className="min-w-[240px] sm:min-w-[280px] bg-[#1E293B] rounded-xl p-3 flex-shrink-0 snap-start border border-border-subtle hover:border-border-default transition-colors duration-150">
      {/* Header: League + FT badge */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] text-text-muted truncate max-w-[70%]">
          {match.leagueName}
        </span>
        <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded px-1.5 py-0.5 leading-none">
          FT
        </span>
      </div>

      {/* Teams + Final Score */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1.5">
            <span className={`text-xs font-medium truncate ${result === 'home_win' ? 'text-text-primary' : 'text-text-muted'}`}>
              {match.homeTeam.shortName}
            </span>
            <span className="text-sm font-bold text-text-primary tabular-nums min-w-[24px] text-right">
              {match.score.home}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1">
            <span className={`text-xs font-medium truncate ${result === 'away_win' ? 'text-text-primary' : 'text-text-muted'}`}>
              {match.awayTeam.shortName}
            </span>
            <span className="text-sm font-bold text-text-primary tabular-nums min-w-[24px] text-right">
              {match.score.away}
            </span>
          </div>
        </div>
      </div>

      {/* Half-time Score */}
      {htScore && (
        <p className="text-[10px] text-text-muted tabular-nums mt-1">
          (HT: {htScore.homeHT} - {htScore.awayHT})
        </p>
      )}
    </div>
  );
}

// ─── Results Section Component ─────────────────────────────────────────────

export default function ResultsSection() {
  const finishedMatches = useMemo(
    () => allMatches.filter((m) => m.status === 'finished'),
    []
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-text-primary uppercase tracking-wide">
              RESULTS
            </h2>
          </div>
          <span className="flex items-center justify-center min-w-[20px] h-[20px] rounded-full bg-emerald-500 text-[10px] font-bold text-white leading-none px-1">
            {finishedMatches.length}
          </span>
        </div>
        <button className="flex items-center gap-0.5 text-xs text-text-secondary hover:text-brand-primary transition-colors duration-150">
          See All
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Finished Match Cards Row */}
      {finishedMatches.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
          {finishedMatches.map((match, i) => (
            <motion.div
              key={match.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                ...SPRING_CONFIGS.gentle,
                delay: i * 0.06,
              }}
            >
              <FinishedMatchCard match={match} />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 bg-[#1E293B] rounded-xl border border-border-subtle">
          <Clock className="w-5 h-5 text-text-muted mb-2" />
          <span className="text-xs text-text-muted">No finished matches yet</span>
          <span className="text-[10px] text-text-muted mt-1">Results will appear here</span>
        </div>
      )}
    </motion.section>
  );
}
