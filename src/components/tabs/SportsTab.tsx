'use client';

import { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { useMatchStore } from '@/store/useMatchStore';
import { useUIStore } from '@/store/useUIStore';
import MatchCard from '@/components/betting/MatchCard';
import LeagueHeader from '@/components/sports/LeagueHeader';
import HeroBannerSlider from '@/components/home/HeroBannerSlider';
import QuickAccessGrid from '@/components/home/QuickAccessGrid';
import LiveMatchesSection from '@/components/home/LiveMatchesSection';
import ExpressOfDay from '@/components/home/ExpressOfDay';
import PopularBetsSection from '@/components/home/PopularBetsSection';
import PromoSection from '@/components/home/PromoSection';
import ResultsSection from '@/components/home/ResultsSection';
import SportHighlightSection from '@/components/home/SportHighlightSection';
import { promoBanners } from '@/lib/mockData';
import type { Match } from '@/types';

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
  const matches = useMatchStore((s) => s.matches);

  // Derive matches from the raw store object so React re-renders when matches load
  const sportMatches = useMemo(() => {
    return Object.values(matches).filter((m) => m.sportId === activeSport);
  }, [matches, activeSport]);
  const leagueGroups = useMemo(() => groupByLeague(sportMatches), [sportMatches]);

  return (
    <div className="flex flex-col gap-6">
      {/* Home Sections */}
      <HeroBannerSlider banners={promoBanners} />
      <QuickAccessGrid />
      <LiveMatchesSection />
      <PopularBetsSection />
      <PromoSection />
      <ResultsSection />
      <SportHighlightSection />
      <ExpressOfDay />

      {/* Full Match List for Active Sport */}
      {sportMatches.length > 0 && (
        <div className="flex flex-col gap-3">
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
                {leagueMatches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            );
          })}
        </div>
      )}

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
