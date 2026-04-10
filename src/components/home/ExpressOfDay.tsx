'use client';

import { useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Zap, Trophy, ChevronRight } from 'lucide-react';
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
  sportIcon: string;
}

// ─── Default Stake ───────────────────────────────────────────────────────────

const DEFAULT_STAKE = 100;

// ─── Express of the Day Component ────────────────────────────────────────────

export default function ExpressOfDay() {
  const addSelection = useBettingStore((s) => s.addSelection);

  // Pick 3 real matches from allMatches (mix of football/cricket/basketball)
  const expressPicks = useMemo<ExpressPick[]>(() => {
    const picks: ExpressPick[] = [];

    // 1. Football: Liverpool vs Chelsea (homeTeam.id === "liv")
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
          sportIcon: '⚽',
        });
      }
    }

    // 2. Cricket: CSK vs MI (homeTeam.id === "csk")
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
          sportIcon: '🏏',
        });
      }
    }

    // 3. Basketball: Lakers vs Warriors (homeTeam.id === "lal")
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
          sportIcon: '🏀',
        });
      }
    }

    return picks;
  }, []);

  // Calculate combined odds
  const combinedOdds = useMemo(() => {
    return expressPicks.reduce((acc, pick) => acc * pick.odds, 1);
  }, [expressPicks]);

  // Estimated win
  const estimatedWin = combinedOdds * DEFAULT_STAKE;

  // Add all selections to bet slip
  const handleAddToSlip = useCallback(() => {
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
  }, [expressPicks, addSelection]);

  if (expressPicks.length < 2) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <div className="bg-gradient-to-br from-purple-900/60 to-[#1E293B] border border-purple-500/20 rounded-xl overflow-hidden">
        {/* ── Header: Icon + Title + Total Odds ── */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-purple-500/20">
              <Zap className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide uppercase">
                Express of the Day
              </h2>
              <p className="text-[10px] text-[#94A3B8] mt-0.5">
                Expert picks • {expressPicks.length} selections
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1.5 bg-purple-500/20 border border-purple-500/30 rounded-lg px-3 py-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#FFB800]" />
              <span className="text-sm font-bold text-[#FFB800] tabular-nums">
                {combinedOdds.toFixed(2)}
              </span>
            </div>
            <span className="text-[10px] text-[#64748B] mt-1">Total Odds</span>
          </div>
        </div>

        {/* ── Divider ── */}
        <div className="mx-4 border-t border-purple-500/10" />

        {/* ── Match Picks ── */}
        <div className="px-4 py-3 flex flex-col gap-2">
          {expressPicks.map((pick, index) => (
            <motion.div
              key={pick.matchId}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.15 + index * 0.08 }}
              className="flex items-center justify-between bg-black/20 rounded-lg px-3 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="text-base shrink-0" role="img" aria-label={pick.leagueName}>
                  {pick.sportIcon}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {pick.matchName}
                  </p>
                  <p className="text-[10px] text-[#64748B] truncate">
                    {pick.leagueName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="text-xs font-medium text-[#94A3B8]">
                  {pick.outcomeShortLabel}
                </span>
                <span className="text-sm font-bold text-white bg-purple-500/20 px-2 py-0.5 rounded-md tabular-nums min-w-[44px] text-center">
                  {pick.odds.toFixed(2)}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ── Bottom: Estimated Win + Add to Slip ── */}
        <div className="flex items-center justify-between px-4 py-3 bg-black/10">
          <div>
            <p className="text-[10px] text-[#64748B] uppercase tracking-wide">
              Estimated Win
            </p>
            <p className="text-base font-bold text-[#FFB800] tabular-nums mt-0.5">
              ₹{estimatedWin.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[10px] text-[#64748B]">
              for ₹{DEFAULT_STAKE} stake
            </p>
          </div>

          <button
            onClick={handleAddToSlip}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white font-semibold text-sm px-5 py-3 rounded-lg transition-colors duration-150 min-h-[44px] cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <span>Add to Slip</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
