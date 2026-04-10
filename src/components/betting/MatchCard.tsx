'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tv, ChevronRight, Star, Info } from 'lucide-react';
import type { Match, Market } from '@/types';
import OddsButton from '@/components/betting/OddsButton';
import { useUIStore } from '@/store/useUIStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { MATCH_CARD_MIN_HEIGHT, ANIMATION_TIMING, SPRING_CONFIGS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import ClientTime from '@/components/ui/ClientTime';

interface MatchCardProps {
  match: Match;
}

// ─── Country Code → Flag Emoji ──────────────────────────────────────────────────

function countryCodeToFlag(code: string): string {
  if (code.length !== 2) return '🌐';
  const offset = 127397;
  return String.fromCodePoint(
    ...code.toUpperCase().split('').map((c) => c.charCodeAt(0) + offset),
  );
}

// ─── Country Code → Country Name ───────────────────────────────────────────────

function countryCodeToName(code: string): string {
  const countries: Record<string, string> = {
    GB: 'England', ES: 'Spain', IT: 'Italy', DE: 'Germany', FR: 'France',
    PT: 'Portugal', NL: 'Netherlands', BR: 'Brazil', AR: 'Argentina',
    IN: 'India', AU: 'Australia', US: 'USA', GB: 'England', IT: 'Italy',
    DE: 'Germany', FR: 'France', ES: 'Spain', PT: 'Portugal',
    NL: 'Netherlands', BR: 'Brazil', AR: 'Argentina', IN: 'India',
    AU: 'Australia', US: 'USA', HR: 'Croatia', GR: 'Greece',
    TR: 'Turkey', RS: 'Serbia', RU: 'Russia', MX: 'Mexico',
    JP: 'Japan', KR: 'South Korea', CN: 'China', SA: 'Saudi Arabia',
    PK: 'Pakistan', BD: 'Bangladesh', NZ: 'New Zealand', ZA: 'South Africa',
    NG: 'Nigeria', EG: 'Egypt', KE: 'Kenya', GH: 'Ghana',
    CM: 'Cameroon', CI: 'Ivory Coast', SN: 'Senegal', TN: 'Tunisia',
    MA: 'Morocco', DZ: 'Algeria', IQ: 'Iraq', IR: 'Iran',
    CO: 'Colombia', CL: 'Chile', PE: 'Peru', UY: 'Uruguay',
    PA: 'Paraguay', EC: 'Ecuador', VE: 'Venezuela', CU: 'Cuba',
    DO: 'Dominican Rep.', JM: 'Jamaica', CR: 'Costa Rica', HN: 'Honduras',
  };
  return countries[code.toUpperCase()] || code.toUpperCase();
}

// ─── Format Start Time ─────────────────────────────────────────────────────────

const formatStartTime = (isoTime: string): string => {
  const date = new Date(isoTime);
  const now = new Date();

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const isTomorrow =
    date.getDate() === tomorrow.getDate() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getFullYear() === tomorrow.getFullYear();

  const time = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (isToday) return `Today ${time}`;
  if (isTomorrow) return `Tomorrow ${time}`;

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  }) + ` ${time}`;
};

// ─── Get Live Display Text ─────────────────────────────────────────────────────

function getLiveDisplay(match: Match): string | null {
  if (match.status !== 'live' || !match.liveData) return null;

  const { minute, period } = match.liveData;

  // Football: show minute with apostrophe
  if (period.includes('Half') && minute != null) {
    return `${minute}'`;
  }

  // Other sports: show period
  return period;
}

// ─── Get Primary Market ────────────────────────────────────────────────────────

function getPrimaryMarket(match: Match): Market | undefined {
  if (match.markets.length === 0) return undefined;
  // Markets are already sorted by displayOrder from mock data
  return match.markets[0];
}

// ─── Tooltip Content Component ─────────────────────────────────────────────────

function MatchTooltip({ match }: { match: Match }) {
  const liveText = getLiveDisplay(match);
  const isLive = match.status === 'live';

  return (
    <motion.div
      initial={{ opacity: 0, y: -4, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.97 }}
      transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
      className="absolute left-2 right-2 top-full mt-1.5 z-30"
    >
      <div className="bg-[#0F172A] border border-white/10 rounded-lg shadow-[0_8px_24px_-4px_rgba(0,0,0,0.6)] p-3 pointer-events-none">
        {/* League + Country */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm">{countryCodeToFlag(match.countryCode)}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{match.leagueName}</p>
            <p className="text-[10px] text-[#64748B]">{countryCodeToName(match.countryCode)}</p>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-white/5 mb-2" />

        {/* Status Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className={cn(
              'w-1.5 h-1.5 rounded-full',
              isLive ? 'bg-[#FF4444] animate-pulse' : match.status === 'upcoming' ? 'bg-[#22C55E]' : match.status === 'finished' ? 'bg-[#64748B]' : 'bg-[#D29922]',
            )} />
            <span className="text-[10px] font-medium text-[#94A3B8]">
              {isLive && liveText ? `Live · ${liveText}` : match.status === 'upcoming' ? `Upcoming · ${formatStartTime(match.startTime)}` : match.status === 'finished' ? 'Finished' : 'Suspended'}
            </span>
          </div>

          {/* Markets count */}
          <div className="flex items-center gap-1 bg-[#1E293B] px-2 py-0.5 rounded-full">
            <span className="text-[9px] text-[#64748B]">Markets</span>
            <span className="text-[10px] font-bold text-[#1C6FBF] tabular-nums">{match.marketCount}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Match Card Component ─────────────────────────────────────────────────────

const MatchCard = React.memo<MatchCardProps>(function MatchCard({ match }) {
  const primaryMarket = getPrimaryMarket(match);
  const liveText = getLiveDisplay(match);
  const isLive = match.status === 'live';
  const isFinished = match.status === 'finished';
  const isSuspended = match.status === 'suspended';
  const hasMoreMarkets = match.marketCount > match.markets.length;
  const openMatchDetail = useUIStore((s) => s.openMatchDetail);
  const toggleFavorite = usePreferencesStore((s) => s.toggleFavorite);
  const favorites = usePreferencesStore((s) => s.favorites);
  const initFavorites = usePreferencesStore((s) => s.initFavorites);
  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;

  const [isHovered, setIsHovered] = useState(false);

  const formatTime = useMemo(() => (iso: string) => formatStartTime(iso), []);

  // Derive favorited state directly from store
  const isFavorited = favorites.includes(match.id);

  useEffect(() => {
    initFavorites();
  }, [initFavorites]);

  const handleToggleFavorite = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(match.id);
  }, [match.id, toggleFavorite]);

  const handleCardClick = (e: React.MouseEvent) => {
    // Don't trigger if clicking odds button or more-markets button
    const target = e.target as HTMLElement;
    if (target.closest('.odds-btn') || target.closest('button[aria-label*="more"]')) return;
    openMatchDetail(match.id);
  };

  return (
    <motion.article
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      aria-label={`View ${matchName} details`}
      className={cn(
        'bg-[#1E293B] rounded-lg border overflow-hidden cursor-pointer',
        'relative transition-all duration-200 ease-out',
        // Default border
        'border-white/10',
        // Hover: brighter bg + stronger border + subtle lift
        'hover:bg-[#253040] hover:border-white/25 hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.4)]',
        // Live matches: red left border
        isLive && 'border-l-2 border-l-[#FF4444]',
        // Finished: subtler left accent
        isFinished && 'border-l-2 border-l-[#334155]',
        // Suspended: reduced opacity
        isSuspended && 'opacity-60',
      )}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_TIMING.normal / 1000, ...SPRING_CONFIGS.gentle }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* ── Favorite Star Button ── */}
      <button
        onClick={handleToggleFavorite}
        className={cn(
          'absolute top-2 right-2 z-10 flex items-center justify-center',
          'w-8 h-8 rounded-full cursor-pointer',
          'transition-all duration-200 ease-out',
          'btn-press',
          isFavorited
            ? 'bg-[#FFB800]/15 hover:bg-[#FFB800]/25'
            : 'hover:bg-white/15',
        )}
        aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
      >
        <Star
          className={cn(
            'w-4 h-4 transition-all duration-200',
            isFavorited
              ? 'fill-[#FFB800] text-[#FFB800] drop-shadow-[0_0_6px_rgba(255,184,0,0.4)]'
              : 'fill-transparent text-white/40 hover:text-white/70',
          )}
        />
      </button>

      {/* ── Top Row: League + Time/Live ── */}
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm" role="img" aria-label={match.countryCode}>
            {countryCodeToFlag(match.countryCode)}
          </span>
          <span className="text-xs text-[#94A3B8] truncate">
            {match.leagueName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-2">
          {match.streamAvailable && (
            <Tv className="w-3.5 h-3.5 text-[#1C6FBF]" aria-label="Live stream available" />
          )}

          {isLive && liveText && (
            <div className="flex items-center gap-1">
              <span className="live-dot" />
              <span className="text-xs font-semibold text-[#FF4444] tabular-nums">
                {liveText}
              </span>
            </div>
          )}

          {!isLive && !isFinished && !isSuspended && (
            <span className="text-xs text-[#64748B]">
              <ClientTime iso={match.startTime} formatter={formatTime} />
            </span>
          )}

          {isFinished && (
            <span className="text-xs font-medium text-[#64748B] bg-[#0D1117] px-1.5 py-0.5 rounded">
              FT
            </span>
          )}

          {isSuspended && (
            <span className="text-xs font-medium text-[#D29922] bg-[#0D1117] px-1.5 py-0.5 rounded">
              Susp
            </span>
          )}
        </div>
      </div>

      {/* ── Teams Row ── */}
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className={cn(
          'text-sm font-medium truncate flex-1',
          isFinished ? 'text-[#64748B]' : 'text-white',
        )}>
          {match.homeTeam.shortName}
        </span>

        {(isLive || isFinished) && (
          <span className={cn(
            'tabular-nums px-2 min-w-[52px] text-center',
            isLive && 'text-base font-extrabold text-[#FF4444]',
            isFinished && 'text-base font-extrabold text-[#94A3B8]',
          )}>
            {match.score.home} - {match.score.away}
          </span>
        )}

        <span className={cn(
          'text-sm font-medium truncate flex-1 text-right',
          isFinished ? 'text-[#64748B]' : 'text-white',
        )}>
          {match.awayTeam.shortName}
        </span>
      </div>

      {/* ── Odds Row ── */}
      {primaryMarket && !isFinished && (
        <div className="relative flex items-center gap-1 px-3 pb-2.5 pt-0.5">
          <div className="flex gap-1 flex-1">
            {primaryMarket.outcomes.map((outcome) => (
              <OddsButton
                key={outcome.id}
                outcome={outcome}
                matchId={match.id}
                matchName={matchName}
                marketName={primaryMarket.displayName}
              />
            ))}
          </div>

          {hasMoreMarkets && (
            <button
              className={cn(
                'btn-press shrink-0 flex items-center gap-0.5',
                'h-[40px] min-w-[40px] px-2',
                'bg-[#0D1117] border border-white/10 rounded-md',
                'text-xs font-semibold text-[#94A3B8]',
                'hover:bg-[#1C6FBF] hover:border-[#1C6FBF] hover:text-white',
                'active:bg-[#165AA7] active:border-[#165AA7]',
                'transition-all duration-200 cursor-pointer',
              )}
              aria-label={`${match.marketCount - match.markets.length} more markets available`}
            >
              +{match.marketCount - match.markets.length}
              <ChevronRight className="w-3 h-3" />
            </button>
          )}

          {/* ── Subtle gradient overlay at bottom for depth ── */}
          <div
            className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-[#1E293B]/60 to-transparent"
            aria-hidden="true"
          />
        </div>
      )}

      {/* ── Finished: no odds, just show muted bar ── */}
      {isFinished && (
        <div className="px-3 pb-2.5">
          <div className="flex items-center justify-center h-[40px] bg-[#0D1117] border border-white/10 rounded-md">
            <span className="text-xs text-[#64748B]">Match completed</span>
          </div>
        </div>
      )}

      {/* ── Tooltip ── */}
      <AnimatePresence>
        {isHovered && <MatchTooltip match={match} />}
      </AnimatePresence>
    </motion.article>
  );
});

export default MatchCard;
