'use client';

import { useMemo, useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useMatchStore } from '@/store/useMatchStore';
import { useUIStore } from '@/store/useUIStore';
import { useFavoritesStore } from '@/store/useFavoritesStore';
import MatchCard from '@/components/betting/MatchCard';
import HeroBannerSlider from '@/components/home/HeroBannerSlider';
import QuickAccessGrid from '@/components/home/QuickAccessGrid';
import TopWinnersSection from '@/components/home/TopWinnersSection';
import LiveMatchesSection from '@/components/home/LiveMatchesSection';
import ExpressOfDay from '@/components/home/ExpressOfDay';
import ExpressBetBuilder from '@/components/sports/ExpressBetBuilder';
import PopularBetsSection from '@/components/home/PopularBetsSection';
import PromoSection from '@/components/home/PromoSection';
import ExpressBetsSection from '@/components/home/ExpressBetsSection';
import ResultsSection from '@/components/home/ResultsSection';
import MatchDetailOverlay from '@/components/sports/MatchDetailOverlay';
import SportHighlightSection from '@/components/home/SportHighlightSection';
import VirtualSportsSection from '@/components/home/VirtualSportsSection';
import BetStatsSection from '@/components/home/BetStatsSection';
import CashOutSection from '@/components/home/CashOutSection';
import { promoBanners } from '@/lib/mockData';
import { countryCodeToFlag } from '@/lib/countryUtils';
import { Trophy, List, Radio, TrendingUp, ArrowUpRight, Tv, Star } from 'lucide-react';
import type { Match } from '@/types';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Match Filter definitions ──────────────────────────────────────────────

interface MatchFilterDef {
  id: 'all' | 'live' | 'popular' | 'high-odds';
  label: string;
  icon: LucideIcon;
  accent: string;
}

const MATCH_FILTERS: MatchFilterDef[] = [
  { id: 'all', label: 'All', icon: List, accent: '#1C6FBF' },
  { id: 'live', label: 'Live', icon: Radio, accent: '#FF4444' },
  { id: 'popular', label: 'Popular', icon: TrendingUp, accent: '#3B9EFF' },
  { id: 'high-odds', label: 'High Odds', icon: ArrowUpRight, accent: '#22C55E' },
];

// ─── Group matches by league ────────────────────────────────────────────────

function groupByLeague(matches: Match[]): Record<string, Match[]> {
  const groups: Record<string, Match[]> = {};
  for (const match of matches) {
    if (!groups[match.leagueId]) groups[match.leagueId] = [];
    groups[match.leagueId].push(match);
  }
  return groups;
}

// ─── Live Ticker Bar ──────────────────────────────────────────────────────────

const TICKER_EVENTS = [
  { id: 1, emoji: '\u26BD', text: 'GOAL! Man City 2-1 Liverpool', highlight: true },
  { id: 2, emoji: '\u{1F3CF}', text: 'WICKET! MI 145/4', highlight: true },
  { id: 3, emoji: '\uD83C\uDFC5', text: 'FT: Arsenal 3-0 Chelsea', highlight: false },
  { id: 4, emoji: '\u{1F525}', text: 'Barcelona 2-2 Real Madrid (72\'\')', highlight: true },
  { id: 5, emoji: '\uD83E\uDD4D', text: '6-6 Super Over! CSK vs RCB', highlight: true },
  { id: 6, emoji: '\u26BD', text: 'RED CARD! Tottenham vs Man Utd (85\'\')', highlight: true },
  { id: 7, emoji: '\uD83C\uDFC0', text: 'Quarter-Final: Djokovic 2-1 Alcaraz', highlight: false },
  { id: 8, emoji: '\uD83C\uDFA8', text: 'HT: Bayern 1-1 Dortmund', highlight: false },
];

function LiveTickerBar() {
  const tickerRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  return (
    <div
      className="relative overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Red-tinted background with gradient edges */}
      <div className="relative bg-gradient-to-r from-[#1a0505] via-[#2a0a0a] to-[#1a0505] border-b border-[#FF4444]/10">
        {/* Animated shimmer line at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-px ticker-shimmer-line" />
        {/* Left fade */}
        <div className="absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-[#1a0505] to-transparent z-10 pointer-events-none" />
        {/* Right fade */}
        <div className="absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-[#1a0505] to-transparent z-10 pointer-events-none" />

        <div className="flex items-center py-1.5">
          {/* LIVE indicator with enhanced glow */}
          <div className="shrink-0 flex items-center gap-1.5 px-3 border-r border-[#FF4444]/20">
            <span className="relative flex items-center justify-center">
              <span className="absolute inset-[-3px] rounded-full bg-[#FF4444] animate-ping opacity-20" />
              <span className="absolute inset-[-1px] rounded-full bg-[#FF4444] animate-ping opacity-40" />
              <span className="relative w-2 h-2 rounded-full bg-[#FF4444] shadow-[0_0_8px_rgba(255,68,68,0.8)]" />
            </span>
            <span className="text-[9px] font-extrabold text-[#FF4444] uppercase tracking-widest drop-shadow-[0_0_6px_rgba(255,68,68,0.5)]">Live</span>
          </div>

          {/* Scrolling ticker track */}
          <div ref={tickerRef} className="overflow-hidden flex-1">
            <div
              className={`flex items-center gap-6 whitespace-nowrap ${isPaused ? '' : 'ticker-track'}`}
            >
              {[...TICKER_EVENTS, ...TICKER_EVENTS].map((event, idx) => (
                <span
                  key={`${event.id}-${idx}`}
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                    event.highlight
                      ? 'text-white'
                      : 'text-[#94A3B8]'
                  }`}
                >
                  <span className={event.highlight ? 'text-xs ticker-event-glow' : 'text-xs'}>{event.emoji}</span>
                  <span>{event.text}</span>
                  {event.highlight && (
                    <span className="w-1 h-1 rounded-full bg-[#FF4444] animate-pulse shadow-[0_0_4px_rgba(255,68,68,0.6)]" />
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Gradient Divider ─────────────────────────────────────────────────────────

function GradientDivider() {
  return <div className="section-divider mx-4 my-3" />;
}

// ─── Enhanced League Header with Trophy + Favorite ────────────────────────────

function EnhancedLeagueHeader({
  leagueName,
  countryCode,
  matchCount,
  isLive,
  leagueId,
}: {
  leagueName: string;
  countryCode: string;
  matchCount: number;
  isLive: boolean;
  leagueId: string;
}) {
  const toggleFavoriteSport = useFavoritesStore((s) => s.toggleFavoriteSport);
  const isFavoriteSport = useFavoritesStore((s) => s.isFavoriteSport);
  const isFav = isFavoriteSport(leagueId);
  const [heartAnimating, setHeartAnimating] = useState(false);

  const handleToggleFav = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setHeartAnimating(true);
    toggleFavoriteSport(leagueId);
    setTimeout(() => setHeartAnimating(false), 400);
  }, [leagueId, toggleFavoriteSport]);

  return (
    <div className="relative flex items-center gap-2 px-3 py-2.5 bg-[#1E293B] rounded-r-lg transition-all duration-200 group cursor-pointer hover:bg-[#253040]">
      {/* Left gradient accent */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-[6px] rounded-l-lg ${
          isLive
            ? 'bg-gradient-to-b from-[#FF4444] via-[#FF4444]/60 to-transparent'
            : 'bg-gradient-to-b from-[#1C6FBF] via-[#1C6FBF]/50 to-transparent'
        }`}
      />

      {/* Trophy icon with subtle glow for live */}
      <div className={cn(
        'flex items-center justify-center w-6 h-6 rounded-md shrink-0',
        isLive ? 'bg-[#FFB800]/10' : 'bg-[#1C6FBF]/10',
      )}>
        <Trophy className={cn(
          'w-3 h-3',
          isLive ? 'text-[#FFB800]' : 'text-[#1C6FBF]',
        )} />
      </div>

      {/* Country flag emoji */}
      <span className="text-sm shrink-0" role="img" aria-label={countryCode}>
        {countryCodeToFlag(countryCode)}
      </span>

      {/* League name */}
      <span className="text-[13px] font-semibold text-white truncate flex-1">
        {leagueName}
      </span>

      {/* Right side */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Favorite star toggle */}
        <button
          onClick={handleToggleFav}
          className={cn(
            'btn-press flex items-center justify-center w-6 h-6 rounded-full transition-all duration-200 cursor-pointer',
            isFav ? 'bg-[#FFB800]/15 hover:bg-[#FFB800]/25' : 'hover:bg-white/10',
          )}
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Star
            className={cn(
              'w-3.5 h-3.5 transition-all duration-200',
              heartAnimating && 'heart-pop',
              isFav
                ? 'fill-[#FFB800] text-[#FFB800] drop-shadow-[0_0_6px_rgba(255,184,0,0.4)]'
                : 'fill-transparent text-[#64748B] hover:text-[#FFB800]',
            )}
          />
        </button>

        {isLive && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FF4444]/10">
            <span className="live-dot" />
            <span className="text-[10px] font-bold text-[#FF4444] uppercase tracking-wider">LIVE</span>
          </div>
        )}

        <span className={cn(
          'text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums bg-[#0D1117]',
          isLive ? 'text-[#FF4444]' : 'text-[#94A3B8]',
        )}>
          {matchCount}
        </span>
      </div>
    </div>
  );
}

// ─── Match Card Wrapper with Indicators ───────────────────────────────────────

function MatchCardWithIndicators({ match }: { match: Match }) {
  const isLive = match.status === 'live';
  return (
    <div className={cn(
      'relative',
      isLive && 'live-card-ring',
    )}>
      {/* Live left edge accent */}
      {isLive && (
        <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-l-lg bg-gradient-to-b from-[#FF4444] via-[#FF4444]/60 to-transparent z-10" />
      )}
      <MatchCard match={match} />
      {/* Stream indicator badge */}
      {match.streamAvailable && (
        <div className="absolute top-2 left-3 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#1C6FBF]/90 shadow-[0_2px_8px_rgba(28,111,191,0.4)] stream-badge-pulse">
          <Tv className="w-2.5 h-2.5 text-white" />
          <span className="text-[8px] font-bold text-white uppercase tracking-wider">Live</span>
        </div>
      )}
      {/* Popular/Fire indicator */}
      {match.featured && !match.streamAvailable && (
        <div className="absolute top-2 left-3 z-10">
          <span className="fire-badge text-xs drop-shadow-[0_0_4px_rgba(255,184,0,0.5)]" role="img" aria-label="Popular match">
            {'\uD83D\uDD25'}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Sports Tab Component ───────────────────────────────────────────────────

export default function SportsTab() {
  const activeSport = useUIStore((s) => s.activeSport);
  const matchFilter = useUIStore((s) => s.matchFilter);
  const setMatchFilter = useUIStore((s) => s.setMatchFilter);
  const matches = useMatchStore((s) => s.matches);

  // Count matches per filter for badges
  const getFilterCount = useCallback((filterId: string) => {
    const base = Object.values(matches).filter((m) => m.sportId === activeSport);
    switch (filterId) {
      case 'live': return base.filter((m) => m.status === 'live').length;
      case 'popular': return base.filter((m) => m.featured === true).length;
      case 'high-odds': return base.filter((m) => m.markets.some((market) => market.outcomes.some((o) => o.odds >= 5.0 && !o.suspended))).length;
      default: return base.length;
    }
  }, [matches, activeSport]);

  // Derive matches from the raw store object so React re-renders when matches load
  const sportMatches = useMemo(() => {
    const base = Object.values(matches).filter((m) => m.sportId === activeSport);
    // Apply match filter
    switch (matchFilter) {
      case 'live':
        return base.filter((m) => m.status === 'live');
      case 'popular':
        return base.filter((m) => m.featured === true);
      case 'high-odds':
        return base.filter((m) =>
          m.markets.some((market) =>
            market.outcomes.some((o) => o.odds >= 5.0 && !o.suspended)
          )
        );
      default:
        return base;
    }
  }, [matches, activeSport, matchFilter]);
  const leagueGroups = useMemo(() => groupByLeague(sportMatches), [sportMatches]);

  return (
    <div className="flex flex-col">
      {/* Live Ticker Bar */}
      <LiveTickerBar />

      {/* Home Sections */}
      {/* Hero Banner - full-width flush against header */}
      <div className="flex flex-col">
        <HeroBannerSlider banners={promoBanners} />
      </div>
      {/* Rest of home sections with normal padding */}
      <div className="flex flex-col px-4">
        <QuickAccessGrid />
        <TopWinnersSection />
      </div>
      <div className="flex flex-col px-4">
        <LiveMatchesSection />
        <PopularBetsSection />
        <PromoSection />
        <ExpressBetsSection />
        <ResultsSection />
      </div>
      <div className="px-4">
        <SportHighlightSection />
        <VirtualSportsSection />
      </div>

      {/* Gradient divider before bet stats */}
      <GradientDivider />

      <div className="px-4">
        <BetStatsSection />
        <CashOutSection />
        <ExpressOfDay />
        <ExpressBetBuilder />
      </div>

      {/* Full Match List for Active Sport */}
      {sportMatches.length > 0 && (
        <div className="flex flex-col gap-2 px-4 pb-4">
          {/* Sport Section Header */}
          <div className="flex items-center gap-2 px-1">
            <Trophy className="w-4 h-4 text-[#1C6FBF]" />
            <h3 className="text-sm font-bold text-white">
              All {activeSport.charAt(0).toUpperCase() + activeSport.slice(1)} Matches
            </h3>
            <span className="text-[10px] font-semibold text-[#94A3B8] bg-white/5 px-2 py-0.5 rounded-full tabular-nums">
              {sportMatches.length}
            </span>
          </div>

          {/* Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {MATCH_FILTERS.map((filter) => {
              const isActive = matchFilter === filter.id;
              return (
                <motion.button
                  key={filter.id}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setMatchFilter(isActive ? 'all' : filter.id)}
                  className={`
                    flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold
                    whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer border
                    ${isActive
                      ? 'text-white shadow-md border-white/10'
                      : 'bg-[#1E293B] text-[#94A3B8] hover:bg-[#253040] hover:text-white border-white/5'
                    }
                  `}
                  style={isActive ? {
                    background: `${filter.accent}25`,
                    borderColor: `${filter.accent}40`,
                    boxShadow: `0 2px 8px -2px ${filter.accent}50`,
                  } : undefined}
                >
                  <filter.icon className="w-3.5 h-3.5" />
                  {filter.label}
                  {filter.id !== 'all' && (
                    <span className={`text-[10px] font-bold tabular-nums rounded-full px-1.5 py-px ${
                      isActive ? 'bg-white/15' : 'bg-white/5'
                    }`}>
                      {getFilterCount(filter.id)}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Leagues */}
          {Object.entries(leagueGroups).map(([leagueId, leagueMatches], idx) => {
            const first = leagueMatches[0];
            const hasLive = leagueMatches.some((m) => m.status === 'live');
            return (
              <div key={leagueId} className="flex flex-col gap-2">
                {/* Section divider between league groups */}
                {idx > 0 && <GradientDivider />}
                <EnhancedLeagueHeader
                  leagueName={first.leagueName}
                  countryCode={first.countryCode}
                  matchCount={leagueMatches.length}
                  isLive={hasLive}
                  leagueId={leagueId}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                {leagueMatches.map((match) => (
                  <MatchCardWithIndicators key={match.id} match={match} />
                ))}
              </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Match Detail Overlay */}
      <MatchDetailOverlay />

      {/* Empty State */}
      {sportMatches.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Trophy className="w-10 h-10 text-[#64748B] mb-3" />
          <p className="text-sm text-[#94A3B8]">No matches available for this sport</p>
        </div>
      )}
    </div>
  );
}
