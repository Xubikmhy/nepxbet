'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardCheck,
  ChevronRight,
  Clock,
  Eye,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { useMatchStore } from '@/store/useMatchStore';
import type { Match } from '@/types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getDateLabel(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const matchDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (matchDay.getTime() === today.getTime()) return 'Today';
  if (matchDay.getTime() === yesterday.getTime()) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

function getMatchResultBadge(homeScore: number, awayScore: number): {
  label: string;
  bg: string;
  textColor: string;
} {
  if (homeScore > awayScore) {
    return { label: 'H', bg: 'bg-[#3FB950]/20', textColor: 'text-[#3FB950]' };
  }
  if (awayScore > homeScore) {
    return { label: 'A', bg: 'bg-[#F85149]/20', textColor: 'text-[#F85149]' };
  }
  return { label: 'D', bg: 'bg-[#94A3B8]/20', textColor: 'text-[#94A3B8]' };
}

function formatMatchTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// ─── Result Card ──────────────────────────────────────────────────────────────

function ResultCard({ match, index }: { match: Match; index: number }) {
  const badge = getMatchResultBadge(match.score.home, match.score.away);
  const dateLabel = getDateLabel(match.startTime);
  const time = formatMatchTime(match.startTime);

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      className="min-w-[260px] sm:min-w-[300px] bg-[#1E293B] rounded-xl p-3 flex-shrink-0 snap-start border border-white/5 relative overflow-hidden"
    >
      {/* Subtle gradient top accent */}
      <div
        className={`absolute top-0 left-0 right-0 h-0.5 ${
          match.score.home > match.score.away
            ? 'bg-gradient-to-r from-transparent via-[#3FB950] to-transparent'
            : match.score.away > match.score.home
              ? 'bg-gradient-to-r from-transparent via-[#F85149] to-transparent'
              : 'bg-gradient-to-r from-transparent via-[#94A3B8] to-transparent'
        }`}
      />

      {/* League + Result Badge + Time */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-[#94A3B8] truncate max-w-[55%]">
          {match.leagueName}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 text-[9px] text-[#64748B]">
            <Clock className="w-2.5 h-2.5" />
            {dateLabel} {time}
          </span>
          <span className={`${badge.bg} ${badge.textColor} text-[9px] font-bold rounded px-1.5 py-0.5 leading-none`}>
            {badge.label}
          </span>
        </div>
      </div>

      {/* Teams + Score */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-sm font-medium text-white truncate">
            {match.homeTeam.shortName}
          </span>
          {match.score.home > match.score.away && (
            <TrendingUp className="w-3 h-3 text-[#3FB950] shrink-0" />
          )}
        </div>
        <span className="text-sm font-bold text-white bg-[#0F172A] px-2.5 py-1 rounded tabular-nums text-center shrink-0">
          {match.score.home} - {match.score.away}
        </span>
        <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
          {match.score.away > match.score.home && (
            <TrendingUp className="w-3 h-3 text-[#3FB950] shrink-0" />
          )}
          <span className="text-sm font-medium text-white truncate text-right">
            {match.awayTeam.shortName}
          </span>
        </div>
      </div>

      {/* View Details link */}
      <motion.button
        whileHover={{ x: 2 }}
        className="flex items-center gap-0.5 mt-2.5 text-[10px] text-[#3B9EFF] hover:text-[#5FC0FF] transition-colors cursor-pointer"
        onClick={(e) => e.stopPropagation()}
      >
        <Eye className="w-3 h-3" />
        <span>View Details</span>
        <ChevronRight className="w-3 h-3" />
      </motion.button>
    </motion.div>
  );
}

// ─── Date Group Header ────────────────────────────────────────────────────────

function DateGroupHeader({
  label,
  count,
}: {
  label: string;
  count: number;
}) {
  return (
    <div className="flex items-center gap-2 py-1.5">
      <div className="h-px flex-1 bg-[#2A2D42]" />
      <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider shrink-0">
        {label}
      </span>
      <span className="text-[9px] text-[#94A3B8] bg-[#1E293B] px-1.5 py-0.5 rounded-full tabular-nums">
        {count}
      </span>
      <div className="h-px flex-1 bg-[#2A2D42]" />
    </div>
  );
}

// ─── Results Section Component ────────────────────────────────────────────────

export default function ResultsSection() {
  const allMatches = useMatchStore((s) => s.matches);

  const finishedMatches = useMemo(() => {
    return Object.values(allMatches)
      .filter((m) => m.status === 'finished')
      .slice(0, 10);
  }, [allMatches]);

  // Group by date label
  const groupedByDate = useMemo(() => {
    const groups: Record<string, Match[]> = {};
    for (const match of finishedMatches) {
      const label = getDateLabel(match.startTime);
      if (!groups[label]) groups[label] = [];
      groups[label].push(match);
    }
    return groups;
  }, [finishedMatches]);

  const dateGroups = Object.entries(groupedByDate);

  return (
    <section>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-[#1C6FBF]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">
            RESULTS
          </h2>
          <span className="flex items-center justify-center min-w-[20px] h-[20px] rounded-full bg-[#1C6FBF] text-[10px] font-bold text-white leading-none px-1">
            {finishedMatches.length}
          </span>
        </div>
        <button className="flex items-center gap-0.5 text-xs text-[#94A3B8] hover:text-white transition-colors duration-150 cursor-pointer">
          See All
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Grouped Cards */}
      {finishedMatches.length > 0 ? (
        <div className="flex flex-col gap-3">
          <AnimatePresence>
            {dateGroups.map(([dateLabel, matches], groupIdx) => (
              <motion.div
                key={dateLabel}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: groupIdx * 0.08, ease: [0.32, 0.72, 0, 1] }}
              >
                <DateGroupHeader label={dateLabel} count={matches.length} />
                <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
                  {matches.map((match, i) => (
                    <motion.div
                      key={match.id}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: groupIdx * 0.08 + i * 0.05 }}
                    >
                      <ResultCard match={match} index={groupIdx * 10 + i} />
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col items-center justify-center py-8"
        >
          <ClipboardCheck className="w-5 h-5 text-[#64748B] mb-2" />
          <span className="text-xs text-[#94A3B8]">No recent results</span>
        </motion.div>
      )}
    </section>
  );
}
