'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Star,
  Tv,
  ChevronRight,
  TrendingUp,
  Clock,
  BarChart3,
} from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUIStore } from '@/store/useUIStore';
import { useMatchStore } from '@/store/useMatchStore';
import { useFavoritesStore } from '@/store/useFavoritesStore';
import { SPRING_CONFIGS } from '@/lib/constants';
import type { Match, Market } from '@/types';

// ─── Types ─────────────────────────────────────────────────────────────────────

type MarketTabId = 'main' | 'goals' | 'corners' | 'cards' | 'player';

interface MarketTabDef {
  id: MarketTabId;
  label: string;
}

const MARKET_TABS: MarketTabDef[] = [
  { id: 'main', label: 'Main' },
  { id: 'goals', label: 'Goals' },
  { id: 'corners', label: 'Corners' },
  { id: 'cards', label: 'Cards' },
  { id: 'player', label: 'Player Props' },
];

// ─── Overlay Animation Variants ────────────────────────────────────────────────

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

const panelVariants = {
  hidden: { y: '100%' },
  visible: {
    y: 0,
    transition: { type: 'spring' as const, stiffness: 300, damping: 30 },
  },
  exit: {
    y: '100%',
    transition: { duration: 0.25, ease: [0.32, 0.72, 0, 1] as [number, number, number, number] },
  },
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function generateDetailMarkets(match: Match): Record<MarketTabId, Market[]> {
  const allMarkets: Market[] = [];
  const base = match.markets;

  // Start with actual markets from the match
  for (const m of base) {
    allMarkets.push(m);
  }

  // Generate additional markets if fewer than 8
  const seed = match.id.charCodeAt(match.id.length - 1);

  const additionalMarkets: Market[] = [
    {
      id: `dm-over15-${match.id}`,
      name: 'over_under',
      displayName: 'Over/Under 1.5 Goals',
      type: 'over_under',
      suspended: false,
      outcomes: [
        { id: 'o1', label: 'Over 1.5', shortLabel: 'O1.5', odds: +(1.40 + (seed % 3) * 0.05).toFixed(2), suspended: false },
        { id: 'u1', label: 'Under 1.5', shortLabel: 'U1.5', odds: +(2.80 + (seed % 5) * 0.05).toFixed(2), suspended: false },
      ],
      displayOrder: 10,
    },
    {
      id: `dm-over25-${match.id}`,
      name: 'over_under',
      displayName: 'Over/Under 2.5 Goals',
      type: 'over_under',
      suspended: false,
      outcomes: [
        { id: 'o2', label: 'Over 2.5', shortLabel: 'O2.5', odds: +(1.70 + (seed % 4) * 0.05).toFixed(2), suspended: false },
        { id: 'u2', label: 'Under 2.5', shortLabel: 'U2.5', odds: +(2.15 + (seed % 6) * 0.05).toFixed(2), suspended: false },
      ],
      displayOrder: 11,
    },
    {
      id: `dm-btts-${match.id}`,
      name: 'both_score',
      displayName: 'Both Teams to Score',
      type: 'both_score',
      suspended: false,
      outcomes: [
        { id: 'bty', label: 'Yes', shortLabel: 'Yes', odds: +(1.55 + (seed % 5) * 0.03).toFixed(2), suspended: false },
        { id: 'btn', label: 'No', shortLabel: 'No', odds: +(2.40 + (seed % 4) * 0.03).toFixed(2), suspended: false },
      ],
      displayOrder: 12,
    },
    {
      id: `dm-dc-${match.id}`,
      name: 'double_chance',
      displayName: 'Double Chance',
      type: 'double_chance',
      suspended: false,
      outcomes: [
        { id: 'dc1', label: '1X', shortLabel: '1X', odds: +(1.15 + (seed % 3) * 0.02).toFixed(2), suspended: false },
        { id: 'dc12', label: '12', shortLabel: '12', odds: +(1.25 + (seed % 4) * 0.02).toFixed(2), suspended: false },
        { id: 'dcx2', label: 'X2', shortLabel: 'X2', odds: +(1.80 + (seed % 5) * 0.02).toFixed(2), suspended: false },
      ],
      displayOrder: 13,
    },
    {
      id: `dm-corners-${match.id}`,
      name: 'corners',
      displayName: 'Total Corners Over/Under 8.5',
      type: 'over_under',
      suspended: false,
      outcomes: [
        { id: 'co', label: 'Over 8.5', shortLabel: 'O8.5', odds: +(1.85 + (seed % 3) * 0.05).toFixed(2), suspended: false },
        { id: 'cu', label: 'Under 8.5', shortLabel: 'U8.5', odds: +(1.95 + (seed % 4) * 0.05).toFixed(2), suspended: false },
      ],
      displayOrder: 20,
    },
    {
      id: `dm-corners2-${match.id}`,
      name: 'corners',
      displayName: 'Total Corners Over/Under 10.5',
      type: 'over_under',
      suspended: false,
      outcomes: [
        { id: 'co2', label: 'Over 10.5', shortLabel: 'O10.5', odds: +(2.10 + (seed % 5) * 0.05).toFixed(2), suspended: false },
        { id: 'cu2', label: 'Under 10.5', shortLabel: 'U10.5', odds: +(1.70 + (seed % 3) * 0.05).toFixed(2), suspended: false },
      ],
      displayOrder: 21,
    },
    {
      id: `dm-cards-${match.id}`,
      name: 'cards',
      displayName: 'Total Cards Over/Under 3.5',
      type: 'over_under',
      suspended: false,
      outcomes: [
        { id: 'cro', label: 'Over 3.5', shortLabel: 'O3.5', odds: +(1.90 + (seed % 4) * 0.05).toFixed(2), suspended: false },
        { id: 'cru', label: 'Under 3.5', shortLabel: 'U3.5', odds: +(1.85 + (seed % 3) * 0.05).toFixed(2), suspended: false },
      ],
      displayOrder: 30,
    },
    {
      id: `dm-hcp-${match.id}`,
      name: 'handicap',
      displayName: 'Handicap -1 Home',
      type: 'handicap',
      suspended: false,
      outcomes: [
        { id: 'h1', label: `${match.homeTeam.shortName} -1`, shortLabel: 'H1', odds: +(2.20 + (seed % 5) * 0.05).toFixed(2), suspended: false },
        { id: 'ha', label: `${match.awayTeam.shortName} +1`, shortLabel: 'A1', odds: +(1.65 + (seed % 4) * 0.05).toFixed(2), suspended: false },
      ],
      displayOrder: 14,
    },
  ];

  // Only add markets that don't already exist by displayName
  const existingNames = new Set(base.map((m) => m.displayName));
  for (const am of additionalMarkets) {
    if (!existingNames.has(am.displayName)) {
      allMarkets.push(am);
    }
    if (allMarkets.length >= 10) break;
  }

  // Categorize markets
  const result: Record<MarketTabId, Market[]> = {
    main: [],
    goals: [],
    corners: [],
    cards: [],
    player: [],
  };

  for (const market of allMarkets) {
    const dn = market.displayName.toLowerCase();
    if (dn.includes('corner')) {
      result.corners.push(market);
    } else if (dn.includes('card') || dn.includes('booking')) {
      result.cards.push(market);
    } else if (dn.includes('player') || dn.includes('assist') || dn.includes('shots')) {
      result.player.push(market);
    } else if (dn.includes('goal') || dn.includes('over') || dn.includes('under') || dn.includes('both')) {
      result.goals.push(market);
    } else {
      result.main.push(market);
    }
  }

  // Ensure main has at least the primary market
  if (result.main.length === 0 && base.length > 0) {
    result.main.push(base[0]);
  }

  return result;
}

// ─── Odds Button for Markets ───────────────────────────────────────────────────

function MarketOddsButton({
  outcome,
  marketName,
  matchId,
  matchName,
}: {
  outcome: { id: string; label: string; shortLabel: string; odds: number; suspended: boolean };
  marketName: string;
  matchId: string;
  matchName: string;
}) {
  const selections = useBettingStore((s) => s.selections);
  const addSelection = useBettingStore((s) => s.addSelection);
  const removeSelection = useBettingStore((s) => s.removeSelection);

  const selectionId = `${matchId}-${marketName}-${outcome.id}`;
  const isSelected = selections.some((s) => s.id === selectionId);

  const handleClick = () => {
    if (isSelected) {
      removeSelection(selectionId);
    } else {
      // Remove existing selection from same market
      const existing = selections.find((s) => s.id.startsWith(`${matchId}-${marketName}-`));
      if (existing) removeSelection(existing.id);
      addSelection({
        id: selectionId,
        matchId,
        matchName,
        marketName,
        outcomeName: outcome.label,
        oddsAtSelection: outcome.odds,
        currentOdds: outcome.odds,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: false,
      });
    }
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={handleClick}
      className={`flex-1 flex flex-col items-center justify-center rounded-lg py-2.5 transition-all duration-150 cursor-pointer border ${
        isSelected
          ? 'bg-[#1C6FBF] border-[#1C6FBF]'
          : outcome.suspended
            ? 'bg-[#0D1117] border-white/5 opacity-50 pointer-events-none'
            : 'bg-[#1E293B] border-white/5 hover:border-white/15'
      }`}
      aria-pressed={isSelected}
    >
      <span className={`text-[10px] font-medium truncate w-full text-center px-1 ${
        isSelected ? 'text-white/80' : 'text-[#94A3B8]'
      }`}>
        {outcome.shortLabel || outcome.label}
      </span>
      <span className={`text-sm font-bold tabular-nums mt-0.5 ${
        isSelected ? 'text-white' : 'text-white'
      }`}>
        {outcome.suspended ? '—' : outcome.odds.toFixed(2)}
      </span>
    </motion.button>
  );
}

// ─── Market Group ──────────────────────────────────────────────────────────────

function MarketGroup({
  markets,
  matchId,
  matchName,
}: {
  markets: Market[];
  matchId: string;
  matchName: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {markets.map((market) => (
        <div key={market.id} className="bg-[#0F172A] rounded-xl p-3 border border-white/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-white">{market.displayName}</span>
            <span className="text-[9px] text-[#64748B] tabular-nums">{market.outcomes.length}</span>
          </div>
          <div className="flex gap-2">
            {market.outcomes.map((outcome) => (
              <MarketOddsButton
                key={outcome.id}
                outcome={outcome}
                marketName={market.displayName}
                matchId={matchId}
                matchName={matchName}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function MatchDetailOverlay() {
  const selectedMatchId = useUIStore((s) => s.selectedMatchId);
  const closeMatchDetail = useUIStore((s) => s.closeMatchDetail);
  const matches = useMatchStore((s) => s.matches);
  const selectionCount = useBettingStore((s) => s.selections.length);
  const openBetslip = useUIStore((s) => s.openBetslip);
  const toggleFavoriteMatch = useFavoritesStore((s) => s.toggleFavoriteMatch);
  const isFavMatch = useFavoritesStore((s) => s.isFavoriteMatch);

  const isOpen = selectedMatchId !== null;
  const match = selectedMatchId ? matches[selectedMatchId] : null;

  const [activeMarketTab, setActiveMarketTab] = useState<MarketTabId>('main');

  const isLive = match?.status === 'live';
  const isFinished = match?.status === 'finished';
  const isFavorited = match ? isFavMatch(match.id) : false;

  const categorizedMarkets = useMemo(() => {
    if (!match) return null;
    return generateDetailMarkets(match);
  }, [match]);

  const currentMarkets = useMemo(() => {
    if (!categorizedMarkets) return [];
    return categorizedMarkets[activeMarketTab] || [];
  }, [categorizedMarkets, activeMarketTab]);

  const matchSelectionCount = useMemo(() => {
    if (!selectedMatchId) return 0;
    return useBettingStore
      .getState()
      .selections.filter((s) => s.matchId === selectedMatchId).length;
  }, [selectedMatchId, selectionCount]);

  const handleFavorite = useCallback(() => {
    if (match) toggleFavoriteMatch(match.id);
  }, [match, toggleFavoriteMatch]);

  const matchName = match
    ? `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`
    : '';

  return (
    <AnimatePresence>
      {isOpen && match && (
        <>
          {/* Backdrop */}
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={closeMatchDetail}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[95]"
          />

          {/* Panel */}
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-x-0 bottom-0 top-0 z-[95] flex flex-col bg-[#111827] max-w-2xl mx-auto overflow-hidden"
          >
            {/* ── Header ── */}
            <div className="flex items-center gap-3 px-4 h-[52px] bg-[#1A1D2E] border-b border-white/10 shrink-0">
              <button
                onClick={closeMatchDetail}
                className="flex items-center justify-center w-9 h-9 rounded-full bg-[#252839] hover:bg-[#334155] transition-colors cursor-pointer"
                aria-label="Go back"
              >
                <X className="w-5 h-5 text-white" />
              </button>

              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#94A3B8] truncate">{match.leagueName}</p>
                <p className="text-sm font-bold text-white truncate">{matchName}</p>
              </div>

              {isLive && (
                <motion.div
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="flex items-center gap-1.5 bg-[#EF4444] px-2.5 py-1 rounded-full"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                    {match.liveData?.minute}&apos;
                  </span>
                </motion.div>
              )}

              {match.streamAvailable && (
                <Tv className="w-4 h-4 text-[#1C6FBF]" />
              )}

              <button
                onClick={handleFavorite}
                className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star
                  className={`w-5 h-5 transition-colors ${
                    isFavorited ? 'fill-[#FFB800] text-[#FFB800]' : 'text-[#64748B]'
                  }`}
                />
              </button>
            </div>

            {/* ── Scrollable Content ── */}
            <div className="flex-1 overflow-y-auto no-scrollbar">
              {/* Score Display */}
              {(isLive || isFinished) && (
                <div className="bg-[#1A1D2E] px-6 py-6 text-center border-b border-white/5">
                  <div className="flex items-center justify-center gap-6">
                    <div className="flex flex-col items-center min-w-[80px]">
                      <span className="text-sm font-bold text-white">{match.homeTeam.shortName}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-4xl font-black text-white tabular-nums">
                        {match.score.home}
                      </span>
                      <span className="text-2xl font-bold text-[#64748B]">:</span>
                      <span className="text-4xl font-black text-white tabular-nums">
                        {match.score.away}
                      </span>
                    </div>

                    <div className="flex flex-col items-center min-w-[80px]">
                      <span className="text-sm font-bold text-white">{match.awayTeam.shortName}</span>
                    </div>
                  </div>

                  {match.liveData && (
                    <div className="flex items-center justify-center gap-1.5 mt-2">
                      <Clock className="w-3 h-3 text-[#EF4444]" />
                      <span className="text-xs font-semibold text-[#EF4444] tabular-nums">
                        {match.liveData.minute}&apos; {match.liveData.period}
                      </span>
                      {match.liveData.isStoppage && (
                        <span className="text-[10px] text-[#64748B]">+stoppage</span>
                      )}
                    </div>
                  )}

                  {isFinished && (
                    <span className="inline-block mt-2 text-[10px] font-bold text-[#64748B] bg-[#0F172A] px-2 py-0.5 rounded">
                      FINISHED
                    </span>
                  )}
                </div>
              )}

              {/* Upcoming Score Placeholder */}
              {!isLive && !isFinished && (
                <div className="bg-[#1A1D2E] px-6 py-6 text-center border-b border-white/5">
                  <div className="flex items-center justify-center gap-6">
                    <span className="text-sm font-bold text-white">{match.homeTeam.shortName}</span>
                    <span className="text-3xl font-bold text-[#64748B]">vs</span>
                    <span className="text-sm font-bold text-white">{match.awayTeam.shortName}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 mt-2">
                    <Clock className="w-3 h-3 text-[#64748B]" />
                    <span className="text-xs text-[#64748B]">
                      {new Date(match.startTime).toLocaleString('en-GB', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              )}

              {/* Match Info */}
              <div className="flex items-center gap-4 px-4 py-3 bg-[#0F172A]/50 border-b border-white/5">
                <div className="flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-[#64748B]" />
                  <span className="text-[10px] text-[#64748B]">{match.marketCount} markets</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#64748B]" />
                  <span className="text-[10px] text-[#64748B]">Popular</span>
                </div>
              </div>

              {/* Market Tabs */}
              <div className="sticky top-0 z-10 bg-[#111827] border-b border-white/5">
                <div className="flex overflow-x-auto px-4 gap-2 py-3 no-scrollbar">
                  {MARKET_TABS.map((tab) => {
                    const count = categorizedMarkets?.[tab.id]?.length ?? 0;
                    if (count === 0 && tab.id !== 'main') return null;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveMarketTab(tab.id)}
                        className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          activeMarketTab === tab.id
                            ? 'bg-[#1C6FBF] text-white'
                            : 'bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#253040]'
                        }`}
                      >
                        {tab.label}
                        <ChevronRight className="w-3 h-3 opacity-50" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Market Content */}
              <div className="px-4 py-4">
                {currentMarkets.length > 0 ? (
                  <MarketGroup
                    markets={currentMarkets}
                    matchId={match.id}
                    matchName={matchName}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <BarChart3 className="w-8 h-8 text-[#64748B] mb-2" />
                    <p className="text-sm text-[#94A3B8]">No markets available for this category</p>
                  </div>
                )}
              </div>
            </div>

            {/* ── Bottom Bar ── */}
            <div className="shrink-0 bg-[#1A1D2E] border-t border-white/10 px-4 py-3 safe-bottom">
              <button
                onClick={openBetslip}
                className="w-full h-12 rounded-xl bg-[#1C6FBF] hover:bg-[#1E7FD0] text-white text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.98]"
              >
                Add to Bet Slip
                {matchSelectionCount > 0 && (
                  <span className="bg-[#FFB800] text-black text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {matchSelectionCount}
                  </span>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
