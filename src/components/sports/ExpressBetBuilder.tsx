'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Plus, Flame, TrendingUp, Radio, Sparkles, ArrowUp } from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUIStore } from '@/store/useUIStore';
import { useMatchStore } from '@/store/useMatchStore';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';
import type { BetSelection } from '@/types';

// ─── Types ───────────────────────────────────────────────────────────────────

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

interface ExpressCombo {
  id: string;
  title: string;
  subtitle: string;
  icon: 'flame' | 'trending' | 'radio' | 'zap';
  picks: ExpressPick[];
}

// ─── Constants ───────────────────────────────────────────────────────────────

const EXAMPLE_STAKE = 100;

// Boost multipliers based on number of legs
const BOOST_TIERS: Record<number, { multiplier: number; label: string }> = {
  3: { multiplier: 1.05, label: '1.05x Boost' },
  4: { multiplier: 1.10, label: '1.10x Boost' },
  5: { multiplier: 1.20, label: '1.20x Boost' },
  6: { multiplier: 1.30, label: '1.30x Boost' },
};

function getBoostMultiplier(legs: number): { multiplier: number; label: string } | null {
  if (legs < 3) return null;
  const keys = Object.keys(BOOST_TIERS).map(Number).sort((a, b) => b - a);
  const tier = keys.find((k) => legs >= k);
  return tier ? BOOST_TIERS[tier] : null;
}

// ─── Framer Motion Variants ─────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring' as const, stiffness: 300, damping: 24 },
  },
};

const boostPulseVariants = {
  hidden: { scale: 0.8, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: {
            ...SPRING_CONFIGS.bouncy,
      delay: 0.15,
    },
  },
  pulse: {
    scale: [1, 1.08, 1],
    opacity: [1, 0.85, 1],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: 'easeInOut' as const,
    },
  },
};

const returnVariants = {
  initial: { scale: 1 },
  boost: {
    scale: [1, 1.15, 1],
    color: '#3B9EFF',
    transition: {
      duration: ANIMATION_TIMING.scorePop / 1000,
      ease: 'easeOut' as const,
    },
  },
};

// ─── Icon Helper ─────────────────────────────────────────────────────────────

function ComboIcon({ type }: { type: ExpressCombo['icon'] }) {
  switch (type) {
    case 'flame':
      return <Flame className="w-4 h-4 text-[#3B9EFF]" />;
    case 'trending':
      return <TrendingUp className="w-4 h-4 text-[#3B9EFF]" />;
    case 'radio':
      return <Radio className="w-4 h-4 text-[#3B9EFF]" />;
    case 'zap':
      return <Zap className="w-4 h-4 text-[#3B9EFF]" />;
  }
}

// ─── Express Bet Builder Component ──────────────────────────────────────────

export default function ExpressBetBuilder() {
  const addSelection = useBettingStore((s) => s.addSelection);
  const openBetslip = useUIStore((s) => s.openBetslip);
  const matches = useMatchStore((s) => s.matches);
  const selections = useBettingStore((s) => s.selections);

  // Track animated returns for boost effect
  const [animatedReturns, setAnimatedReturns] = useState<Record<string, number>>({});
  const prevSelectionCountRef = useRef(0);
  const prevReturnsRef = useRef<Record<string, number>>({});

  // Build combos from live/upcoming matches in the store
  const combos = useMemo<ExpressCombo[]>(() => {
    const allMatchesList = Object.values(matches);
    const liveMatches = allMatchesList.filter((m) => m.status === 'live');
    const upcomingMatches = allMatchesList.filter((m) => m.status === 'upcoming');
    const activeMatches = [...liveMatches, ...upcomingMatches];

    const result: ExpressCombo[] = [];

    // Helper: find match by team ids
    function findByTeams(
      homeId: string,
      awayId: string,
    ) {
      return activeMatches.find(
        (m) => m.homeTeam.id === homeId && m.awayTeam.id === awayId,
      );
    }

    // ─── Combo 1: Combo of the Day (3 match winners) ────────────────────
    {
      const picks: ExpressPick[] = [];

      const m1 = findByTeams('liv', 'che');
      if (m1 && m1.markets.length > 0) {
        const market = m1.markets[0];
        const outcome = market.outcomes.find((o) => !o.suspended);
        if (outcome) {
          picks.push({
            matchId: m1.id,
            matchName: `${m1.homeTeam.shortName} vs ${m1.awayTeam.shortName}`,
            leagueName: m1.leagueName,
            outcomeId: outcome.id,
            outcomeName: outcome.label,
            outcomeShortLabel: outcome.shortLabel,
            odds: outcome.odds,
            marketName: market.displayName,
          });
        }
      }

      const m2 = findByTeams('atm', 'sev');
      if (m2 && m2.markets.length > 0) {
        const market = m2.markets[0];
        const outcome = market.outcomes.find((o) => !o.suspended);
        if (outcome) {
          picks.push({
            matchId: m2.id,
            matchName: `${m2.homeTeam.shortName} vs ${m2.awayTeam.shortName}`,
            leagueName: m2.leagueName,
            outcomeId: outcome.id,
            outcomeName: outcome.label,
            outcomeShortLabel: outcome.shortLabel,
            odds: outcome.odds,
            marketName: market.displayName,
          });
        }
      }

      const m3 = findByTeams('lal', 'gsw');
      if (m3 && m3.markets.length > 0) {
        const market = m3.markets[0];
        const outcome = market.outcomes.find((o) => !o.suspended);
        if (outcome) {
          picks.push({
            matchId: m3.id,
            matchName: `${m3.homeTeam.shortName} vs ${m3.awayTeam.shortName}`,
            leagueName: m3.leagueName,
            outcomeId: outcome.id,
            outcomeName: outcome.label,
            outcomeShortLabel: outcome.shortLabel,
            odds: outcome.odds,
            marketName: market.displayName,
          });
        }
      }

      // Fallback: pick from any active matches if specific ones not found
      if (picks.length < 3) {
        const usedIds = new Set(picks.map((p) => p.matchId));
        for (const m of activeMatches) {
          if (picks.length >= 3) break;
          if (usedIds.has(m.id)) continue;
          if (m.markets.length > 0) {
            const market = m.markets[0];
            const outcome = market.outcomes.find((o) => !o.suspended);
            if (outcome) {
              picks.push({
                matchId: m.id,
                matchName: `${m.homeTeam.shortName} vs ${m.awayTeam.shortName}`,
                leagueName: m.leagueName,
                outcomeId: outcome.id,
                outcomeName: outcome.label,
                outcomeShortLabel: outcome.shortLabel,
                odds: outcome.odds,
                marketName: market.displayName,
              });
              usedIds.add(m.id);
            }
          }
        }
      }

      if (picks.length >= 2) {
        result.push({
          id: 'combo-of-the-day',
          title: 'Combo of the Day',
          subtitle: '3 match winners combined',
          icon: 'flame',
          picks: picks.slice(0, 3),
        });
      }
    }

    // ─── Combo 2: Over/Under Special ────────────────────────────────────
    {
      const picks: ExpressPick[] = [];

      // Find 2 matches with Over/Under 2.5 markets
      for (const m of activeMatches) {
        if (picks.length >= 2) break;
        const ouMarket = m.markets.find(
          (mk) => mk.type === 'over_under' && !mk.suspended,
        );
        if (ouMarket) {
          const overOutcome = ouMarket.outcomes.find(
            (o) => o.label.startsWith('Over') && !o.suspended,
          );
          if (overOutcome) {
            picks.push({
              matchId: m.id,
              matchName: `${m.homeTeam.shortName} vs ${m.awayTeam.shortName}`,
              leagueName: m.leagueName,
              outcomeId: overOutcome.id,
              outcomeName: overOutcome.label,
              outcomeShortLabel: overOutcome.shortLabel,
              odds: overOutcome.odds,
              marketName: ouMarket.displayName,
            });
          }
        }
      }

      // Add 1 match winner
      const usedIds = new Set(picks.map((p) => p.matchId));
      for (const m of activeMatches) {
        if (usedIds.has(m.id)) continue;
        if (m.markets.length > 0) {
          const market = m.markets[0];
          const outcome = market.outcomes.find((o) => !o.suspended);
          if (outcome) {
            picks.push({
              matchId: m.id,
              matchName: `${m.homeTeam.shortName} vs ${m.awayTeam.shortName}`,
              leagueName: m.leagueName,
              outcomeId: outcome.id,
              outcomeName: outcome.label,
              outcomeShortLabel: outcome.shortLabel,
              odds: outcome.odds,
              marketName: market.displayName,
            });
            break;
          }
        }
      }

      if (picks.length >= 2) {
        result.push({
          id: 'over-under-special',
          title: 'Over/Under Special',
          subtitle: '2 Over picks + 1 match winner',
          icon: 'trending',
          picks: picks.slice(0, 3),
        });
      }
    }

    // ─── Combo 3: Live Acca ─────────────────────────────────────────────
    {
      const picks: ExpressPick[] = [];
      const usedIds = new Set<string>();

      for (const m of liveMatches) {
        if (picks.length >= 3) break;
        if (usedIds.has(m.id)) continue;
        if (m.markets.length > 0) {
          const market = m.markets[0];
          const outcome = market.outcomes.find((o) => !o.suspended);
          if (outcome) {
            picks.push({
              matchId: m.id,
              matchName: `${m.homeTeam.shortName} vs ${m.awayTeam.shortName}`,
              leagueName: m.leagueName,
              outcomeId: outcome.id,
              outcomeName: outcome.label,
              outcomeShortLabel: outcome.shortLabel,
              odds: outcome.odds,
              marketName: market.displayName,
            });
            usedIds.add(m.id);
          }
        }
      }

      // If not enough live matches, fill from upcoming
      if (picks.length < 3) {
        for (const m of upcomingMatches) {
          if (picks.length >= 3) break;
          if (usedIds.has(m.id)) continue;
          if (m.markets.length > 0) {
            const market = m.markets[0];
            const outcome = market.outcomes.find((o) => !o.suspended);
            if (outcome) {
              picks.push({
                matchId: m.id,
                matchName: `${m.homeTeam.shortName} vs ${m.awayTeam.shortName}`,
                leagueName: m.leagueName,
                outcomeId: outcome.id,
                outcomeName: outcome.label,
                outcomeShortLabel: outcome.shortLabel,
                odds: outcome.odds,
                marketName: market.displayName,
              });
              usedIds.add(m.id);
            }
          }
        }
      }

      if (picks.length >= 2) {
        result.push({
          id: 'live-acca',
          title: 'Live Acca',
          subtitle: '3 live match selections',
          icon: 'radio',
          picks: picks.slice(0, 3),
        });
      }
    }

    // ─── Combo 4: High Odds Special ─────────────────────────────────────
    {
      const picks: ExpressPick[] = [];
      const usedIds = new Set<string>();

      // Find selections with odds > 3.0
      for (const m of activeMatches) {
        if (picks.length >= 2) break;
        if (usedIds.has(m.id)) continue;
        for (const market of m.markets) {
          if (market.suspended) continue;
          const highOdd = market.outcomes.find(
            (o) => o.odds > 3.0 && !o.suspended,
          );
          if (highOdd) {
            picks.push({
              matchId: m.id,
              matchName: `${m.homeTeam.shortName} vs ${m.awayTeam.shortName}`,
              leagueName: m.leagueName,
              outcomeId: highOdd.id,
              outcomeName: highOdd.label,
              outcomeShortLabel: highOdd.shortLabel,
              odds: highOdd.odds,
              marketName: market.displayName,
            });
            usedIds.add(m.id);
            break;
          }
        }
      }

      if (picks.length >= 2) {
        result.push({
          id: 'high-odds-special',
          title: 'High Odds Special',
          subtitle: '2 selections with odds > 3.0',
          icon: 'zap',
          picks: picks.slice(0, 2),
        });
      }
    }

    return result;
  }, [matches]);

  // ─── Add all picks of a combo to betslip ────────────────────────────────

  function handleAddToSlip(combo: ExpressCombo) {
    for (const pick of combo.picks) {
      const selection: BetSelection = {
        id: `${pick.matchId}-${pick.marketName}-${pick.outcomeId}`,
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
    openBetslip();
  }

  if (combos.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#3B9EFF]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">
            ⚡ Express Bets
          </h2>
        </div>
        {/* Quick Boost Info Pill */}
        <motion.div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
          style={{
            background: 'linear-gradient(135deg, rgba(59,158,255,0.12) 0%, rgba(59,158,255,0.04) 100%)',
            border: '1px solid rgba(59,158,255,0.2)',
          }}
          animate={selections.length >= 3 ? 'pulse' : undefined}
          variants={selections.length >= 3 ? boostPulseVariants : undefined}
        >
          <Sparkles className="w-3 h-3 text-[#3B9EFF]" />
          <span className="text-[10px] font-bold text-[#3B9EFF]">
            {selections.length >= 3
              ? `${getBoostMultiplier(selections.length)?.label} Active!`
              : `${3 - selections.length} more for boost`
            }
          </span>
        </motion.div>
      </div>

      {/* Combo Cards Grid */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 gap-3"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {combos.map((combo) => {
          const combinedOdds = combo.picks.reduce(
            (acc, pick) => acc * pick.odds,
            1,
          );
          const potentialWin = Math.round(combinedOdds * EXAMPLE_STAKE);

          return (
            <motion.div
              key={combo.id}
              variants={cardVariants}
              className="bg-gradient-to-r from-[#1C6FBF]/10 to-[#3B9EFF]/10 border border-[#1C6FBF]/20 rounded-xl overflow-hidden"
            >
              {/* Card Header */}
              <div className="flex items-center gap-2 px-4 pt-3 pb-2">
                <ComboIcon type={combo.icon} />
                <div className="flex flex-col">
                  <h3 className="text-xs font-bold text-white leading-tight">
                    {combo.title}
                  </h3>
                  <p className="text-[10px] text-[#94A3B8] leading-tight">
                    {combo.subtitle}
                  </p>
                </div>
              </div>

              {/* Selection Rows */}
              <div className="flex flex-col gap-1 px-4 pb-2">
                {combo.picks.map((pick) => (
                  <div
                    key={pick.matchId}
                    className="flex items-center justify-between bg-black/20 rounded-lg px-3 py-2"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-medium text-white truncate">
                        {pick.matchName}
                      </span>
                      <span className="text-[10px] text-[#94A3B8] truncate">
                        {pick.outcomeName}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#3B9EFF] tabular-nums ml-2 shrink-0">
                      {pick.odds.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Boost Indicator for 3+ legs */}
              {combo.picks.length >= 3 && (() => {
                const boost = getBoostMultiplier(combo.picks.length);
                if (!boost) return null;
                const boostedWin = Math.round(potentialWin * boost.multiplier);
                return (
                  <motion.div
                    className="mx-4 mb-2 rounded-lg px-3 py-2 flex items-center justify-between"
                    style={{
                      background: 'linear-gradient(135deg, rgba(59,158,255,0.1) 0%, rgba(59,158,255,0.03) 100%)',
                      border: '1px solid rgba(59,158,255,0.18)',
                    }}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_CONFIGS.gentle }}
                  >
                    <div className="flex items-center gap-1.5">
                      <motion.div
                        animate={{ rotate: [0, 15, -15, 0] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' as const }}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#3B9EFF]" />
                      </motion.div>
                      <span className="text-[10px] font-bold text-[#3B9EFF] uppercase tracking-wide">
                        Quick Boost {boost.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-[#64748B] line-through tabular-nums">
                        ₹{potentialWin.toLocaleString('en-IN')}
                      </span>
                      <ArrowUp className="w-3 h-3 text-[#22C55E]" />
                      <motion.span
                        className="text-xs font-bold text-[#22C55E] tabular-nums"
                        key={combo.id + '-boosted'}
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ ...SPRING_CONFIGS.bouncy }}
                      >
                        ₹{boostedWin.toLocaleString('en-IN')}
                      </motion.span>
                    </div>
                  </motion.div>
                );
              })()}

              {/* Combined Odds & Potential Win */}
              <div className="flex items-center justify-between px-4 pb-2">
                <span className="text-lg font-extrabold text-[#3B9EFF] tabular-nums">
                  {combinedOdds.toFixed(2)}x
                </span>
                <motion.span
                  className="text-xs font-semibold text-[#22C55E] tabular-nums"
                  key={`return-${combo.id}-${combo.picks.length}`}
                  initial={{ scale: 0.9, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                                        ...SPRING_CONFIGS.bouncy,
                    duration: ANIMATION_TIMING.scorePop / 1000,
                  }}
                >
                  Stake ₹{EXAMPLE_STAKE} → ₹{potentialWin.toLocaleString('en-IN')}
                </motion.span>
              </div>

              {/* Add to Slip Button */}
              <div className="px-4 pb-3">
                <motion.button
                  onClick={() => handleAddToSlip(combo)}
                  className="w-full flex items-center justify-center gap-2 bg-[#1C6FBF] hover:bg-[#165AA7] text-white text-xs font-semibold rounded-lg py-2.5 transition-colors duration-150 min-h-[44px] cursor-pointer"
                  style={{
                    boxShadow: combo.picks.length >= 3
                      ? '0 4px 14px rgba(28,111,191,0.3), 0 0 0 1px rgba(59,158,255,0.15)'
                      : 'none',
                  }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add to Slip
                  {combo.picks.length >= 3 && (
                    <span className="flex items-center gap-0.5 ml-1 text-[10px] bg-[#3B9EFF]/20 text-[#3B9EFF] px-1.5 py-0.5 rounded-full font-bold">
                      <Sparkles className="w-2.5 h-2.5" />
                      Boosted
                    </span>
                  )}
                </motion.button>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
