'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Search,
  Clock,
  TrendingUp,
  Flame,
  Filter,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useMatchStore } from '@/store/useMatchStore';
import { Z_INDEX, ANIMATION_TIMING } from '@/lib/constants';
import { SportId } from '@/types';
import type { Match } from '@/types';
import OddsButton from '@/components/betting/OddsButton';
import ClientTime from '@/components/ui/ClientTime';

// ─── Constants ──────────────────────────────────────────────────────────────

const RECENT_SEARCHES_KEY = 'nepxbet_recent_searches';
const MAX_RECENT_SEARCHES = 8;

type SearchCategory =
  | 'all'
  | 'live'
  | 'upcoming'
  | 'football'
  | 'cricket'
  | 'basketball'
  | 'tennis';

const SEARCH_CATEGORIES: { key: SearchCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'football', label: 'Football' },
  { key: 'cricket', label: 'Cricket' },
  { key: 'basketball', label: 'Basketball' },
  { key: 'tennis', label: 'Tennis' },
];

const MOCK_RECENT_SEARCHES = [
  'Manchester City',
  'Chennai Super Kings',
  'Real Madrid',
  'Los Angeles Lakers',
  'India',
];

const TRENDING_SEARCHES = [
  { name: 'Liverpool', emoji: '🔴' },
  { name: 'Real Madrid', emoji: '⚪' },
  { name: 'CSK', emoji: '🦁' },
  { name: 'Lakers', emoji: '💜' },
  { name: 'India', emoji: '🇮🇳' },
  { name: 'Barcelona', emoji: '🔵' },
  { name: 'Man City', emoji: '🩵' },
  { name: 'Mumbai Indians', emoji: '💙' },
];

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

function removeRecentSearch(term: string) {
  const current = loadRecentSearches().filter(
    (s) => s.toLowerCase() !== term.toLowerCase()
  );
  saveRecentSearches(current);
}

function matchStatusBadge(match: Match) {
  switch (match.status) {
    case 'live':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-red-500/20 text-red-400">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          {match.liveData?.minute ? `${match.liveData.minute}'` : 'LIVE'}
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

const formatStartTime = (iso: string): string => {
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
};

// ─── Trending Match Row ────────────────────────────────────────────────────

function TrendingMatchRow({
  match,
  onClick,
}: {
  match: Match;
  onClick: () => void;
}) {
  const primaryMarket = match.markets.find(
    (m) => m.type === '1x2' || m.type === 'h2h'
  );
  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;

  return (
    <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-[#1E293B]/60 hover:bg-white/5 transition-colors cursor-pointer group">
      {/* Fire icon */}
      <Flame className="w-4 h-4 text-[#FFB800] shrink-0" />

      {/* Match info */}
      <div className="flex-1 min-w-0" onClick={onClick}>
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-sm font-medium text-white truncate">
            {match.homeTeam.shortName}
          </span>
          <span className="text-[10px] text-[#94A3B8]">vs</span>
          <span className="text-sm font-medium text-white truncate">
            {match.awayTeam.shortName}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {matchStatusBadge(match)}
          <span className="text-[10px] text-[#94A3B8] truncate">
            {match.leagueName}
          </span>
        </div>
      </div>

      {/* Inline odds */}
      {primaryMarket && (
        <div className="flex items-center gap-1.5 shrink-0">
          {primaryMarket.outcomes.slice(0, 3).map((outcome) => (
            <OddsButton
              key={outcome.id}
              outcome={outcome}
              matchId={match.id}
              matchName={matchName}
              marketName={primaryMarket.displayName}
              compact
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Search Result Item with Odds ──────────────────────────────────────────

function MatchResultItem({
  match,
  onClick,
}: {
  match: Match;
  onClick: () => void;
}) {
  const primaryMarket = match.markets.find(
    (m) => m.type === '1x2' || m.type === 'h2h'
  );
  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;
  const fmtTime = useMemo(() => (iso: string) => formatStartTime(iso), []);

  return (
    <div className="flex items-start gap-3 px-3 py-3 rounded-lg
                     hover:bg-white/5 active:bg-white/[0.07]
                     transition-colors text-left cursor-pointer group border-b border-white/5 last:border-b-0">
      {/* Status / Score / Time */}
      <div className="flex flex-col items-center gap-1 shrink-0 w-14 pt-0.5">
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
            <ClientTime iso={match.startTime} formatter={fmtTime} />
          </span>
        )}
      </div>

      {/* Teams + League */}
      <div className="flex-1 min-w-0 pt-0.5" onClick={onClick}>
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

      {/* Inline Odds Buttons */}
      {primaryMarket && (
        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
          {primaryMarket.outcomes.slice(0, 3).map((outcome) => (
            <OddsButton
              key={outcome.id}
              outcome={outcome}
              matchId={match.id}
              matchName={matchName}
              marketName={primaryMarket.displayName}
              compact
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Recent Search Item ────────────────────────────────────────────────────

function RecentSearchItem({
  term,
  onClick,
  onRemove,
}: {
  term: string;
  onClick: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group">
      <Clock className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
      <button
        onClick={onClick}
        className="flex-1 text-sm text-white text-left truncate cursor-pointer hover:text-[#1C6FBF] transition-colors"
      >
        {term}
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="flex items-center justify-center w-5 h-5 rounded-full
                   opacity-0 group-hover:opacity-100
                   hover:bg-white/10 transition-all cursor-pointer shrink-0"
        aria-label={`Remove ${term}`}
      >
        <X className="w-3 h-3 text-[#94A3B8]" />
      </button>
    </div>
  );
}

// ─── Section Header ────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  title,
  action,
}: {
  icon: typeof Clock;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-1 mb-2">
      <div className="flex items-center gap-2">
        <Icon className="w-3.5 h-3.5 text-[#1C6FBF]" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
          {title}
        </h3>
      </div>
      {action}
    </div>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────

function EmptyState({ query }: { query?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#1E293B] flex items-center justify-center mb-4">
        <Search className="w-7 h-7 text-[#94A3B8]/40" />
      </div>
      <p className="text-sm font-medium text-[#94A3B8] mb-1">
        {query ? `No results for "${query}"` : 'Search for teams, matches, or leagues'}
      </p>
      <p className="text-xs text-[#94A3B8]/60 max-w-[240px]">
        {query
          ? 'Try different keywords, check spelling, or browse by category'
          : 'Your recent searches and trending matches will appear here'}
      </p>
    </div>
  );
}

// ─── Inner Search Panel (re-mounts on each open, resetting all state) ──────

function SearchPanel() {
  const closeSearch = useUIStore((s) => s.closeSearch);
  const matchesMap = useMatchStore((s) => s.matches);
  const featuredIds = useMatchStore((s) => s.featuredMatchIds);
  const liveMatchIds = useMatchStore((s) => s.liveMatchIds);

  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<SearchCategory>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    loadRecentSearches().length > 0
      ? loadRecentSearches()
      : MOCK_RECENT_SEARCHES
  );
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, ANIMATION_TIMING.normal + 50);
    return () => clearTimeout(timer);
  }, []);

  // Lock body scroll when mounted
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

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
      .slice(0, 4);
  }, [featuredIds, matchesMap]);

  // Category filter for non-query browsing
  const categoryFilteredMatches = useMemo(() => {
    switch (activeCategory) {
      case 'live':
        return allMatches.filter((m) => m.status === 'live');
      case 'upcoming':
        return allMatches.filter((m) => m.status === 'upcoming');
      case 'football':
        return allMatches.filter((m) => m.sportId === SportId.Football);
      case 'cricket':
        return allMatches.filter((m) => m.sportId === SportId.Cricket);
      case 'basketball':
        return allMatches.filter((m) => m.sportId === SportId.Basketball);
      case 'tennis':
        return allMatches.filter((m) => m.sportId === SportId.Tennis);
      default:
        return allMatches;
    }
  }, [allMatches, activeCategory]);

  // Filtered search results with category + query
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = activeCategory === 'all' ? allMatches : categoryFilteredMatches;

    if (!q) return [];

    return base.filter((match) => {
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
  }, [query, allMatches, categoryFilteredMatches, activeCategory]);

  // Group search results by league
  const groupedResults = useMemo(() => {
    const groups: Record<string, Match[]> = {};
    for (const match of searchResults) {
      if (!groups[match.leagueName]) {
        groups[match.leagueName] = [];
      }
      groups[match.leagueName].push(match);
    }
    return groups;
  }, [searchResults]);

  const handleSearch = useCallback(
    (term: string) => {
      setQuery(term);
      if (term.trim()) {
        addRecentSearch(term.trim());
        setRecentSearches(loadRecentSearches());
      }
    },
    []
  );

  const handleClear = useCallback(() => {
    setQuery('');
    inputRef.current?.focus();
  }, []);

  const handleRecentClick = useCallback((term: string) => {
    setQuery(term);
    setActiveCategory('all');
    inputRef.current?.focus();
  }, []);

  const handleTrendingSearchClick = useCallback((name: string) => {
    setQuery(name);
    setActiveCategory('all');
    addRecentSearch(name);
    setRecentSearches(loadRecentSearches());
    inputRef.current?.focus();
  }, []);

  const handleRemoveRecent = useCallback((term: string) => {
    removeRecentSearch(term);
    setRecentSearches((prev) => prev.filter((s) => s.toLowerCase() !== term.toLowerCase()));
  }, []);

  const handleResultClick = useCallback((matchId: string) => {
    if (query.trim()) {
      addRecentSearch(query.trim());
    }
    // Open match detail
    useUIStore.getState().openMatchDetail(matchId);
    closeSearch();
  }, [query, closeSearch]);

  const handleTrendingClick = useCallback((matchId: string) => {
    closeSearch();
    useUIStore.getState().openMatchDetail(matchId);
  }, [closeSearch]);

  const clearRecentSearches = useCallback(() => {
    saveRecentSearches([]);
    setRecentSearches([]);
  }, []);

  // Show results when typing, otherwise show default content
  const isTyping = query.trim().length > 0;

  // Autocomplete suggestions: extract unique team names and league names matching query
  const autocompleteSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return { teams: [], leagues: [] };

    const teamSet = new Set<string>();
    const leagueSet = new Set<string>();

    for (const match of allMatches) {
      if (match.homeTeam.name.toLowerCase().includes(q)) teamSet.add(match.homeTeam.name);
      if (match.awayTeam.name.toLowerCase().includes(q)) teamSet.add(match.awayTeam.name);
      if (match.homeTeam.shortName.toLowerCase().includes(q) && match.homeTeam.shortName.length > 2) teamSet.add(match.homeTeam.shortName);
      if (match.awayTeam.shortName.toLowerCase().includes(q) && match.awayTeam.shortName.length > 2) teamSet.add(match.awayTeam.shortName);
      if (match.leagueName.toLowerCase().includes(q)) leagueSet.add(match.leagueName);
    }

    return {
      teams: Array.from(teamSet).slice(0, 5),
      leagues: Array.from(leagueSet).slice(0, 3),
    };
  }, [query, allMatches]);

  const hasSuggestions = autocompleteSuggestions.teams.length > 0 || autocompleteSuggestions.leagues.length > 0;

  return (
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
      className="fixed top-0 right-0 bottom-0 w-full max-w-[480px] flex flex-col
                 bg-[#0F172A] border-l border-white/10 shadow-2xl"
      style={{ zIndex: Z_INDEX.modal }}
    >
      {/* Search Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
        {/* Animated search icon */}
        <motion.div
          animate={{
            scale: isFocused ? 1.15 : 1,
            rotate: isFocused ? 10 : 0,
          }}
          transition={{
            type: 'spring',
            stiffness: 400,
            damping: 20,
          }}
        >
          <Search
            className={`w-5 h-5 shrink-0 transition-colors duration-200 ${
              isFocused ? 'text-[#1C6FBF]' : 'text-[#94A3B8]'
            }`}
          />
        </motion.div>
        <div className="flex-1 relative">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Search teams, matches, leagues..."
            className="w-full bg-[#1E293B] text-sm text-white placeholder:text-[#64748B] outline-none
                       px-3 py-2 rounded-lg border border-transparent
                       transition-all duration-200
                       focus:border-[#1C6FBF]/50 focus:shadow-[0_0_0_3px_rgba(28,111,191,0.15)]"
            autoComplete="off"
            spellCheck={false}
          />
          {/* Clear button */}
          <AnimatePresence>
            {query.length > 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ duration: 0.15 }}
                onClick={handleClear}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center
                           w-5 h-5 rounded-full bg-[#334155] hover:bg-[#475569]
                           transition-colors cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3 h-3 text-[#94A3B8]" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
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

      {/* Search Categories Bar */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 overflow-x-auto no-scrollbar">
        <Filter className="w-3.5 h-3.5 text-[#94A3B8] shrink-0 mr-1" />
        {SEARCH_CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`
              px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap
              transition-colors cursor-pointer shrink-0
              ${
                activeCategory === cat.key
                  ? 'bg-[#1C6FBF] text-white'
                  : 'bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#334155]'
              }
            `}
          >
            {cat.key === 'live' && liveMatchIds.length > 0 && (
              <span className="inline-flex items-center gap-1">
                {cat.label}
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              </span>
            )}
            {cat.key !== 'live' && cat.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {isTyping ? (
          <>
            {/* Autocomplete Suggestion Chips */}
            {hasSuggestions && (
              <div className="mb-4 space-y-2">
                {autocompleteSuggestions.teams.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5 px-1">Teams</p>
                    <div className="flex flex-wrap gap-1.5">
                      {autocompleteSuggestions.teams.map((team) => (
                        <button
                          key={team}
                          onClick={() => { setQuery(team); addRecentSearch(team); inputRef.current?.focus(); }}
                          className="px-3 py-1.5 rounded-full text-xs font-medium
                                     bg-[#1E293B] text-[#94A3B8] border border-white/5
                                     hover:bg-[#1C6FBF]/20 hover:text-white hover:border-[#1C6FBF]/30
                                     active:scale-[0.95] transition-all cursor-pointer btn-press"
                        >
                          <span className="text-[#1C6FBF] mr-1">⚽</span>{team}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {autocompleteSuggestions.leagues.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5 px-1">Leagues</p>
                    <div className="flex flex-wrap gap-1.5">
                      {autocompleteSuggestions.leagues.map((league) => (
                        <button
                          key={league}
                          onClick={() => { setQuery(league); addRecentSearch(league); inputRef.current?.focus(); }}
                          className="px-3 py-1.5 rounded-full text-xs font-medium
                                     bg-[#FFB800]/10 text-[#FFB800] border border-[#FFB800]/20
                                     hover:bg-[#FFB800]/20 hover:border-[#FFB800]/30
                                     active:scale-[0.95] transition-all cursor-pointer btn-press"
                        >
                          <span className="mr-1">🏆</span>{league}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Search Results */}
            {searchResults.length > 0 ? (
              <div>
                <div className="flex items-center justify-between px-1 mb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    {searchResults.length} result
                    {searchResults.length !== 1 ? 's' : ''}
                    {activeCategory !== 'all' && (
                      <span className="text-[#1C6FBF] ml-1.5 normal-case">
                        in {SEARCH_CATEGORIES.find((c) => c.key === activeCategory)?.label}
                      </span>
                    )}
                  </h3>
                </div>
                <div className="flex flex-col gap-2 rounded-lg overflow-hidden border border-white/10">
                  {Object.entries(groupedResults).map(
                    ([leagueName, matches]) => (
                      <div key={leagueName}>
                        {/* League Group Header */}
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1E293B]/60 border-b border-white/5">
                          <div className="w-1.5 h-1.5 rounded-full bg-[#1C6FBF]" />
                          <span className="text-[11px] font-medium text-[#94A3B8]">
                            {leagueName}
                          </span>
                          <span className="text-[10px] text-[#94A3B8]/60">
                            ({matches.length})
                          </span>
                        </div>
                        {matches.map((match) => (
                          <MatchResultItem
                            key={match.id}
                            match={match}
                            onClick={() => handleResultClick(match.id)}
                          />
                        ))}
                      </div>
                    )
                  )}
                </div>
              </div>
            ) : (
              <EmptyState query={query.trim()} />
            )}
          </>
        ) : (
          <>
            {/* Trending Searches - Popular team names */}
            <div className="mb-6">
              <SectionHeader
                icon={Flame}
                title="Trending Searches"
                action={
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#FFB800] font-medium">
                    Popular
                  </span>
                }
              />
              <div className="flex flex-wrap gap-2">
                {TRENDING_SEARCHES.map((item) => (
                  <button
                    key={item.name}
                    onClick={() => handleTrendingSearchClick(item.name)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
                               bg-[#1E293B] text-[#94A3B8] border border-white/5
                               hover:bg-[#FFB800]/10 hover:text-[#FFB800] hover:border-[#FFB800]/20
                               active:scale-[0.95] transition-all cursor-pointer"
                  >
                    <span>{item.emoji}</span>
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div className="mb-6">
                <SectionHeader
                  icon={Clock}
                  title="Recent Searches"
                  action={
                    <button
                      onClick={clearRecentSearches}
                      className="text-[11px] text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                    >
                      Clear all
                    </button>
                  }
                />
                <div className="flex flex-col gap-0.5 rounded-lg border border-white/10 overflow-hidden">
                  {recentSearches.slice(0, 5).map((term) => (
                    <RecentSearchItem
                      key={term}
                      term={term}
                      onClick={() => handleRecentClick(term)}
                      onRemove={() => handleRemoveRecent(term)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Trending Matches */}
            {trendingMatches.length > 0 && (
              <div>
                <SectionHeader
                  icon={TrendingUp}
                  title="Trending Matches"
                  action={
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#FFB800] font-medium">
                      <Flame className="w-3 h-3" />
                      Hot
                    </span>
                  }
                />
                <div className="flex flex-col gap-2">
                  {trendingMatches.map((match) => (
                    <TrendingMatchRow
                      key={match.id}
                      match={match}
                      onClick={() => handleTrendingClick(match.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Empty state when no recent and no trending */}
            {recentSearches.length === 0 &&
              trendingMatches.length === 0 && (
                <EmptyState />
              )}
          </>
        )}
      </div>
    </motion.div>
  );
}

// ─── Search Overlay ────────────────────────────────────────────────────────

export default function SearchOverlay() {
  const isSearchOpen = useUIStore((s) => s.isSearchOpen);
  const closeSearch = useUIStore((s) => s.closeSearch);

  // Track open generation so inner panel re-mounts fresh each time.
  // We increment via a micro-task callback so it's not synchronous within render.
  const openCounterRef = useRef(0);
  const [panelKey, setPanelKey] = useState(0);

  useEffect(() => {
    if (isSearchOpen) {
      // Use micro-task to avoid synchronous setState in effect
      const id = requestAnimationFrame(() => {
        openCounterRef.current += 1;
        setPanelKey(openCounterRef.current);
      });
      return () => cancelAnimationFrame(id);
    }
  }, [isSearchOpen]);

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
            className="fixed inset-0 bg-black/60 backdrop-blur-md"
            style={{ zIndex: Z_INDEX.modalBackdrop }}
          />

          {/* Panel — re-mounts on each open via key */}
          <SearchPanel key={panelKey} />
        </>
      )}
    </AnimatePresence>
  );
}
