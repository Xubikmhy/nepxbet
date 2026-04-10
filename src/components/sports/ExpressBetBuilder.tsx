'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Zap, Plus, Flame, TrendingUp, Radio } from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUIStore } from '@/store/useUIStore';
import { useMatchStore } from '@/store/useMatchStore';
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
    transition: { type: 'spring', stiffness: 300, damping: 24 },
  },
};

// ─── Icon Helper ─────────────────────────────────────────────────────────────

function ComboIcon({ type }: { type: ExpressCombo['icon'] }) {
  switch (type) {
    case 'flame':
      return <Flame className="w-4 h-4 text-[#FFB800]" />;
    case 'trending':
      return <TrendingUp className="w-4 h-4 text-[#FFB800]" />;
    case 'radio':
      return <Radio className="w-4 h-4 text-[#FFB800]" />;
    case 'zap':
      return <Zap className="w-4 h-4 text-[#FFB800]" />;
  }
}

// ─── Express Bet Builder Component ──────────────────────────────────────────

export default function ExpressBetBuilder() {
  const addSelection = useBettingStore((s) => s.addSelection);
  const openBetslip = useUIStore((s) => s.openBetslip);
  const matches = useMatchStore((s) => s.matches);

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
      <div className="flex items-center gap-2">
        <Zap className="w-4 h-4 text-[#FFB800]" />
        <h2 className="text-sm font-bold text-white uppercase tracking-wide">
          ⚡ Express Bets
        </h2>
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
              className="bg-gradient-to-r from-[#1C6FBF]/10 to-[#FFB800]/10 border border-[#1C6FBF]/20 rounded-xl overflow-hidden"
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
                    <span className="text-xs font-bold text-[#FFB800] tabular-nums ml-2 shrink-0">
                      {pick.odds.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Combined Odds & Potential Win */}
              <div className="flex items-center justify-between px-4 pb-2">
                <span className="text-lg font-extrabold text-[#FFB800] tabular-nums">
                  {combinedOdds.toFixed(2)}x
                </span>
                <span className="text-xs font-semibold text-[#22C55E] tabular-nums">
                  Stake ₹{EXAMPLE_STAKE} → ₹{potentialWin.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Add to Slip Button */}
              <div className="px-4 pb-3">
                <button
                  onClick={() => handleAddToSlip(combo)}
                  className="w-full flex items-center justify-center gap-2 bg-[#1C6FBF] hover:bg-[#165AA7] active:scale-[0.97] text-white text-xs font-semibold rounded-lg py-2.5 transition-all duration-150 min-h-[44px] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add to Slip
                </button>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
