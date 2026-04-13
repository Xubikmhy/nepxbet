'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Zap, Flame, TrendingUp, Clock, Plus } from 'lucide-react';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';
import { useMatchStore } from '@/store/useMatchStore';
import { useBettingStore } from '@/store/useBettingStore';
import type { Match, BetSelection } from '@/types';

// ─── Animation Variants ────────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...SPRING_CONFIGS.gentle },
  },
};

// ─── Helper: derive express picks from live matches ────────────────────────────

interface ExpressPick {
  matchId: string;
  matchName: string;
  homeTeam: string;
  awayTeam: string;
  minute?: number;
  period?: string;
  predictedOutcome: string;
  predictedOdds: number;
  confidence: number;
  marketName: string;
  outcomeId: string;
}

function deriveExpressPicks(matches: Record<string, Match>): ExpressPick[] {
  const live = Object.values(matches).filter((m) => m.status === 'live' && m.markets.length > 0);
  const picks: ExpressPick[] = [];

  for (const match of live) {
    if (picks.length >= 4) break;
    const primaryMarket = match.markets[0];
    if (!primaryMarket || primaryMarket.outcomes.length === 0) continue;

    // Find a reasonable "high confidence" pick — lowest odds non-suspended outcome
    const activeOutcomes = primaryMarket.outcomes.filter((o) => !o.suspended);
    if (activeOutcomes.length === 0) continue;

    // Sort by odds ascending (lower odds = higher implied probability)
    const sorted = [...activeOutcomes].sort((a, b) => a.odds - b.odds);
    // Pick the one with the best odds among top 2 (still reasonable confidence)
    const pick = sorted.length > 1 ? sorted[1] : sorted[0];

    const confidence = Math.min(95, Math.round((1 / pick.odds) * 100 + 10 + Math.random() * 5));

    picks.push({
      matchId: match.id,
      matchName: `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`,
      homeTeam: match.homeTeam.shortName,
      awayTeam: match.awayTeam.shortName,
      minute: match.liveData?.minute,
      period: match.liveData?.period,
      predictedOutcome: pick.label,
      predictedOdds: pick.odds,
      confidence,
      marketName: primaryMarket.displayName,
      outcomeId: pick.id,
    });
  }

  return picks;
}

// ─── Express Bet Card ──────────────────────────────────────────────────────────

function ExpressBetCard({ pick, index }: { pick: ExpressPick; index: number }) {
  const addSelection = useBettingStore((s) => s.addSelection);
  const selections = useBettingStore((s) => s.selections);
  const isHot = index === 0;

  const handleAdd = () => {
    const selId = `express-${pick.matchId}-${pick.marketName}-${pick.outcomeId}`;
    if (selections.some((s) => s.id === selId)) return;
    const selection: BetSelection = {
      id: selId,
      matchId: pick.matchId,
      matchName: pick.matchName,
      marketName: pick.marketName,
      outcomeName: pick.predictedOutcome,
      oddsAtSelection: pick.predictedOdds,
      currentOdds: pick.predictedOdds,
      oddsChanged: null,
      timestamp: Date.now(),
      suspended: false,
    };
    addSelection(selection);
  };

  return (
    <motion.div
      variants={cardVariants}
      className={`relative overflow-hidden rounded-xl p-3 border ${
        isHot
          ? 'border-[#FFB800]/30 shadow-[0_0_16px_rgba(255,184,0,0.08)]'
          : 'border-white/5'
      }`}
      style={{
        background: isHot
          ? 'linear-gradient(135deg, rgba(255,184,0,0.06) 0%, rgba(30,41,59,1) 50%, rgba(15,23,42,1) 100%)'
          : 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
      }}
    >
      {/* Shimmer effect for hot picks */}
      {isHot && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{
            background: [
              'linear-gradient(90deg, transparent 0%, rgba(255,184,0,0.04) 50%, transparent 100%)',
              'linear-gradient(90deg, transparent 40%, rgba(255,184,0,0.08) 60%, transparent 100%)',
              'linear-gradient(90deg, transparent 0%, rgba(255,184,0,0.04) 50%, transparent 100%)',
            ],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      <div className="relative z-10">
        {/* Top row: match name + confidence */}
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-white truncate flex-1 mr-2">
            {pick.homeTeam} vs {pick.awayTeam}
          </p>
          <div className="flex items-center gap-1 flex-shrink-0">
            {isHot && (
              <Flame className="w-3 h-3 text-[#FFB800]" />
            )}
            <span className={`text-[9px] font-bold tabular-nums px-1.5 py-0.5 rounded-full ${
              pick.confidence >= 70
                ? 'bg-[#22C55E]/15 text-[#22C55E]'
                : 'bg-[#1C6FBF]/15 text-[#3B9EFF]'
            }`}>
              {pick.confidence}%
            </span>
          </div>
        </div>

        {/* Live minute */}
        {pick.minute !== undefined && (
          <div className="flex items-center gap-1.5 mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#EF4444] animate-pulse" />
            <span className="text-[10px] font-semibold text-[#EF4444] tabular-nums">
              {pick.minute}&apos; {pick.period ?? ''}
            </span>
          </div>
        )}

        {/* Prediction row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-[#22C55E]" />
            <div>
              <span className="text-[10px] text-[#64748B]">Predicted:</span>
              <span className="text-xs font-bold text-white ml-1">{pick.predictedOutcome}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-[#1C6FBF] tabular-nums">
              {pick.predictedOdds.toFixed(2)}
            </span>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleAdd}
              className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#1C6FBF]/15 hover:bg-[#1C6FBF]/25 transition-colors cursor-pointer"
              aria-label="Add to betslip"
            >
              <Plus className="w-4 h-4 text-[#1C6FBF]" />
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function ExpressBetsSection() {
  const matches = useMatchStore((s) => s.matches);
  const addSelection = useBettingStore((s) => s.addSelection);
  const selections = useBettingStore((s) => s.selections);

  const picks = useMemo(() => deriveExpressPicks(matches), [matches]);

  const totalOdds = useMemo(() => {
    if (picks.length === 0) return 0;
    return picks.reduce((acc, p) => acc * p.predictedOdds, 1);
  }, [picks]);

  const handleAddAll = () => {
    for (const pick of picks) {
      const selId = `express-${pick.matchId}-${pick.marketName}-${pick.outcomeId}`;
      if (selections.some((s) => s.id === selId)) continue;
      const selection: BetSelection = {
        id: selId,
        matchId: pick.matchId,
        matchName: pick.matchName,
        marketName: pick.marketName,
        outcomeName: pick.predictedOutcome,
        oddsAtSelection: pick.predictedOdds,
        currentOdds: pick.predictedOdds,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: false,
      };
      addSelection(selection);
    }
  };

  if (picks.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_TIMING.slow / 1000, delay: 0.22 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#FFB800]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">Express Bets</h2>
          <span className="text-[10px]">⚡</span>
          <span className="text-[9px] font-bold text-[#FFB800] bg-[#FFB800]/10 px-1.5 py-0.5 rounded-full border border-[#FFB800]/20">
            Trending
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <TrendingUp className="w-3 h-3 text-[#22C55E]" />
          <span className="text-[10px] font-semibold text-[#22C55E] tabular-nums">
            {totalOdds.toFixed(2)}x
          </span>
        </div>
      </div>

      {/* Express Cards */}
      <motion.div
        className="flex flex-col gap-3"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {picks.map((pick, i) => (
          <ExpressBetCard key={pick.matchId} pick={pick} index={i} />
        ))}
      </motion.div>

      {/* Add All Button */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={handleAddAll}
        className="mt-3 w-full h-11 rounded-xl bg-gradient-to-r from-[#FFB800] to-[#F59E0B] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#FFB800]/20 hover:shadow-[#FFB800]/30 transition-shadow cursor-pointer active:scale-[0.97]"
      >
        <Plus className="w-4 h-4" />
        ADD ALL TO BET SLIP
        <span className="text-[10px] font-semibold opacity-80">({picks.length} picks @ {totalOdds.toFixed(2)}x)</span>
      </motion.button>
    </motion.section>
  );
}
