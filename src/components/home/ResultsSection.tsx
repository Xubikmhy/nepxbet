'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardCheck, ChevronRight } from 'lucide-react';
import { useMatchStore } from '@/store/useMatchStore';
import type { Match } from '@/types';

// ─── Result Card ────────────────────────────────────────────────────────────

function ResultCard({ match }: { match: Match }) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      className="min-w-[260px] sm:min-w-[300px] bg-[#1E293B] rounded-xl p-3 flex-shrink-0 snap-start border border-white/5"
    >
      {/* League + FT Badge */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-[#94A3B8] truncate max-w-[70%]">
          {match.leagueName}
        </span>
        <span className="bg-[#1E293B] text-[#64748B] text-[10px] rounded px-1.5 py-0.5 font-medium leading-none">
          FT
        </span>
      </div>

      {/* Teams + Score */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-white truncate">
          {match.homeTeam.shortName}
        </span>
        <span className="text-sm font-bold text-white bg-[#0D1117] px-2 rounded tabular-nums text-center shrink-0">
          {match.score.home} - {match.score.away}
        </span>
        <span className="text-sm font-medium text-white truncate text-right">
          {match.awayTeam.shortName}
        </span>
      </div>
    </motion.div>
  );
}

// ─── Results Section Component ───────────────────────────────────────────────

export default function ResultsSection() {
  const allMatches = useMatchStore((s) => s.matches);

  const finishedMatches = useMemo(() => {
    return Object.values(allMatches)
      .filter((m) => m.status === 'finished')
      .slice(0, 10);
  }, [allMatches]);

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

      {/* Cards */}
      {finishedMatches.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
          <AnimatePresence>
            {finishedMatches.map((match, i) => (
              <motion.div
                key={match.id}
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
              >
                <ResultCard match={match} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8">
          <ClipboardCheck className="w-5 h-5 text-[#64748B] mb-2" />
          <span className="text-xs text-[#94A3B8]">No recent results</span>
        </div>
      )}
    </section>
  );
}
