'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Clock, Copy, Check, ChevronDown, ArrowDown } from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUIStore } from '@/store/useUIStore';
import { allMatches } from '@/lib/mockData';
import type { BetSelection } from '@/types';

// ─── Express Pick Interface ──────────────────────────────────────────────────

interface ExpressPick {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  leagueName: string;
  countryCode: string;
  outcomeId: string;
  outcomeName: string;
  outcomeShortLabel: string;
  odds: number;
  marketName: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const EXAMPLE_STAKE = 500;
const TIMER_HOURS = 7;
const TIMER_MINUTES = 23;

// ─── Countdown Timer Hook ───────────────────────────────────────────────────

function useCountdown(hours: number, minutes: number) {
  const [totalSeconds, setTotalSeconds] = useState(hours * 3600 + minutes * 60);

  useEffect(() => {
    const interval = setInterval(() => {
      setTotalSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  return {
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    totalSeconds,
  };
}

// ─── Animated Counter ───────────────────────────────────────────────────────

function AnimatedNumber({ value, prefix = '', suffix = '' }: { value: number; prefix?: string; suffix?: string }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const duration = 800;
    const startTime = Date.now();
    const startVal = 0;

    function animate() {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (value - startVal) * eased);
      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    }
    requestAnimationFrame(animate);
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}{displayValue.toLocaleString('en-IN')}{suffix}
    </span>
  );
}

// ─── Express of the Day Component ────────────────────────────────────────────

export default function ExpressOfDay() {
  const addSelection = useBettingStore((s) => s.addSelection);
  const openBetslip = useUIStore((s) => s.openBetslip);
  const addToast = useUIStore((s) => s.addToast);
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const timer = useCountdown(TIMER_HOURS, TIMER_MINUTES);

  // Pick 4 curated matches from allMatches
  const expressPicks = useMemo<ExpressPick[]>(() => {
    const picks: ExpressPick[] = [];

    // Helper to add a match pick
    function tryAddMatch(homeId: string, awayId: string, marketIndex = 0, outcomeIndex = 0) {
      const match = allMatches.find(
        (m) => m.homeTeam.id === homeId && m.awayTeam.id === awayId,
      );
      if (match && match.markets.length > 0) {
        const marketIdx = Math.min(marketIndex, match.markets.length - 1);
        const market = match.markets[marketIdx];
        const outcomeIdx = Math.min(outcomeIndex, market.outcomes.length - 1);
        const outcome = market.outcomes[outcomeIdx];
        if (outcome) {
          picks.push({
            matchId: match.id,
            homeTeam: match.homeTeam.shortName,
            awayTeam: match.awayTeam.shortName,
            leagueName: match.leagueName,
            countryCode: match.countryCode,
            outcomeId: outcome.id,
            outcomeName: outcome.label,
            outcomeShortLabel: outcome.shortLabel,
            odds: outcome.odds,
            marketName: market.displayName,
          });
        }
      }
    }

    tryAddMatch('liv', 'che');      // Liverpool vs Chelsea
    tryAddMatch('csk', 'mi');        // CSK vs MI
    tryAddMatch('lal', 'gsw');      // Lakers vs Warriors
    tryAddMatch('mci', 'ars');      // Man City vs Arsenal

    return picks;
  }, []);

  // Calculate combined odds
  const combinedOdds = useMemo(() => {
    return expressPicks.reduce((acc, pick) => acc * pick.odds, 1);
  }, [expressPicks]);

  // Estimated win from example stake
  const estimatedWin = Math.round(combinedOdds * EXAMPLE_STAKE);

  // Add all selections to bet slip
  const handleAddToSlip = useCallback(() => {
    for (const pick of expressPicks) {
      const selection: BetSelection = {
        id: `${pick.matchId}-${pick.outcomeId}`,
        matchId: pick.matchId,
        matchName: `${pick.homeTeam} vs ${pick.awayTeam}`,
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
    openBetslip();
    addToast({
      type: 'success',
      title: 'Express Added!',
      message: `${expressPicks.length} selections added to betslip`,
    });
  }, [expressPicks, addSelection, openBetslip, addToast]);

  // Copy share link (mock)
  const handleCopy = useCallback(() => {
    setCopied(true);
    addToast({
      type: 'success',
      title: 'Copied!',
      message: 'Express link copied to clipboard',
    });
    setTimeout(() => setCopied(false), 2000);
  }, [addToast]);

  if (expressPicks.length < 2) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-[#FFB800]/15">
            <Zap className="w-3.5 h-3.5 text-[#FFB800]" />
          </div>
          <h2 className="text-sm font-bold text-white">
            Express of the Day
          </h2>
          <span className="text-[10px]">🔥</span>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0F172A] border border-white/5">
          <Clock className="w-3 h-3 text-[#64748B]" />
          <span className="text-[10px] font-bold text-[#94A3B8] tabular-nums">
            {timer.hours}:{timer.minutes}:{timer.seconds}
          </span>
        </div>
      </div>

      {/* Main Card with gradient border */}
      <div className="relative rounded-xl overflow-hidden">
        {/* Gradient border */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#1C6FBF] via-[#1C6FBF]/50 to-[#1C6FBF]/10 p-[1.5px]">
          <div className="w-full h-full bg-[#1E293B] rounded-[10px]" />
        </div>

        <div className="relative bg-[#1E293B] rounded-xl">
          {/* Fire header banner */}
          <div className="relative overflow-hidden bg-gradient-to-r from-[#1C6FBF]/20 via-[#1C6FBF]/10 to-transparent px-4 pt-4 pb-3">
            {/* Decorative glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#1C6FBF]/10 rounded-full blur-3xl" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-white">
                  🔥 Today&apos;s Best Acca
                </p>
                <p className="text-[10px] text-[#94A3B8] mt-0.5">
                  {expressPicks.length} selections · {expressPicks.length > 3 ? 'Safe' : 'Medium'} risk
                </p>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#94A3B8]" />
                )}
              </motion.button>
            </div>
          </div>

          {/* Selections */}
          <div className="px-4 pb-4">
            <div className="flex flex-col gap-0 relative">
              {expressPicks.map((pick, index) => (
                <motion.div
                  key={pick.matchId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + index * 0.08, duration: 0.3 }}
                >
                  {/* Connecting line */}
                  {index > 0 && (
                    <div className="flex justify-center py-1">
                      <div className="flex flex-col items-center">
                        <motion.div
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{ delay: 0.15 + index * 0.08, duration: 0.3 }}
                          className="w-px h-4 bg-gradient-to-b from-[#1C6FBF]/40 to-[#1C6FBF]/10 origin-top"
                        />
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.2 + index * 0.08, duration: 0.2 }}
                        >
                          <ArrowDown className="w-3 h-3 text-[#1C6FBF]/40" />
                        </motion.div>
                        <motion.div
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{ delay: 0.25 + index * 0.08, duration: 0.3 }}
                          className="w-px h-4 bg-gradient-to-b from-[#1C6FBF]/10 to-[#1C6FBF]/40 origin-top"
                        />
                      </div>
                    </div>
                  )}

                  {/* Selection Card */}
                  <motion.div
                    whileHover={{ scale: 1.01 }}
                    className={`
                      bg-[#0F172A]/60 rounded-xl border border-white/5 p-3
                      hover:border-[#1C6FBF]/30 transition-all duration-200
                    `}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        {/* League + Market */}
                        <p className="text-[10px] text-[#64748B] font-medium mb-1">
                          {pick.leagueName}
                        </p>
                        {/* Teams */}
                        <p className="text-xs font-semibold text-white truncate">
                          {pick.homeTeam} vs {pick.awayTeam}
                        </p>
                        {/* Selection */}
                        <p className="text-[10px] text-[#94A3B8] mt-0.5">
                          {pick.marketName}: <span className="text-white font-medium">{pick.outcomeName}</span>
                        </p>
                      </div>

                      {/* Odds badge */}
                      <div className="shrink-0 ml-3 flex flex-col items-end">
                        <div className="px-2.5 py-1 rounded-lg bg-[#FFB800]/10 border border-[#FFB800]/20">
                          <span className="text-sm font-bold text-[#FFB800] tabular-nums">
                            {pick.odds.toFixed(2)}
                          </span>
                        </div>
                        <span className="text-[9px] text-[#64748B] mt-0.5 font-medium">
                          {pick.outcomeShortLabel}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              ))}
            </div>

            {/* Combined Odds + Return */}
            <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-[#FFB800]/5 to-[#FFB800]/10 border border-[#FFB800]/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                  Combined Odds
                </span>
                <span className="text-xl font-bold text-[#FFB800] tabular-nums">
                  {combinedOdds.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                  Potential Return
                </span>
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="text-sm font-bold text-[#22C55E] tabular-nums"
                >
                  <AnimatedNumber value={estimatedWin} prefix="₹" />
                  <span className="text-[10px] text-[#64748B] font-medium ml-1.5">
                    (₹{EXAMPLE_STAKE.toLocaleString('en-IN')} stake)
                  </span>
                </motion.span>
              </div>

              {/* Odds breakdown chain */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 pt-2 border-t border-white/5">
                      <p className="text-[10px] text-[#64748B] tabular-nums">
                        {expressPicks.map((p) => p.odds.toFixed(2)).join(' × ')}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Expand toggle */}
              <button
                onClick={() => setIsExpanded((prev) => !prev)}
                className="flex items-center gap-1 mt-1 cursor-pointer"
              >
                <ChevronDown className={`w-3 h-3 text-[#64748B] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                <span className="text-[9px] text-[#64748B]">odds breakdown</span>
              </button>
            </div>

            {/* Add to Betslip Button */}
            <motion.button
              whileTap={{ scale: 0.97 }}
              whileHover={{ scale: 1.01 }}
              onClick={handleAddToSlip}
              className="w-full mt-3 bg-gradient-to-r from-[#1C6FBF] to-[#165AA7] hover:from-[#2080D6] hover:to-[#1C6FBF] text-white text-sm font-bold rounded-xl py-3.5 transition-all duration-200 min-h-[44px] cursor-pointer shadow-[0_4px_15px_rgba(28,111,191,0.3)] flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" />
              COPY TO BETSLIP
              <span className="text-[10px] font-medium text-white/70 ml-1">
                ({expressPicks.length} picks)
              </span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
