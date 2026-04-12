'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMatchStore } from '@/store/useMatchStore';
import { useUIStore } from '@/store/useUIStore';
import MatchCard from '@/components/betting/MatchCard';
import LeagueHeader from '@/components/sports/LeagueHeader';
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
import { Trophy, List, Radio, TrendingUp, ArrowUpRight } from 'lucide-react';
import { useCallback } from 'react';
import type { Match } from '@/types';
import type { LucideIcon } from 'lucide-react';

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
          {Object.entries(leagueGroups).map(([leagueId, leagueMatches]) => {
            const first = leagueMatches[0];
            const hasLive = leagueMatches.some((m) => m.status === 'live');
            return (
              <div key={leagueId} className="flex flex-col gap-2">
                <LeagueHeader
                  leagueName={first.leagueName}
                  countryCode={first.countryCode}
                  matchCount={leagueMatches.length}
                  isLive={hasLive}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                {leagueMatches.map((match) => (
                  <MatchCard key={match.id} match={match} />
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
