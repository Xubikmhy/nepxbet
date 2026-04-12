'use client';

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Check,
  ShoppingCart,
  Loader2,
  X,
  Minus,
  Receipt,
  Flame,
  Trophy,
  Zap,
  Clock,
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
import type { BetSelection } from '@/types';
import ClientTime from '@/components/ui/ClientTime';
import MatchStatsPanel from '@/components/match/MatchStatsPanel';
import MatchTimeline from '@/components/match/MatchTimeline';
import MatchStatsBars from '@/components/match/MatchStatsBars';

// ─── Animation Variants ─────────────────────────────────────────────────────────

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

const panelVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring' as const, stiffness: 300, damping: 30 },
  },
  exit: {
    opacity: 0,
    y: 20,
    transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] as const },
  },
};

// ─── Helpers ────────────────────────────────────────────────────────────────────

function formatCurrency(v: number): string {
  return `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

// Team colors for avatar backgrounds
const TEAM_COLORS = [
  '#1C6FBF', '#E53E3E', '#38A169', '#D69E2E', '#805AD5',
  '#DD6B20', '#319795', '#B83280', '#2B6CB0', '#C53030',
];

function getTeamColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TEAM_COLORS[Math.abs(hash) % TEAM_COLORS.length];
}

function getTeamInitials(name: string): string {
  const parts = name.replace(/[^a-zA-Z\s]/g, '').split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// ═══════════════════════════════════════════════════════════════════════════════
// DETAIL ODDS BUTTON
// ═══════════════════════════════════════════════════════════════════════════════

interface DetailOddsButtonProps {
  outcome: DetailOutcome;
  marketLabel: string;
  marketId: string;
  matchId: string;
  matchName: string;
  compact?: boolean;
}

function DetailOddsButton({
  outcome,
  marketLabel,
  marketId,
  matchId,
  matchName,
  compact,
}: DetailOddsButtonProps) {
  const selections = useBettingStore((s) => s.selections);
  const addSelection = useBettingStore((s) => s.addSelection);
  const removeSelection = useBettingStore((s) => s.removeSelection);

  const selectionId = `${matchId}-${marketId}-${outcome.id}`;
  const isSelected = selections.some((s: BetSelection) => s.id === selectionId);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  // Simulate odds change flash
  useEffect(() => {
    const delay = 3000 + Math.random() * 3000;
    const timer = setTimeout(() => {
      const direction = Math.random() > 0.5 ? 'up' : 'down';
      setFlash(direction);
      const resetTimer = setTimeout(() => setFlash(null), 600);
      return () => clearTimeout(resetTimer);
    }, delay);
    return () => clearTimeout(timer);
  }, [outcome.odds]);

  const handleClick = useCallback(() => {
    if (isSelected) {
      removeSelection(selectionId);
    } else {
      const existingFromMarket = selections.find(
        (s: BetSelection) => s.id.startsWith(`${matchId}-${marketId}-`)
      );
      if (existingFromMarket) {
        removeSelection(existingFromMarket.id);
      }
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
  }, [isSelected, selectionId, matchId, marketId, matchName, marketLabel, outcome, addSelection, removeSelection, selections]);

  const flashColor =
    flash === 'up'
      ? 'rgba(34,197,94,0.25)'
      : flash === 'down'
        ? 'rgba(248,81,73,0.25)'
        : undefined;

  const isSelectedBg = '#1E90FF';
  const normalBg = '#252839';

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={handleClick}
      className={`
        relative flex flex-col items-center justify-center rounded-md border
        transition-colors duration-150 cursor-pointer select-none flex-1
        ${compact ? 'h-[40px]' : 'h-[48px]'}
        ${isSelected ? 'border-transparent' : 'border-[#2A2D42]'}
        ${!isSelected && !flash ? 'hover:bg-[#2f3247]' : ''}
      `}
      style={{
        backgroundColor: isSelected ? isSelectedBg : flash ? flashColor : normalBg,
      }}
      aria-pressed={isSelected}
    >
      {isSelected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-1 right-1"
        >
          <Check className="w-3 h-3 text-white" strokeWidth={3} />
        </motion.div>
      )}
      <span
        className={`text-[10px] font-medium leading-tight truncate w-full text-center px-1 ${
          isSelected ? 'text-white/80' : 'text-[#8A8FA8]'
        }`}
      >
        {outcome.label}
      </span>
      <span
        className={`font-bold tabular-nums mt-0.5 ${
          compact ? 'text-xs' : 'text-sm'
        } ${isSelected ? 'text-white' : 'text-white'}`}
      >
        {outcome.odds.toFixed(2)}
      </span>
    </motion.button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAIRED OUTCOME ROW
// ═══════════════════════════════════════════════════════════════════════════════

function PairedOutcomeRow({
  outcomes,
  marketLabel,
  marketId,
  matchId,
  matchName,
}: {
  outcomes: DetailOutcome[];
  marketLabel: string;
  marketId: string;
  matchId: string;
  matchName: string;
}) {
  const rows: DetailOutcome[][] = [];
  for (let i = 0; i < outcomes.length; i += 2) {
    rows.push(outcomes.slice(i, i + 2));
  }

  return (
    <div className="flex flex-col gap-[3px]">
      {rows.map((row, rowIdx) => (
        <div key={rowIdx} className="flex gap-[3px]">
          {row.map((outcome) => (
            <DetailOddsButton
              key={outcome.id}
              outcome={outcome}
              marketLabel={marketLabel}
              marketId={marketId}
              matchId={matchId}
              matchName={matchName}
            />
          ))}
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
  marketId,
  matchId,
  matchName,
}: {
  outcomes: DetailOutcome[];
  marketLabel: string;
  marketId: string;
  matchId: string;
  matchName: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const VISIBLE_COUNT = 6;
  const visible = expanded ? outcomes : outcomes.slice(0, VISIBLE_COUNT);

  return (
    <div className="flex flex-col">
      {visible.map((outcome) => (
        <div
          key={outcome.id}
          className="flex items-center justify-between py-2.5 px-3 border-b border-[#2A2D42]/60 last:border-0"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-3">
            <div className="w-7 h-7 rounded-full bg-[#2A2D42] flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-[#8A8FA8]">
                {outcome.label.slice(0, 2).toUpperCase()}
              </span>
            </div>
            <span className="text-sm text-white truncate">{outcome.label}</span>
          </div>
          <DetailOddsButton
            outcome={outcome}
            marketLabel={marketLabel}
            marketId={marketId}
            matchId={matchId}
            matchName={matchName}
            compact
          />
        </div>
      ))}
      {outcomes.length > VISIBLE_COUNT && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center justify-center gap-1 py-2.5 text-xs font-semibold text-[#1E90FF] hover:text-[#4da6ff] transition-colors cursor-pointer"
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
// MARKET ACCORDION (Enhanced with Popular tag and category badges)
// ═══════════════════════════════════════════════════════════════════════════════

interface MarketAccordionProps {
  market: DetailMarket;
  matchId: string;
  matchName: string;
  forceOpen?: boolean;
}

const POPULAR_MARKETS = new Set(['match-result', 'total-goals', 'btts', 'double-chance']);

function MarketAccordion({ market, matchId, matchName, forceOpen }: MarketAccordionProps) {
  const [internalOpen, setInternalOpen] = useState(market.defaultOpen);
  const isOpen = forceOpen !== undefined ? forceOpen : internalOpen;

  const columns = getMarketColumns(market.id);
  const isPlayer = isPlayerMarket(market.id);
  const isPaired = isPairedMarket(market.id);
  const isPopular = POPULAR_MARKETS.has(market.id);

  const toggleOpen = useCallback(() => {
    if (forceOpen === undefined) {
      setInternalOpen((prev) => !prev);
    }
  }, [forceOpen]);

  // Category label
  const categoryLabels: Record<string, { label: string; color: string }> = {
    main: { label: 'Main', color: 'bg-[#1C6FBF]/15 text-[#1C6FBF]' },
    goals: { label: 'Goals', color: 'bg-[#22C55E]/15 text-[#22C55E]' },
    halves: { label: 'Halves', color: 'bg-[#FFB800]/15 text-[#FFB800]' },
    corners: { label: 'Corners', color: 'bg-[#805AD5]/15 text-[#805AD5]' },
    cards: { label: 'Cards', color: 'bg-[#F85149]/15 text-[#F85149]' },
    players: { label: 'Player Props', color: 'bg-[#319795]/15 text-[#319795]' },
  };
  const catInfo = categoryLabels[market.category];

  return (
    <div className="bg-[#161827] rounded-lg overflow-hidden border border-[#2A2D42]">
      {/* Accordion Header */}
      <button
        onClick={toggleOpen}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#334155] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-white truncate">{market.label}</span>
          {isPopular && (
            <span className="flex items-center gap-0.5 bg-[#FFB800]/15 text-[#FFB800] text-[8px] font-bold px-1.5 py-0.5 rounded-full shrink-0 uppercase tracking-wider">
              <Flame className="w-2.5 h-2.5" />
              Popular
            </span>
          )}
          {catInfo && (
            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full shrink-0 uppercase tracking-wider ${catInfo.color}`}>
              {catInfo.label}
            </span>
          )}
        </div>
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
                  marketId={market.id}
                  matchId={matchId}
                  matchName={matchName}
                />
              ) : isPaired ? (
                <PairedOutcomeRow
                  outcomes={market.outcomes}
                  marketLabel={market.label}
                  marketId={market.id}
                  matchId={matchId}
                  matchName={matchName}
                />
              ) : (
                <div
                  className="grid gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
                >
                  {market.outcomes.map((outcome) => (
                    <DetailOddsButton
                      key={outcome.id}
                      outcome={outcome}
                      marketLabel={market.label}
                      marketId={market.id}
                      matchId={matchId}
                      matchName={matchName}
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
// ENHANCED MATCH HEADER BANNER
// ═══════════════════════════════════════════════════════════════════════════════

function TeamAvatar({ name }: { name: string }) {
  const color = getTeamColor(name);
  const initials = getTeamInitials(name);

  return (
    <div
      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 border-white/10"
      style={{ backgroundColor: color }}
    >
      <span className="text-xs font-black text-white tracking-wide">{initials}</span>
    </div>
  );
}

function MatchHeader({ matchId }: { matchId: string }) {
  const matches = useMatchStore((s) => s.matches);
  const match = matches[matchId];

  const homeTeam = match?.homeTeam.shortName ?? detailMatch.homeTeam.shortName;
  const awayTeam = match?.awayTeam.shortName ?? detailMatch.awayTeam.shortName;
  const leagueName = match?.leagueName ?? detailMatch.league;
  const startTime = match?.startTime ?? detailMatch.datetime;
  const status = match?.status ?? 'upcoming';
  const homeScore = match?.score.home ?? 0;
  const awayScore = match?.score.away ?? 0;
  const liveMinute = match?.liveData?.minute;
  const livePeriod = match?.liveData?.period;

  const isLive = status === 'live';
  const isPreMatch = status === 'upcoming';
  const homeTeamColor = getTeamColor(homeTeam);
  const awayTeamColor = getTeamColor(awayTeam);

  const formatTime = useMemo(() => (iso: string) => {
    return new Date(iso).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }, []);

  const formatMatchDate = useMemo(() => (iso: string) => {
    return new Date(iso).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }, []);

  return (
    <div className="bg-[#1A1D2E] px-4 pt-5 pb-4">
      {/* League + Status */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-[11px] text-[#8A8FA8] font-medium truncate flex-1">
          {leagueName}
        </p>
        {isLive && (
          <span className="flex items-center gap-1.5 bg-[#F85149] ml-2 px-2.5 py-1 rounded-full shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span className="text-[10px] font-bold text-white uppercase tracking-wide">
              Live
            </span>
          </span>
        )}
        {isPreMatch && (
          <span className="bg-[#22C55E]/15 text-[#22C55E] text-[10px] font-bold px-2.5 py-1 rounded-full ml-2 shrink-0">
            PRE-MATCH
          </span>
        )}
      </div>

      {/* Teams & Score with Avatars */}
      <div className="flex items-center justify-between py-1">
        {/* Home Team */}
        <div className="flex-1 text-right pr-3 flex flex-col items-end gap-1.5">
          <TeamAvatar name={homeTeam} />
          <p className="text-sm font-bold text-white leading-tight">{homeTeam}</p>
          <p className="text-[10px] text-[#64748B]">Home</p>
        </div>

        {/* Score / Time */}
        <div className="flex flex-col items-center shrink-0 min-w-[80px]">
          {isLive ? (
            <>
              <div className="flex items-center gap-2">
                <motion.span
                  key={`home-${homeScore}`}
                  initial={{ scale: 1.3, color: '#4ADE80' }}
                  animate={{ scale: 1, color: '#FFFFFF' }}
                  transition={{ duration: 0.4, type: 'spring', stiffness: 300 }}
                  className="text-3xl font-extrabold text-white tabular-nums"
                >
                  {homeScore}
                </motion.span>
                <span className="text-xl font-bold text-[#64748B]">:</span>
                <motion.span
                  key={`away-${awayScore}`}
                  initial={{ scale: 1.3, color: '#4ADE80' }}
                  animate={{ scale: 1, color: '#FFFFFF' }}
                  transition={{ duration: 0.4, type: 'spring', stiffness: 300 }}
                  className="text-3xl font-extrabold text-white tabular-nums"
                >
                  {awayScore}
                </motion.span>
              </div>
              {liveMinute !== undefined && (
                <motion.p
                  key={`minute-${liveMinute}`}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-[10px] font-bold text-[#F85149] tabular-nums mt-0.5"
                >
                  {liveMinute}&apos; {livePeriod ?? ''}
                </motion.p>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-[#64748B]">-</span>
                <span className="text-xl font-bold text-[#64748B]">:</span>
                <span className="text-2xl font-extrabold text-[#64748B]">-</span>
              </div>
              <p className="text-[10px] text-[#64748B] tabular-nums mt-0.5">
                <ClientTime iso={startTime} formatter={formatTime} />
              </p>
            </>
          )}
        </div>

        {/* Away Team */}
        <div className="flex-1 text-left pl-3 flex flex-col items-start gap-1.5">
          <TeamAvatar name={awayTeam} />
          <p className="text-sm font-bold text-white leading-tight">{awayTeam}</p>
          <p className="text-[10px] text-[#64748B]">Away</p>
        </div>
      </div>

      {/* Date & Venue */}
      <div className="flex items-center justify-center gap-2 mt-2">
        <p className="text-[10px] text-[#64748B]"><ClientTime iso={startTime} formatter={formatMatchDate} /></p>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PRE-MATCH SECTION (H2H, Form Guide, Stats Preview)
// ═══════════════════════════════════════════════════════════════════════════════

function PreMatchSection({ matchId }: { matchId: string }) {
  const matches = useMatchStore((s) => s.matches);
  const match = matches[matchId];

  const seed = matchId.charCodeAt(matchId.length - 1) + (matchId.charCodeAt(0) * 3);

  // Form guide: last 5 results (deterministic)
  const homeForm = useMemo(() => {
    const results: ('W' | 'D' | 'L')[] = [];
    const formSeed = seed % 50;
    const patterns = ['WWWDW', 'WLWDW', 'DWLWW', 'WDWDW', 'LWDWL', 'WDLWL', 'WWLDW', 'WDWDL'];
    const pattern = patterns[formSeed % patterns.length];
    for (let i = 0; i < 5; i++) results.push(pattern[i] as 'W' | 'D' | 'L');
    return results;
  }, [seed]);

  const awayForm = useMemo(() => {
    const results: ('W' | 'D' | 'L')[] = [];
    const formSeed = (seed + 7) % 50;
    const patterns = ['WDWLW', 'WWDWL', 'DLWWD', 'LDWDW', 'WWDWL', 'WLWDL', 'DWWLW', 'LDLWL'];
    const pattern = patterns[formSeed % patterns.length];
    for (let i = 0; i < 5; i++) results.push(pattern[i] as 'W' | 'D' | 'L');
    return results;
  }, [seed]);

  // H2H stats
  const h2h = useMemo(() => {
    const homeWins = 1 + (seed % 4);
    const draws = seed % 3;
    const awayWins = 1 + ((seed + 2) % 3);
    return { homeWins, draws, awayWins };
  }, [seed]);

  // Stats preview
  const statsPreview = useMemo(() => {
    const variation = (seed % 10) - 5;
    return {
      avgGoals: (2.3 + (seed % 5) * 0.2).toFixed(1),
      avgCorners: (8.5 + (seed % 4) * 0.5).toFixed(1),
      avgCards: (3.2 + (seed % 3) * 0.3).toFixed(1),
    };
  }, [seed]);

  const formColors = { W: 'bg-[#22C55E]', D: 'bg-[#FFB800]', L: 'bg-[#F85149]' };
  const formLabels = { W: 'W', D: 'D', L: 'L' };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-[#161827] border-b border-[#2A2D42]"
    >
      <div className="px-4 py-3">
        <h3 className="text-[11px] font-bold text-white uppercase tracking-wider mb-3">
          Match Preview
        </h3>

        {/* Form Guide */}
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <Trophy className="w-3.5 h-3.5 text-[#FFB800]" />
            <span className="text-[10px] text-[#8A8FA8] font-semibold uppercase tracking-wider">Recent Form</span>
          </div>
          <div className="flex items-center justify-between">
            {/* Home form */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#94A3B8] w-6 text-right">Home</span>
              <div className="flex gap-1">
                {homeForm.map((result, i) => (
                  <motion.div
                    key={`hf-${i}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.06, type: 'spring', stiffness: 400, damping: 15 }}
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-[9px] font-black text-white ${formColors[result]}`}
                    title={formLabels[result]}
                  >
                    {formLabels[result]}
                  </motion.div>
                ))}
              </div>
            </div>

            <span className="text-[9px] text-[#64748B] font-bold">LAST 5</span>

            {/* Away form */}
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                {awayForm.map((result, i) => (
                  <motion.div
                    key={`af-${i}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.06 + 0.3, type: 'spring', stiffness: 400, damping: 15 }}
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-[9px] font-black text-white ${formColors[result]}`}
                    title={formLabels[result]}
                  >
                    {formLabels[result]}
                  </motion.div>
                ))}
              </div>
              <span className="text-[10px] text-[#94A3B8] w-6 text-left">Away</span>
            </div>
          </div>
        </div>

        {/* H2H Stats */}
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-3.5 h-3.5 text-[#1C6FBF]" />
            <span className="text-[10px] text-[#8A8FA8] font-semibold uppercase tracking-wider">Head to Head</span>
            <span className="text-[9px] text-[#64748B] ml-auto">Last 5 meetings</span>
          </div>
          <div className="flex items-center gap-1 h-5 bg-[#0F1120] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-[#1C6FBF] rounded-l-full flex items-center justify-center"
              initial={{ width: 0 }}
              animate={{ width: `${(h2h.homeWins / 5) * 100}%` }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <span className="text-[9px] font-bold text-white pl-2">{h2h.homeWins}W</span>
            </motion.div>
            <motion.div
              className="h-full bg-[#FFB800] flex items-center justify-center"
              initial={{ width: 0 }}
              animate={{ width: `${(h2h.draws / 5) * 100}%` }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <span className="text-[9px] font-bold text-black">{h2h.draws}D</span>
            </motion.div>
            <motion.div
              className="h-full bg-[#F85149] rounded-r-full flex items-center justify-center"
              initial={{ width: 0 }}
              animate={{ width: `${(h2h.awayWins / 5) * 100}%` }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <span className="text-[9px] font-bold text-white pr-2">{h2h.awayWins}W</span>
            </motion.div>
          </div>
        </div>

        {/* Stats Preview */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-3.5 h-3.5 text-[#319795]" />
            <span className="text-[10px] text-[#8A8FA8] font-semibold uppercase tracking-wider">Avg. Stats</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Goals', value: statsPreview.avgGoals },
              { label: 'Corners', value: statsPreview.avgCorners },
              { label: 'Cards', value: statsPreview.avgCards },
            ].map((item) => (
              <div key={item.label} className="bg-[#0F1120] rounded-lg px-2 py-1.5 text-center">
                <p className="text-sm font-bold text-white tabular-nums">{item.value}</p>
                <p className="text-[8px] text-[#64748B] uppercase tracking-wider">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURED MARKET (Pinned 1X2)
// ═══════════════════════════════════════════════════════════════════════════════

function FeaturedMarket({ matchId, matchName }: { matchId: string; matchName: string }) {
  const primaryMarket = allDetailMarkets.find((m) => m.id === 'match-result');
  if (!primaryMarket) return null;

  return (
    <div className="bg-[#161827] border-b border-[#2A2D42]">
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#8A8FA8]">
            {primaryMarket.label}
          </span>
          <span className="flex items-center gap-0.5 bg-[#FFB800]/15 text-[#FFB800] text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
            <Flame className="w-2.5 h-2.5" />
            Popular
          </span>
        </div>
        <span className="text-[10px] text-[#64748B] tabular-nums">
          {primaryMarket.outcomes.length} outcomes
        </span>
      </div>
      <div className="flex gap-[3px] px-3 pb-3">
        {primaryMarket.outcomes.map((outcome) => (
          <DetailOddsButton
            key={outcome.id}
            outcome={outcome}
            marketLabel={primaryMarket.label}
            marketId={primaryMarket.id}
            matchId={matchId}
            matchName={matchName}
          />
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MARKET TAB BAR (Enhanced with category count badges)
// ═══════════════════════════════════════════════════════════════════════════════

function MarketTabBar({
  activeTab,
  onTabChange,
  marketCount,
  allExpanded,
  onToggleAll,
}: {
  activeTab: MarketTab;
  onTabChange: (tab: MarketTab) => void;
  marketCount: number;
  allExpanded: boolean;
  onToggleAll: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Count markets per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of allDetailMarkets) {
      counts[m.category] = (counts[m.category] || 0) + 1;
    }
    return counts;
  }, []);

  return (
    <div className="sticky top-0 z-10 bg-[#0F1120] border-b border-[#2A2D42]">
      <div
        ref={scrollRef}
        className="flex overflow-x-auto px-3 gap-1 pt-2 pb-2 no-scrollbar"
      >
        {marketTabs.map((tab) => {
          const count = tab.id === 'all' ? allDetailMarkets.length : (categoryCounts[tab.id] || 0);
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                relative shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-[11px] font-semibold
                transition-all cursor-pointer whitespace-nowrap
                ${
                  activeTab === tab.id
                    ? 'text-white bg-[#1E90FF]'
                    : 'text-[#8A8FA8] hover:text-white hover:bg-[#334155]'
                }
              `}
            >
              {tab.label}
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-[#252839] text-[#64748B]'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
      {/* Bottom row */}
      <div className="flex items-center justify-between px-4 py-1.5 border-t border-[#2A2D42]/50">
        <span className="text-[10px] text-[#64748B] tabular-nums">
          {marketCount} market{marketCount !== 1 ? 's' : ''}
        </span>
        <button
          onClick={onToggleAll}
          className="text-[10px] font-semibold text-[#1E90FF] hover:text-[#4da6ff] transition-colors cursor-pointer"
        >
          {allExpanded ? 'Collapse All' : 'Expand All'}
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DETAIL BETSLIP (Desktop Right Panel)
// ═══════════════════════════════════════════════════════════════════════════════

function DetailBetslip({ matchId }: { matchId: string }) {
  const allSelections = useBettingStore((s) => s.selections);
  const selections = allSelections.filter((sel: BetSelection) => sel.matchId === matchId);
  const removeSelection = useBettingStore((s) => s.removeSelection);
  const globalStake = useBettingStore((s) => s.globalStake);
  const setGlobalStake = useBettingStore((s) => s.setGlobalStake);
  const placeBet = useBettingStore((s) => s.placeBet);
  const isPlacingBet = useBettingStore((s) => s.isPlacingBet);
  const lastBetResult = useBettingStore((s) => s.lastBetResult);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const totalOdds =
    selections.length > 0
      ? selections.reduce((acc: number, sel: BetSelection) => acc * sel.currentOdds, 1)
      : 0;

  const potentialWin = totalOdds * globalStake;

  if (selections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-14 h-14 rounded-full bg-[#252839] flex items-center justify-center mb-3">
          <ShoppingCart className="w-7 h-7 text-[#64748B]" />
        </div>
        <p className="text-sm font-medium text-[#8A8FA8]">No selections yet</p>
        <p className="text-[11px] text-[#64748B] mt-1">Tap on odds to add selections</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence mode="popLayout">
        {selections.map((sel: BetSelection) => (
          <motion.div
            key={sel.id}
            layout
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10, height: 0, marginBottom: 0, padding: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-[#252839] rounded-lg p-3 border border-[#2A2D42]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-[#8A8FA8] font-medium">{sel.marketName}</p>
                <p className="text-xs font-semibold text-white truncate mt-0.5">{sel.outcomeName}</p>
              </div>
              <button
                onClick={() => removeSelection(sel.id)}
                className="p-1 text-[#64748B] hover:text-[#F85149] transition-colors cursor-pointer"
                aria-label="Remove selection"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#2A2D42]/60">
              <span className="text-[10px] text-[#64748B] truncate max-w-[60%]">{sel.matchName}</span>
              <span className="text-sm font-bold text-[#1E90FF] tabular-nums">{sel.currentOdds.toFixed(2)}</span>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      <div>
        <label className="block text-[10px] text-[#8A8FA8] mb-1.5 font-semibold uppercase tracking-wide">
          Stake Amount
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#64748B] font-medium">₹</span>
          <input
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={globalStake || ''}
            onChange={(e) =>
              setGlobalStake(parseFloat(e.target.value.replace(/[^0-9.]/g, '')) || 0)
            }
            className="w-full h-11 pl-7 pr-3 bg-[#0F1120] border border-[#2A2D42] rounded-lg text-sm font-semibold text-white tabular-nums focus:outline-none focus:border-[#1E90FF] focus:ring-1 focus:ring-[#1E90FF]/30 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance:none [&::-webkit-inner-spin-button]:appearance:none"
          />
        </div>
      </div>

      <div className="flex gap-1">
        {[100, 500, 1000, 2500].map((amt) => (
          <button
            key={amt}
            onClick={() => setGlobalStake(amt)}
            className="flex-1 h-8 rounded-md text-[10px] font-semibold bg-[#252839] border border-[#2A2D42] text-[#8A8FA8] hover:border-[#1E90FF] hover:text-[#1E90FF] transition-colors active:scale-[0.96] cursor-pointer tabular-nums"
          >
            {amt >= 1000 ? `${amt / 1000}K` : amt}
          </button>
        ))}
      </div>

      <div className="space-y-2 py-3 border-t border-[#2A2D42]">
        <div className="flex justify-between items-center">
          <span className="text-[11px] text-[#8A8FA8]">Combined Odds</span>
          <span className="text-sm font-bold text-[#1E90FF] tabular-nums">{totalOdds.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[11px] text-[#8A8FA8]">Potential Win</span>
          <span className="text-sm font-bold text-[#22C55E] tabular-nums">
            {globalStake > 0 ? formatCurrency(potentialWin) : '₹0.00'}
          </span>
        </div>
      </div>

      <AnimatePresence>
        {lastBetResult && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className={`px-3 py-2.5 rounded-lg text-[11px] font-medium ${
              lastBetResult.success
                ? 'bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20'
                : 'bg-[#F85149]/10 text-[#F85149] border border-[#F85149]/20'
            }`}
          >
            {lastBetResult.message}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={async () => {
          if (!isAuthenticated) {
            useUIStore.getState().openBetslip();
            return;
          }
          await placeBet();
        }}
        disabled={isPlacingBet || globalStake <= 0}
        className={`
          w-full h-12 rounded-lg text-white text-sm font-bold uppercase tracking-wider
          flex items-center justify-center gap-2 transition-all cursor-pointer
          ${
            isPlacingBet || globalStake <= 0
              ? 'bg-[#1E90FF]/40 pointer-events-none'
              : 'bg-[#1E90FF] hover:bg-[#1E90FF]/90 active:scale-[0.98]'
          }
        `}
      >
        {isPlacingBet ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Placing Bet...
          </>
        ) : !isAuthenticated ? (
          'Login to Bet'
        ) : (
          <>
            <Receipt className="w-4 h-4" />
            Place Bet — {formatCurrency(globalStake)}
          </>
        )}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MOBILE BOTTOM BET BAR
// ═══════════════════════════════════════════════════════════════════════════════

function MobileBottomBar({ selectionCount }: { selectionCount: number }) {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#161827] border-t border-[#2A2D42] px-4 py-3 flex items-center justify-between z-20 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <ShoppingCart className="w-5 h-5 text-[#8A8FA8]" />
          {selectionCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1.5 -right-2 bg-[#1E90FF] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center tabular-nums"
            >
              {selectionCount}
            </motion.span>
          )}
        </div>
        <span className="text-sm font-semibold text-white">Bet Slip</span>
      </div>
      <button
        onClick={() => useUIStore.getState().openBetslip()}
        className="h-9 px-5 rounded-lg bg-[#1E90FF] text-white text-xs font-bold hover:bg-[#1E90FF]/90 active:scale-[0.97] transition-all cursor-pointer"
      >
        {selectionCount > 0 ? 'Open Slip' : 'View'}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// LIVE SECTION (Events + Stats)
// ═══════════════════════════════════════════════════════════════════════════════

function LiveMatchSection({ matchId }: { matchId: string }) {
  const matches = useMatchStore((s) => s.matches);
  const match = matches[matchId];

  if (!match || match.status !== 'live') return null;

  return (
    <div className="flex flex-col gap-3 px-3 pt-3">
      {/* Timeline */}
      <MatchTimeline matchId={matchId} />
      {/* Stats Bars with Momentum */}
      <MatchStatsBars matchId={matchId} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MATCH DETAIL CONTENT
// ═══════════════════════════════════════════════════════════════════════════════

function MatchDetailContent({
  matchId,
  onClose,
}: {
  matchId: string;
  onClose: () => void;
}) {
  const matches = useMatchStore((s) => s.matches);
  const match = matches[matchId];
  const selectionCount = useBettingStore((s) =>
    s.selections.filter((sel: BetSelection) => sel.matchId === matchId).length
  );

  const [activeTab, setActiveTab] = useState<MarketTab>('all');
  const [allExpanded, setAllExpanded] = useState(false);
  const [sectionMode, setSectionMode] = useState<'overview' | 'markets' | 'stats'>('overview');

  const filteredMarkets = useMemo(() => {
    if (activeTab === 'all') return allDetailMarkets;
    return allDetailMarkets.filter((m: DetailMarket) => m.category === activeTab);
  }, [activeTab]);

  const matchName = match
    ? `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`
    : `${detailMatch.homeTeam.shortName} vs ${detailMatch.awayTeam.shortName}`;

  const isLive = match?.status === 'live';
  const isPreMatch = match?.status === 'upcoming';

  const handleTabChange = useCallback((tab: MarketTab) => {
    setActiveTab(tab);
  }, []);

  const handleToggleAll = useCallback(() => {
    setAllExpanded((prev) => !prev);
  }, []);

  return (
    <>
      {/* Left: Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:max-w-[calc(100%-320px)]">
        {/* Top Navigation Bar */}
        <div className="flex items-center gap-3 px-3 h-[52px] bg-[#1A1D2E] border-b border-[#2A2D42] shrink-0">
          <button
            onClick={onClose}
            className="flex items-center justify-center w-9 h-9 rounded-full bg-[#252839] hover:bg-[#2f3247] transition-colors cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate">{matchName}</p>
          </div>
          <button
            onClick={() => useUIStore.getState().openBetslip()}
            className="relative flex items-center justify-center w-9 h-9 rounded-full bg-[#1E90FF] hover:bg-[#1E90FF]/90 transition-colors cursor-pointer lg:hidden"
            aria-label="Open bet slip"
          >
            <ShoppingCart className="w-4 h-4 text-white" />
            {selectionCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 bg-[#F59E0B] text-black text-[9px] font-bold w-[18px] h-[18px] rounded-full flex items-center justify-center tabular-nums"
              >
                {selectionCount}
              </motion.span>
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* Match Header Banner */}
          <MatchHeader matchId={matchId} />

          {/* Section Tabs: Overview / Markets / Stats */}
          <div className="flex gap-1 px-3 py-2 border-b border-[#2A2D42]/60 bg-[#0F1120]">
            <button
              onClick={() => setSectionMode('overview')}
              className={`flex-1 h-8 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                sectionMode === 'overview'
                  ? 'text-white bg-[#1C6FBF]'
                  : 'text-[#8A8FA8] hover:text-white hover:bg-[#252839]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setSectionMode('markets')}
              className={`flex-1 h-8 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                sectionMode === 'markets'
                  ? 'text-white bg-[#1C6FBF]'
                  : 'text-[#8A8FA8] hover:text-white hover:bg-[#252839]'
              }`}
            >
              Markets
            </button>
            <button
              onClick={() => setSectionMode('stats')}
              className={`flex-1 h-8 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                sectionMode === 'stats'
                  ? 'text-white bg-[#1C6FBF]'
                  : 'text-[#8A8FA8] hover:text-white hover:bg-[#252839]'
              }`}
            >
              Statistics
            </button>
          </div>

          <AnimatePresence mode="wait">
            {/* ── Overview Section ── */}
            {sectionMode === 'overview' && (
              <motion.div
                key="overview-section"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                {/* Pre-match info */}
                <PreMatchSection matchId={matchId} />

                {/* Featured 1X2 Market */}
                <FeaturedMarket matchId={matchId} matchName={matchName} />

                {/* Live match details: Timeline + Stats + Momentum */}
                <LiveMatchSection matchId={matchId} />

                {/* Quick market summary for overview */}
                <div className="px-3 pt-3 pb-40 lg:pb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-white uppercase tracking-wider">Quick Markets</span>
                    <button
                      onClick={() => setSectionMode('markets')}
                      className="text-[10px] font-semibold text-[#1E90FF] hover:text-[#4da6ff] transition-colors cursor-pointer"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {allDetailMarkets.slice(0, 4).map((market: DetailMarket) => (
                      <MarketAccordion
                        key={market.id}
                        market={market}
                        matchId={matchId}
                        matchName={matchName}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── Markets Section ── */}
            {sectionMode === 'markets' && (
              <motion.div
                key="markets-section"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                {/* Featured 1X2 Market */}
                <FeaturedMarket matchId={matchId} matchName={matchName} />

                {/* Market Tab Bar */}
                <MarketTabBar
                  activeTab={activeTab}
                  onTabChange={handleTabChange}
                  marketCount={filteredMarkets.length}
                  allExpanded={allExpanded}
                  onToggleAll={handleToggleAll}
                />

                {/* Market Accordion List */}
                <div className="flex flex-col gap-2 p-3 pb-40 lg:pb-6">
                  {filteredMarkets.map((market: DetailMarket) => (
                    <MarketAccordion
                      key={market.id}
                      market={market}
                      matchId={matchId}
                      matchName={matchName}
                      forceOpen={allExpanded ? true : undefined}
                    />
                  ))}
                  {filteredMarkets.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <Minus className="w-8 h-8 text-[#64748B] mb-3" />
                      <p className="text-sm text-[#8A8FA8]">No markets in this category</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ── Stats Section ── */}
            {sectionMode === 'stats' && (
              <motion.div
                key="stats-section"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="p-3 pb-40 lg:pb-6"
              >
                <MatchStatsPanel matchId={matchId} />

                {/* Timeline for stats section too */}
                {isLive && <div className="mt-3"><MatchTimeline matchId={matchId} /></div>}
                {isLive && <div className="mt-3"><MatchStatsBars matchId={matchId} /></div>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Mobile Bottom Bet Bar */}
        <MobileBottomBar selectionCount={selectionCount} />
      </div>

      {/* Right: Desktop Betslip Panel */}
      <div className="hidden lg:flex flex-col w-[320px] border-l border-[#2A2D42] bg-[#161827] shrink-0">
        <div className="flex items-center justify-between px-4 h-[52px] border-b border-[#2A2D42] shrink-0">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#1E90FF]" />
            <h3 className="text-sm font-bold text-white">Bet Slip</h3>
            {selectionCount > 0 && (
              <span className="bg-[#1E90FF] text-white text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums">
                {selectionCount}
              </span>
            )}
          </div>
          <button
            onClick={() => useUIStore.getState().openBetslip()}
            className="text-[10px] font-semibold text-[#8A8FA8] hover:text-white transition-colors cursor-pointer"
          >
            View Full Slip
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <DetailBetslip matchId={matchId} />
        </div>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN MATCH DETAIL COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function MatchDetail() {
  const selectedMatchId = useUIStore((s) => s.selectedMatchId);
  const closeMatchDetail = useUIStore((s) => s.closeMatchDetail);

  useEffect(() => {
    if (selectedMatchId) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedMatchId]);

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
            className="absolute inset-0 bg-black/70"
            onClick={closeMatchDetail}
          />

          {/* Main Panel */}
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute inset-0 flex flex-col bg-[#0F1120] lg:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            <MatchDetailContent
              key={selectedMatchId}
              matchId={selectedMatchId}
              onClose={closeMatchDetail}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
