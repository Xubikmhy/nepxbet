'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Search,
  Clock,
  TrendingUp,
  ChevronRight,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useMatchStore } from '@/store/useMatchStore';
import { Z_INDEX, ANIMATION_TIMING } from '@/lib/constants';
import type { Match } from '@/types';

// ─── Constants ──────────────────────────────────────────────────────────────

const RECENT_SEARCHES_KEY = 'nepxbet_recent_searches';
const MAX_RECENT_SEARCHES = 8;

// ─── Helpers ────────────────────────────────────────────────────────────────

function loadRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecentSearches(searches: string[]) {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
  } catch {
    // ignore
  }
}

function addRecentSearch(term: string) {
  const trimmed = term.trim();
  if (!trimmed) return;
  const current = loadRecentSearches().filter(
    (s) => s.toLowerCase() !== trimmed.toLowerCase()
  );
  const updated = [trimmed, ...current].slice(0, MAX_RECENT_SEARCHES);
  saveRecentSearches(updated);
}

function matchStatusBadge(match: Match) {
  switch (match.status) {
    case 'live':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-red-500/20 text-red-400">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          LIVE
        </span>
      );
    case 'upcoming':
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#1C6FBF]/20 text-[#1C6FBF]">
          UPCOMING
        </span>
      );
    case 'suspended':
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-yellow-500/20 text-yellow-400">
          SUSP
        </span>
      );
    case 'finished':
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#94A3B8]/20 text-[#94A3B8]">
          FT
        </span>
      );
    default:
      return null;
  }
}

function formatStartTime(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const time = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (isToday) return `Today, ${time}`;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  }) + `, ${time}`;
}

// ─── Search Result Item ────────────────────────────────────────────────────

function MatchResultItem({
  match,
  onClick,
}: {
  match: Match;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg
                 hover:bg-white/[0.04] active:bg-white/[0.07]
                 transition-colors text-left cursor-pointer group"
    >
      {/* Status / Score */}
      <div className="flex flex-col items-center gap-1 shrink-0 w-12">
        {matchStatusBadge(match)}
        {match.status === 'live' ? (
          <span className="text-xs font-bold text-white tabular-nums">
            {match.score.home} - {match.score.away}
          </span>
        ) : match.status === 'finished' ? (
          <span className="text-xs font-bold text-[#94A3B8] tabular-nums">
            {match.score.home} - {match.score.away}
          </span>
        ) : (
          <span className="text-[10px] text-[#94A3B8] tabular-nums">
            {new Date(match.startTime).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}
          </span>
        )}
      </div>

      {/* Teams + League */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-sm font-medium text-white truncate">
            {match.homeTeam.name}
          </span>
          <span className="text-[10px] text-[#94A3B8]">vs</span>
          <span className="text-sm font-medium text-white truncate">
            {match.awayTeam.name}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[#94A3B8] truncate">
            {match.leagueName}
          </span>
          {match.marketCount > 0 && (
            <span className="text-[10px] text-[#94A3B8]">
              &middot; {match.marketCount} markets
            </span>
          )}
        </div>
      </div>

      {/* Chevron */}
      <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-white shrink-0 transition-colors" />
    </button>
  );
}

// ─── Recent Search Chip ────────────────────────────────────────────────────

function RecentSearchChip({
  term,
  onClick,
}: {
  term: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full
                 bg-[#1E293B] border border-white/10
                 hover:border-[#1C6FBF]/50 hover:bg-[#1C6FBF]/10
                 active:bg-[#1C6FBF]/20 transition-colors cursor-pointer
                 text-sm text-white truncate max-w-[180px]"
    >
      <Clock className="w-3 h-3 text-[#94A3B8] shrink-0" />
      <span className="truncate">{term}</span>
    </button>
  );
}

// ─── Section Header ────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  title,
}: {
  icon: typeof Clock;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2 px-1 mb-2">
      <Icon className="w-3.5 h-3.5 text-[#1C6FBF]" />
      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
        {title}
      </h3>
    </div>
  );
}

// ─── Search Overlay ────────────────────────────────────────────────────────

export default function SearchOverlay() {
  const isSearchOpen = useUIStore((s) => s.isSearchOpen);
  const closeSearch = useUIStore((s) => s.closeSearch);
  const matchesMap = useMatchStore((s) => s.matches);
  const featuredIds = useMatchStore((s) => s.featuredMatchIds);

  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const inputRef = useRef<HTMLInputElement>(null);
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (isSearchOpen && !prevOpenRef.current) {
      // Clear search on re-open by resetting via input ref
      if (inputRef.current) inputRef.current.value = '';
    }
    prevOpenRef.current = isSearchOpen;
    if (isSearchOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, ANIMATION_TIMING.normal + 50);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  // Sync query state with input ref value for reset
  const handleQueryChange = (val: string) => {
    setQuery(val);
  };

  // Lock body scroll when open
  useEffect(() => {
    if (isSearchOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSearchOpen]);

  // All matches as array
  const allMatches = useMemo(
    () => Object.values(matchesMap),
    [matchesMap]
  );

  // Featured (trending) matches
  const trendingMatches = useMemo(() => {
    return featuredIds
      .map((id) => matchesMap[id])
      .filter(Boolean)
      .slice(0, 5);
  }, [featuredIds, matchesMap]);

  // Filtered search results
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    return allMatches.filter((match) => {
      const homeName = match.homeTeam.name.toLowerCase();
      const awayName = match.awayTeam.name.toLowerCase();
      const homeShort = match.homeTeam.shortName.toLowerCase();
      const awayShort = match.awayTeam.shortName.toLowerCase();
      const league = match.leagueName.toLowerCase();

      return (
        homeName.includes(q) ||
        awayName.includes(q) ||
        homeShort.includes(q) ||
        awayShort.includes(q) ||
        league.includes(q)
      );
    });
  }, [query, allMatches]);

  const handleSearch = useCallback(
    (term: string) => {
      handleQueryChange(term);
      if (term.trim()) {
        addRecentSearch(term.trim());
        setRecentSearches(loadRecentSearches());
      }
    },
    []
  );

  const handleRecentClick = useCallback((term: string) => {
    setQuery(term);
    inputRef.current?.focus();
  }, []);

  const handleResultClick = useCallback(() => {
    // Save search term to recent if there's a query
    if (query.trim()) {
      addRecentSearch(query.trim());
    }
    closeSearch();
  }, [query, closeSearch]);

  const clearRecentSearches = useCallback(() => {
    saveRecentSearches([]);
    setRecentSearches([]);
  }, []);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="search-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: ANIMATION_TIMING.normal / 1000 }}
            onClick={closeSearch}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            style={{ zIndex: Z_INDEX.modalBackdrop }}
          />

          {/* Overlay Panel */}
          <motion.div
            key="search-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{
              type: 'spring',
              stiffness: 300,
              damping: 30,
            }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-[420px] flex flex-col
                       bg-[#0F172A] border-l border-white/10 shadow-2xl"
            style={{ zIndex: Z_INDEX.modal }}
          >
            {/* Search Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
              <Search className="w-5 h-5 text-[#94A3B8] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search teams, matches, leagues..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-[#94A3B8] outline-none"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                onClick={closeSearch}
                className="flex items-center justify-center w-8 h-8 rounded-full
                           bg-[#1E293B] border border-white/10
                           hover:border-[#94A3B8] hover:bg-white/10
                           active:bg-[#94A3B8]/20 transition-colors cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              {/* Search Results */}
              {query.trim() ? (
                <>
                  {searchResults.length > 0 ? (
                    <div>
                      <div className="flex items-center justify-between px-1 mb-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                          {searchResults.length} result
                          {searchResults.length !== 1 ? 's' : ''}
                        </h3>
                      </div>
                      <div className="flex flex-col gap-0.5 rounded-lg overflow-hidden border border-white/10">
                        {searchResults.map((match) => (
                          <MatchResultItem
                            key={match.id}
                            match={match}
                            onClick={handleResultClick}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <Search className="w-10 h-10 text-white/10 mb-3" />
                      <p className="text-sm text-[#94A3B8]">
                        No results for &ldquo;{query.trim()}&rdquo;
                      </p>
                      <p className="text-xs text-[#94A3B8]/60 mt-1">
                        Try different keywords or check spelling
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Recent Searches */}
                  {recentSearches.length > 0 && (
                    <div className="mb-6">
                      <div className="flex items-center justify-between px-1 mb-2">
                        <SectionHeader icon={Clock} title="Recent Searches" />
                        <button
                          onClick={clearRecentSearches}
                          className="text-[11px] text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                        >
                          Clear all
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentSearches.map((term) => (
                          <RecentSearchChip
                            key={term}
                            term={term}
                            onClick={() => handleRecentClick(term)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trending Matches */}
                  {trendingMatches.length > 0 && (
                    <div>
                      <SectionHeader icon={TrendingUp} title="Trending" />
                      <div className="flex flex-col gap-0.5 rounded-lg overflow-hidden border border-white/10">
                        {trendingMatches.map((match) => (
                          <MatchResultItem
                            key={match.id}
                            match={match}
                            onClick={handleResultClick}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty state when no recent and no trending */}
                  {recentSearches.length === 0 &&
                    trendingMatches.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-16 text-center">
                        <Search className="w-10 h-10 text-white/10 mb-3" />
                        <p className="text-sm text-[#94A3B8]">
                          Search for teams, matches, or leagues
                        </p>
                        <p className="text-xs text-[#94A3B8]/60 mt-1">
                          Your recent searches will appear here
                        </p>
                      </div>
                    )}
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
