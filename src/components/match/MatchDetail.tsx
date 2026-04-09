'use client';

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Check,
  Minus,
  ShoppingCart,
  Trash2,
  Loader2,
  Zap,
  X,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useMatchStore } from '@/store/useMatchStore';
import { useBettingStore } from '@/store/useBettingStore';
import { useUserStore } from '@/store/useUserStore';
import { Z_INDEX } from '@/lib/constants';
import {
  allDetailMarkets,
  detailMatch,
  marketTabs,
  type MarketTab,
  type DetailOutcome,
  type DetailMarket,
  getMarketColumns,
  isPairedMarket,
  isPlayerMarket,
} from '@/lib/matchDetailData';
import type { Match, BetSelection } from '@/types';

// ─── Animation ────────────────────────────────────────────────────────────────

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const panelVariants = {
  hidden: { x: '100%' },
  visible: {
    x: 0,
    transition: { type: 'spring', stiffness: 300, damping: 30 },
  },
  exit: {
    x: '100%',
    transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] },
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(v: number): string {
  return `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// DETAIL ODDS BUTTON
// ═══════════════════════════════════════════════════════════════════════════════

function DetailOddsButton({
  outcome,
  marketLabel,
  matchId,
  matchName,
  columns,
  isLastInRow,
}: {
  outcome: DetailOutcome;
  marketLabel: string;
  matchId: string;
  matchName: string;
  columns: number;
  isLastInRow?: boolean;
}) {
  const selections = useBettingStore((s) => s.selections);
  const addSelection = useBettingStore((s) => s.addSelection);
  const removeSelection = useBettingStore((s) => s.removeSelection);

  const selectionId = `${matchId}-${marketLabel}-${outcome.id}`;
  const isSelected = selections.some((s: BetSelection) => s.id === selectionId);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  // Simulate odds change flash
  useEffect(() => {
    const timer = setTimeout(() => {
      setFlash(Math.random() > 0.5 ? 'up' : 'down');
      const reset = setTimeout(() => setFlash(null), 600);
      return () => clearTimeout(reset);
    }, 3000 + Math.random() * 5000);
    return () => {};
  }, [outcome.odds]);

  const handleClick = useCallback(() => {
    if (isSelected) {
      removeSelection(selectionId);
    } else {
      const sel: BetSelection = {
        id: selectionId,
        matchId,
        matchName,
        marketName: marketLabel,
        outcomeName: outcome.description,
        oddsAtSelection: outcome.odds,
        currentOdds: outcome.odds,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: false,
      };
      addSelection(sel);
    }
  }, [isSelected, selectionId, matchId, matchName, marketLabel, outcome, addSelection, removeSelection]);

  const flashBg = flash === 'up'
    ? 'rgba(63,185,80,0.2)'
    : flash === 'down'
      ? 'rgba(248,81,73,0.2)'
      : 'transparent';

  const borderClass = isSelected
    ? 'border-[#1E90FF] bg-[#1E90FF]'
    : flash
      ? 'border-transparent'
      : 'border-[#2A2D42] bg-[#252839]';

  const isCorrectScore = marketLabel === 'Correct Score' || marketLabel === 'Winning Margin';

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={handleClick}
      className={`
        relative flex flex-col items-center justify-center h-[48px] rounded-md
        border transition-all duration-150 cursor-pointer select-none
        ${borderClass}
        ${isLastInRow && columns === 2 ? '' : ''}
      `}
      style={{ background: isSelected ? '#1E90FF' : flashBg }}
    >
      {isCorrectScore ? (
        <>
          <span className={`text-[10px] font-medium leading-tight ${isSelected ? 'text-white/80' : 'text-[#8A8FA8]'}`}>
            {outcome.label}
          </span>
          <span className={`text-xs font-bold tabular-nums mt-0.5 ${isSelected ? 'text-white' : 'text-white'}`}>
            {outcome.odds.toFixed(2)}
          </span>
        </>
      ) : (
        <>
          <span className={`text-[10px] font-medium leading-tight ${isSelected ? 'text-white/80' : 'text-[#8A8FA8]'}`}>
            {outcome.label}
          </span>
          <span className={`text-sm font-bold tabular-nums mt-0.5 ${isSelected ? 'text-white' : 'text-white'}`}>
            {outcome.odds.toFixed(2)}
          </span>
        </>
      )}
      {isSelected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-1 right-1"
        >
          <Check className="w-3 h-3 text-white" strokeWidth={3} />
        </motion.div>
      )}
    </motion.button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAIRED MARKET ROW (Over/Under, Handicap)
// ═══════════════════════════════════════════════════════════════════════════════

function PairedOutcomeRow({
  outcomes,
  marketLabel,
  matchId,
  matchName,
}: {
  outcomes: DetailOutcome[];
  marketLabel: string;
  matchId: string;
  matchName: string;
}) {
  const rows: DetailOutcome[][] = [];
  for (let i = 0; i < outcomes.length; i += 2) {
    rows.push(outcomes.slice(i, i + 2));
  }

  return (
    <div className="flex flex-col gap-1">
      {rows.map((row, rowIdx) => (
        <div key={rowIdx} className="flex gap-1">
          <DetailOddsButton
            outcome={row[0]}
            marketLabel={marketLabel}
            matchId={matchId}
            matchName={matchName}
            columns={2}
          />
          {row[1] && (
            <DetailOddsButton
              outcome={row[1]}
              marketLabel={marketLabel}
              matchId={matchId}
              matchName={matchName}
              columns={2}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLAYER MARKET ROW
// ═══════════════════════════════════════════════════════════════════════════════

function PlayerMarketRow({
  outcomes,
  marketLabel,
  matchId,
  matchName,
}: {
  outcomes: DetailOutcome[];
  marketLabel: string;
  matchId: string;
  matchName: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const VISIBLE_COUNT = 6;
  const visible = expanded ? outcomes : outcomes.slice(0, VISIBLE_COUNT);

  return (
    <div className="flex flex-col gap-0">
      {visible.map((outcome) => (
        <div key={outcome.id} className="flex items-center justify-between py-2.5 px-3 border-b border-[#2A2D42] last:border-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#2A2D42] flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-[#8A8FA8]">{outcome.label.slice(0, 2).toUpperCase()}</span>
            </div>
            <span className="text-sm text-white truncate">{outcome.label}</span>
          </div>
          <DetailOddsButton
            outcome={outcome}
            marketLabel={marketLabel}
            matchId={matchId}
            matchName={matchName}
            columns={1}
          />
        </div>
      ))}
      {outcomes.length > VISIBLE_COUNT && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center justify-center gap-1 py-2 text-xs font-medium text-[#1E90FF] hover:text-[#4da6ff] transition-colors"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Show Less
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Show More ({outcomes.length - VISIBLE_COUNT})
            </>
          )}
        </button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MARKET ACCORDION
// ═══════════════════════════════════════════════════════════════════════════════

function MarketAccordion({
  market,
  matchId,
  matchName,
  defaultOpen,
}: {
  market: DetailMarket;
  matchId: string;
  matchName: string;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen ?? market.defaultOpen);
  const columns = getMarketColumns(market.id);
  const isPlayer = isPlayerMarket(market.id);
  const isPaired = isPairedMarket(market.id);

  return (
    <div className="bg-[#161827] rounded-lg overflow-hidden border border-[#2A2D42]">
      {/* Accordion Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#1C2333] transition-colors cursor-pointer"
      >
        <span className="text-sm font-semibold text-white">{market.label}</span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-[#8A8FA8] bg-[#252839] px-2 py-0.5 rounded-full tabular-nums">
            {market.outcomes.length}
          </span>
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="w-4 h-4 text-[#8A8FA8]" />
          </motion.div>
        </div>
      </button>

      {/* Accordion Body */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3">
              {isPlayer ? (
                <PlayerMarketRow
                  outcomes={market.outcomes}
                  marketLabel={market.label}
                  matchId={matchId}
                  matchName={matchName}
                />
              ) : isPaired ? (
                <PairedOutcomeRow
                  outcomes={market.outcomes}
                  marketLabel={market.label}
                  matchId={matchId}
                  matchName={matchName}
                />
              ) : (
                <div className={`grid gap-1`} style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
                  {market.outcomes.map((outcome) => (
                    <DetailOddsButton
                      key={outcome.id}
                      outcome={outcome}
                      marketLabel={market.label}
                      matchId={matchId}
                      matchName={matchName}
                      columns={columns}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MATCH HEADER
// ═══════════════════════════════════════════════════════════════════════════════

function MatchHeader({ match }: { match: Match }) {
  const isLive = match.status === 'live';
  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;

  return (
    <div className="bg-[#1A1D2E] px-4 pt-4 pb-3">
      {/* Back + League */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-full bg-[#252839] flex items-center justify-center">
          <span className="text-sm">⚽</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-[#8A8FA8] truncate">{match.leagueName}</p>
        </div>
        {isLive && (
          <span className="flex items-center gap-1.5 bg-[#FF4444] px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span className="text-[10px] font-bold text-white">LIVE</span>
          </span>
        )}
        {!isLive && match.status === 'upcoming' && (
          <span className="bg-[#22C55E]/20 text-[#22C55E] text-[10px] font-bold px-2 py-0.5 rounded-full">
            PRE-MATCH
          </span>
        )}
      </div>

      {/* Teams & Score */}
      <div className="flex items-center justify-between py-2">
        <div className="flex-1 text-right pr-4">
          <p className="text-base font-bold text-white">{match.homeTeam.shortName}</p>
          <p className="text-[10px] text-[#8A8FA8]">Home</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isLive ? (
            <div className="text-center">
              <div className="flex items-center gap-2">
                <span className="text-3xl font-extrabold text-white tabular-nums">{match.score.home}</span>
                <span className="text-lg font-bold text-[#8A8FA8]">:</span>
                <span className="text-3xl font-extrabold text-white tabular-nums">{match.score.away}</span>
              </div>
              {match.liveData && (
                <p className="text-[10px] font-medium text-[#FF4444] tabular-nums mt-0.5">
                  {match.liveData.minute}&apos; {match.liveData.period}
                </p>
              )}
            </div>
          ) : (
            <div className="text-center">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-[#8A8FA8]">-</span>
                <span className="text-lg font-bold text-[#8A8FA8]">:</span>
                <span className="text-2xl font-extrabold text-[#8A8FA8]">-</span>
              </div>
              <p className="text-[10px] text-[#8A8FA8] mt-0.5">
                {new Date(match.startTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}
              </p>
            </div>
          )}
        </div>

        <div className="flex-1 text-left pl-4">
          <p className="text-base font-bold text-white">{match.awayTeam.shortName}</p>
          <p className="text-[10px] text-[#8A8FA8]">Away</p>
        </div>
      </div>

      {/* Date & Venue */}
      <div className="flex items-center justify-center gap-3 mt-1">
        <p className="text-[10px] text-[#6E7681]">{formatDate(match.startTime)}</p>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURED MARKET (Pinned 1X2)
// ═══════════════════════════════════════════════════════════════════════════════

function FeaturedMarket({ match }: { match: Match }) {
  const primaryMarket = match.markets[0];
  if (!primaryMarket) return null;

  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;

  return (
    <div className="bg-[#161827] border-b border-[#2A2D42]">
      <div className="flex items-center justify-between px-4 py-2">
        <span className="text-xs font-semibold text-[#8A8FA8]">{primaryMarket.displayName}</span>
        <span className="text-[10px] text-[#6E7681]">{primaryMarket.outcomes.length} outcomes</span>
      </div>
      <div className="flex gap-1 px-3 pb-3">
        {primaryMarket.outcomes.map((outcome) => (
          <DetailOddsButton
            key={outcome.id}
            outcome={{
              id: outcome.id,
              label: outcome.shortLabel,
              description: outcome.label,
              odds: outcome.odds,
            }}
            marketLabel={primaryMarket.displayName}
            matchId={match.id}
            matchName={matchName}
            columns={3}
          />
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DETAIL BETSLIP (Right panel desktop / bottom drawer mobile)
// ═══════════════════════════════════════════════════════════════════════════════

function DetailBetslip({ matchId }: { matchId: string }) {
  const selections = useBettingStore((s) => s.selections.filter((sel) => sel.matchId === matchId));
  const removeSelection = useBettingStore((s) => s.removeSelection);
  const globalStake = useBettingStore((s) => s.globalStake);
  const setGlobalStake = useBettingStore((s) => s.setGlobalStake);
  const placeBet = useBettingStore((s) => s.placeBet);
  const isPlacingBet = useBettingStore((s) => s.isPlacingBet);
  const lastBetResult = useBettingStore((s) => s.lastBetResult);
  const openBetslip = useUIStore((s) => s.openBetslip);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const balance = useUserStore((s) => s.balance);

  const totalOdds = selections.length > 0
    ? selections.reduce((acc, sel) => acc * sel.currentOdds, 1)
    : 0;

  const potentialWin = totalOdds * globalStake;

  if (selections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <ShoppingCart className="w-8 h-8 text-[#6E7681] mb-3" />
        <p className="text-xs text-[#8A8FA8]">Select outcomes to bet</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Selections */}
      {selections.map((sel) => (
        <motion.div
          key={sel.id}
          layout
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10 }}
          className="bg-[#252839] rounded-lg p-3 border border-[#2A2D42]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-[#8A8FA8]">{sel.marketName}</p>
              <p className="text-xs font-medium text-white truncate">{sel.outcomeName}</p>
            </div>
            <button
              onClick={() => removeSelection(sel.id)}
              className="p-1 text-[#6E7681] hover:text-[#F85149] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xs text-[#8A8FA8]">{sel.matchName}</span>
            <span className="text-sm font-bold text-[#1E90FF] tabular-nums">{sel.currentOdds.toFixed(2)}</span>
          </div>
        </motion.div>
      ))}

      {/* Stake Input */}
      <div>
        <label className="block text-[10px] text-[#8A8FA8] mb-1.5 font-medium">Stake</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#6E7681] font-medium">₹</span>
          <input
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={globalStake || ''}
            onChange={(e) => setGlobalStake(parseFloat(e.target.value.replace(/[^0-9.]/g, '')) || 0)}
            className="w-full h-10 pl-7 pr-3 bg-[#0F1120] border border-[#2A2D42] rounded-md text-sm font-semibold text-white tabular-nums focus:outline-none focus:border-[#1E90FF] focus:ring-1 focus:ring-[#1E90FF]/30 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance:none [&::-webkit-inner-spin-button]:appearance:none"
          />
        </div>
      </div>

      {/* Quick Stake */}
      <div className="flex gap-1">
        {[100, 500, 1000, 2500].map((amt) => (
          <button
            key={amt}
            onClick={() => setGlobalStake(amt)}
            className="flex-1 h-8 rounded text-[10px] font-semibold bg-[#252839] border border-[#2A2D42] text-[#8A8FA8] hover:border-[#1E90FF] hover:text-[#1E90FF] transition-colors active:scale-[0.96]"
          >
            {amt >= 1000 ? `${amt / 1000}K` : amt}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="space-y-1.5 py-2 border-t border-[#2A2D42]">
        <div className="flex justify-between">
          <span className="text-[10px] text-[#8A8FA8]">Combined Odds</span>
          <span className="text-sm font-bold text-[#1E90FF] tabular-nums">{totalOdds.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[10px] text-[#8A8FA8]">Potential Win</span>
          <span className="text-sm font-bold text-[#22C55E] tabular-nums">{globalStake > 0 ? formatCurrency(potentialWin) : '₹0'}</span>
        </div>
      </div>

      {/* Bet Result */}
      <AnimatePresence>
        {lastBetResult && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className={`px-3 py-2 rounded-lg text-[11px] font-medium ${
              lastBetResult.success
                ? 'bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20'
                : 'bg-[#F85149]/10 text-[#F85149] border border-[#F85149]/20'
            }`}
          >
            {lastBetResult.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Place Bet */}
      <button
        onClick={async () => {
          if (!isAuthenticated) {
            openBetslip();
            return;
          }
          await placeBet();
        }}
        disabled={isPlacingBet || globalStake <= 0}
        className="w-full h-11 rounded-lg bg-[#1E90FF] text-white text-sm font-bold uppercase tracking-wide hover:bg-[#1E90FF]/90 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 transition-all"
      >
        {isPlacingBet ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Placing...
          </>
        ) : !isAuthenticated ? (
          'Login to Bet'
        ) : (
          `Place Bet — ${formatCurrency(globalStake)}`
        )}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN MATCH DETAIL PAGE
// ═══════════════════════════════════════════════════════════════════════════════

export default function MatchDetail() {
  const selectedMatchId = useUIStore((s) => s.selectedMatchId);
  const closeMatchDetail = useUIStore((s) => s.closeMatchDetail);
  const getMatch = useMatchStore((s) => s.getMatch);
  const match = selectedMatchId ? getMatch(selectedMatchId) : null;
  const selectionCount = useBettingStore((s) => s.selections.filter((sel) => sel.matchId === selectedMatchId).length);

  const [activeTab, setActiveTab] = useState<MarketTab>('all');
  const [allExpanded, setAllExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Body scroll lock
  useEffect(() => {
    if (selectedMatchId) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [selectedMatchId]);

  // Filtered markets
  const filteredMarkets = useMemo(() => {
    if (activeTab === 'all') return allDetailMarkets;
    return allDetailMarkets.filter((m) => m.category === activeTab);
  }, [activeTab]);

  // Reset tab when opening
  const prevMatchIdRef = useRef<string | null>(null);
  const [localTab, setLocalTab] = useState<MarketTab>('all');
  const [localExpanded, setLocalExpanded] = useState(false);

  useEffect(() => {
    if (selectedMatchId && prevMatchIdRef.current !== selectedMatchId) {
      prevMatchIdRef.current = selectedMatchId;
    }
  }, [selectedMatchId]);

  // Sync to local state
  const activeTab = prevMatchIdRef.current !== selectedMatchId ? 'all' as MarketTab : localTab;
  const allExpanded = prevMatchIdRef.current !== selectedMatchId ? false : localExpanded;

  const handleTabChange = (tab: MarketTab) => {
    setLocalTab(tab);
  };
  const handleExpandAll = () => {
    setLocalExpanded(!localExpanded);
  };

  if (!match) return null;

  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;

  return (
    <AnimatePresence>
      {selectedMatchId && (
        <div className="fixed inset-0" style={{ zIndex: Z_INDEX.modal }}>
          {/* Backdrop */}
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/70"
          />

          {/* Main Panel */}
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute inset-0 flex flex-col bg-[#0F1120]"
          >
            {/* ─── Top Header Bar ─── */}
            <div className="flex items-center gap-3 px-3 h-[48px] bg-[#1A1D2E] border-b border-[#2A2D42] shrink-0">
              <button
                onClick={closeMatchDetail}
                className="flex items-center justify-center w-9 h-9 rounded-full bg-[#252839] hover:bg-[#2A2D42] transition-colors cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white truncate">{match.homeTeam.shortName} vs {match.awayTeam.shortName}</p>
              </div>
              {/* Mobile betslip count */}
              <button
                onClick={() => useUIStore.getState().openBetslip()}
                className="relative flex items-center justify-center w-9 h-9 rounded-full bg-[#1E90FF] hover:bg-[#1E90FF]/90 transition-colors cursor-pointer lg:hidden"
              >
                <ShoppingCart className="w-4 h-4 text-white" />
                {selectionCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#F59E0B] text-black text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center tabular-nums">
                    {selectionCount}
                  </span>
                )}
              </button>
            </div>

            {/* ─── Scrollable Content ─── */}
            <div className="flex-1 overflow-y-auto" ref={scrollRef}>
              {/* Match Header */}
              <MatchHeader match={match} />

              {/* Featured 1X2 Market */}
              <FeaturedMarket match={match} />

              {/* Tab Bar */}
              <div className="sticky top-0 z-10 bg-[#0F1120] border-b border-[#2A2D42]">
                <div className="flex overflow-x-auto no-scrollbar px-3 gap-1 py-2">
                  {marketTabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => handleTabChange(tab.id)}
                      className={`
                        relative shrink-0 px-3 py-1.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer
                        ${activeTab === tab.id
                          ? 'text-white bg-[#1E90FF]'
                          : 'text-[#8A8FA8] hover:text-white hover:bg-[#252839]'
                        }
                      `}
                    >
                      {tab.label}
                      {activeTab === tab.id && (
                        <motion.div
                          layoutId="tab-indicator"
                          className="absolute -bottom-[9px] left-2 right-2 h-[2px] bg-[#1E90FF] rounded-full"
                        />
                      )}
                    </button>
                  ))}
                </div>

                {/* Expand/Collapse All */}
                <div className="flex items-center justify-between px-4 py-1.5 border-t border-[#2A2D42]/50">
                  <span className="text-[10px] text-[#6E7681]">{filteredMarkets.length} markets</span>
                  <button
                    onClick={() => handleExpandAll()}
                    className="text-[10px] font-semibold text-[#1E90FF] hover:text-[#4da6ff] transition-colors cursor-pointer"
                  >
                    {allExpanded ? 'Collapse All' : 'Expand All'}
                  </button>
                </div>
              </div>

              {/* Market Accordion List */}
              <div className="flex flex-col gap-2 p-3 pb-32">
                {filteredMarkets.map((market) => (
                  <MarketAccordion
                    key={market.id}
                    market={market}
                    matchId={match.id}
                    matchName={matchName}
                    defaultOpen={allExpanded ? true : undefined}
                  />
                ))}

                {filteredMarkets.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Minus className="w-8 h-8 text-[#6E7681] mb-3" />
                    <p className="text-sm text-[#8A8FA8]">No markets in this category</p>
                  </div>
                )}
              </div>
            </div>

            {/* ─── Desktop Right Panel (Betslip) ─── */}
            <div className="hidden lg:block absolute right-0 top-[48px] bottom-0 w-[320px] border-l border-[#2A2D42] bg-[#161827] overflow-y-auto">
              <div className="p-4">
                <h3 className="text-sm font-bold text-white mb-4">Bet Slip ({selectionCount})</h3>
                <DetailBetslip matchId={match.id} />
              </div>
            </div>

            {/* ─── Mobile Bottom Bet Bar ─── */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#161827] border-t border-[#2A2D42] px-4 py-3 flex items-center justify-between safe-bottom z-20">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#8A8FA8]" />
                <span className="text-sm font-semibold text-white">Bet Slip</span>
                {selectionCount > 0 && (
                  <span className="bg-[#1E90FF] text-white text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums">
                    {selectionCount}
                  </span>
                )}
              </div>
              <button
                onClick={() => useUIStore.getState().openBetslip()}
                className="h-9 px-5 rounded-lg bg-[#1E90FF] text-white text-xs font-bold hover:bg-[#1E90FF]/90 active:scale-[0.97] transition-all cursor-pointer flex items-center gap-1.5"
              >
                {selectionCount > 0 ? `Open Slip` : 'View'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
