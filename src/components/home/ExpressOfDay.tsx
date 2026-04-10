'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Zap, Trophy } from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { allMatches } from '@/lib/mockData';
import type { BetSelection } from '@/types';

// ─── Express Pick Interface ──────────────────────────────────────────────────

interface ExpressPick {
  matchId: string;
  matchName: string;
  leagueName: string;
  outcomeId: string;
  outcomeName: string;
  outcomeShortLabel: string;
  odds: number;
  marketName: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const EXAMPLE_STAKE = 500;

// ─── Express of the Day Component ────────────────────────────────────────────

export default function ExpressOfDay() {
  const addSelection = useBettingStore((s) => s.addSelection);

  // Pick 3 real matches from allMatches
  const expressPicks = useMemo<ExpressPick[]>(() => {
    const picks: ExpressPick[] = [];

    // 1. Football: Liverpool vs Chelsea
    const footballMatch = allMatches.find(
      (m) => m.homeTeam.id === 'liv' && m.awayTeam.id === 'che',
    );
    if (footballMatch && footballMatch.markets.length > 0) {
      const firstMarket = footballMatch.markets[0];
      const firstOutcome = firstMarket.outcomes[0];
      if (firstOutcome) {
        picks.push({
          matchId: footballMatch.id,
          matchName: `${footballMatch.homeTeam.shortName} vs ${footballMatch.awayTeam.shortName}`,
          leagueName: footballMatch.leagueName,
          outcomeId: firstOutcome.id,
          outcomeName: firstOutcome.label,
          outcomeShortLabel: firstOutcome.shortLabel,
          odds: firstOutcome.odds,
          marketName: firstMarket.displayName,
        });
      }
    }

    // 2. Cricket: CSK vs MI
    const cricketMatch = allMatches.find(
      (m) => m.homeTeam.id === 'csk' && m.awayTeam.id === 'mi',
    );
    if (cricketMatch && cricketMatch.markets.length > 0) {
      const firstMarket = cricketMatch.markets[0];
      const firstOutcome = firstMarket.outcomes[0];
      if (firstOutcome) {
        picks.push({
          matchId: cricketMatch.id,
          matchName: `${cricketMatch.homeTeam.shortName} vs ${cricketMatch.awayTeam.shortName}`,
          leagueName: cricketMatch.leagueName,
          outcomeId: firstOutcome.id,
          outcomeName: firstOutcome.label,
          outcomeShortLabel: firstOutcome.shortLabel,
          odds: firstOutcome.odds,
          marketName: firstMarket.displayName,
        });
      }
    }

    // 3. Basketball: Lakers vs Warriors
    const basketballMatch = allMatches.find(
      (m) => m.homeTeam.id === 'lal' && m.awayTeam.id === 'gsw',
    );
    if (basketballMatch && basketballMatch.markets.length > 0) {
      const firstMarket = basketballMatch.markets[0];
      const firstOutcome = firstMarket.outcomes[0];
      if (firstOutcome) {
        picks.push({
          matchId: basketballMatch.id,
          matchName: `${basketballMatch.homeTeam.shortName} vs ${basketballMatch.awayTeam.shortName}`,
          leagueName: basketballMatch.leagueName,
          outcomeId: firstOutcome.id,
          outcomeName: firstOutcome.label,
          outcomeShortLabel: firstOutcome.shortLabel,
          odds: firstOutcome.odds,
          marketName: firstMarket.displayName,
        });
      }
    }

    return picks;
  }, []);

  // Calculate combined odds
  const combinedOdds = useMemo(() => {
    return expressPicks.reduce((acc, pick) => acc * pick.odds, 1);
  }, [expressPicks]);

  // Estimated win from example stake
  const estimatedWin = Math.round(combinedOdds * EXAMPLE_STAKE);

  // Predicted odds string for display
  const predictedOddsString = useMemo(() => {
    return expressPicks.map((p) => p.odds.toFixed(2)).join(' × ');
  }, [expressPicks]);

  // Add all selections to bet slip
  function handleAddToSlip() {
    for (const pick of expressPicks) {
      const selection: BetSelection = {
        id: `${pick.matchId}-${pick.outcomeId}`,
        matchId: pick.matchId,
        matchName: pick.matchName,
        marketName: pick.marketName,
        outcomeName: pick.outcomeName,
        oddsAtSelection: pick.odds,
        currentOdds: pick.odds,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: false,
      };
      addSelection(selection);
    }
  }

  if (expressPicks.length < 2) return null;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#FFB800]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">
            EXPRESS OF THE DAY
          </h2>
        </div>
        <Trophy className="w-4 h-4 text-[#FFB800]" />
      </div>

      {/* Featured Card */}
      <div className="bg-gradient-to-br from-blue-950/40 to-purple-950/20 rounded-xl border border-white/5 overflow-hidden">
        <div className="p-4">
          {/* Heading */}
          <p className="text-sm font-bold text-white mb-3">
            🎯 Today&apos;s Best Acca
          </p>

          {/* Match Summaries */}
          <div className="flex flex-col gap-2 mb-3">
            {expressPicks.map((pick) => (
              <div
                key={pick.matchId}
                className="flex items-center justify-between bg-black/20 rounded-lg px-3 py-2"
              >
                <span className="text-xs text-[#94A3B8] truncate">
                  {pick.matchName}
                </span>
                <span className="text-xs font-semibold text-[#FFB800] tabular-nums ml-2 shrink-0">
                  {pick.odds.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Predicted Odds Chain */}
          <p className="text-xs text-white/60 tabular-nums mb-3">
            {predictedOddsString}
          </p>

          {/* Combined Odds */}
          <p className="text-lg font-bold tabular-nums bg-gradient-to-r from-[#FFB800] to-[#FF8C00] bg-clip-text text-transparent mb-1">
            Total Odds: {combinedOdds.toFixed(2)}
          </p>

          {/* Potential Win */}
          <p className="text-xs text-[#4ADE80] mb-4">
            ₹{EXAMPLE_STAKE.toLocaleString('en-IN')} → ₹{estimatedWin.toLocaleString('en-IN')}
          </p>

          {/* Add to Betslip Button */}
          <button
            onClick={handleAddToSlip}
            className="w-full bg-[#1C6FBF] hover:bg-[#165AA7] active:scale-[0.97] text-white text-sm font-semibold rounded-lg py-3 transition-all duration-150 min-h-[44px] cursor-pointer"
          >
            ADD TO BETSLIP
          </button>
        </div>
      </div>
    </motion.section>
  );
}
