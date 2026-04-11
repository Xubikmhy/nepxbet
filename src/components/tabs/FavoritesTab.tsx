'use client';

import { useEffect, useMemo, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, RefreshCw, ChevronRight, Trophy, CircleDot } from 'lucide-react';
import { useFavoritesStore } from '@/store/useFavoritesStore';
import { useMatchStore } from '@/store/useMatchStore';
import { useUIStore } from '@/store/useUIStore';
import MatchCard from '@/components/betting/MatchCard';
import LeagueHeader from '@/components/sports/LeagueHeader';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';
import type { Match } from '@/types';

// ─── Group matches by sport ────────────────────────────────────────────────────

const SPORT_META: Record<string, { label: string; icon: string }> = {
  football: { label: 'Football', icon: '⚽' },
  cricket: { label: 'Cricket', icon: '🏏' },
  basketball: { label: 'Basketball', icon: '🏀' },
  tennis: { label: 'Tennis', icon: '🎾' },
  hockey: { label: 'Hockey', icon: '🏒' },
  volleyball: { label: 'Volleyball', icon: '🏐' },
  esports: { label: 'Esports', icon: '🎮' },
  baseball: { label: 'Baseball', icon: '⚾' },
  boxing: { label: 'Boxing', icon: '🥊' },
  mma: { label: 'MMA', icon: '🥊' },
  rugby: { label: 'Rugby', icon: '🏉' },
  golf: { label: 'Golf', icon: '⛳' },
  darts: { label: 'Darts', icon: '🎯' },
  cycling: { label: 'Cycling', icon: '🚴' },
  virtuals: { label: 'Virtuals', icon: '🕹️' },
};

function groupBySport(matches: Match[]): Record<string, Match[]> {
  const groups: Record<string, Match[]> = {};
  for (const match of matches) {
    if (!groups[match.sportId]) groups[match.sportId] = [];
    groups[match.sportId].push(match);
  }
  return groups;
}

// ─── Animation Variants ────────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...SPRING_CONFIGS.gentle },
  },
};

// ─── Favorite Sport Button ─────────────────────────────────────────────────────

function FavoriteSportButton({
  sportId,
  count,
  onToggle,
  isFavorite,
}: {
  sportId: string;
  count: number;
  onToggle: (id: string) => void;
  isFavorite: boolean;
}) {
  const meta = SPORT_META[sportId] ?? { label: sportId, icon: '🏅' };

  return (
    <motion.button
      variants={cardVariants}
      whileTap={{ scale: 0.95 }}
      onClick={() => onToggle(sportId)}
      className={`
        relative flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 cursor-pointer
        ${isFavorite
          ? 'bg-[#FF4444]/10 border-[#FF4444]/30'
          : 'bg-[#1E293B] border-white/5 hover:border-white/10'
        }
      `}
    >
      <span className="text-lg">{meta.icon}</span>
      <span className={`text-xs font-medium ${isFavorite ? 'text-[#FF4444]' : 'text-[#94A3B8]'}`}>
        {meta.label}
      </span>
      <span className="text-[10px] font-bold text-[#64748B] bg-white/5 px-1.5 py-0.5 rounded-full tabular-nums">
        {count}
      </span>
      {isFavorite && (
        <Heart className="w-3 h-3 text-[#FF4444] fill-[#FF4444] ml-auto" />
      )}
    </motion.button>
  );
}

// ─── FavoritesTab Component ────────────────────────────────────────────────────

export default function FavoritesTab() {
  const hydrate = useFavoritesStore((s) => s.hydrate);
  const favoriteMatchIds = useFavoritesStore((s) => s.favoriteMatchIds);
  const favoriteSportIds = useFavoritesStore((s) => s.favoriteSportIds);
  const toggleFavoriteSport = useFavoritesStore((s) => s.toggleFavoriteSport);
  const isFavoriteSport = useFavoritesStore((s) => s.isFavoriteSport);
  const matchesMap = useMatchStore((s) => s.matches);
  const setActiveSport = useUIStore((s) => s.setActiveSport);

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Hydrate favorites from localStorage on mount
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Derive favorite matches from store (re-creates Set reference for React reactivity)
  const favMatchIdArray = useMemo(() => [...favoriteMatchIds], [favoriteMatchIds]);
  const favSportIdArray = useMemo(() => [...favoriteSportIds], [favoriteSportIds]);

  // Get the actual Match objects for favorited IDs
  const favoriteMatches = useMemo(() => {
    return favMatchIdArray
      .map((id) => matchesMap[id])
      .filter(Boolean) as Match[];
  }, [favMatchIdArray, matchesMap]);

  // Group by sport
  const sportGroups = useMemo(() => groupBySport(favoriteMatches), [favoriteMatches]);

  // Get all unique sport IDs from match store for the sport picker
  const availableSports = useMemo(() => {
    const sportCounts: Record<string, number> = {};
    for (const match of Object.values(matchesMap)) {
      sportCounts[match.sportId] = (sportCounts[match.sportId] ?? 0) + 1;
    }
    return sportCounts;
  }, [matchesMap]);

  // Pull-to-refresh simulation
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    hydrate(); // Re-read from localStorage
    setTimeout(() => setIsRefreshing(false), 800);
  }, [hydrate]);

  const hasFavoriteMatches = favoriteMatches.length > 0;
  const hasFavoriteSports = favSportIdArray.length > 0;
  const hasContent = hasFavoriteMatches || hasFavoriteSports;

  return (
    <div className="flex flex-col gap-6 px-4 py-2">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-[#FF4444] fill-[#FF4444]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">Favorites</h2>
        </div>
        <motion.button
          whileTap={{ scale: 0.9, rotate: 180 }}
          onClick={handleRefresh}
          className="flex items-center gap-1 text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 transition-transform ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </motion.button>
      </div>

      {/* Favorite Sports Quick Access */}
      {hasFavoriteSports && (
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col gap-2"
        >
          <h3 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Favorite Sports</h3>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {favSportIdArray.map((sportId) => (
              <FavoriteSportButton
                key={sportId}
                sportId={sportId}
                count={availableSports[sportId] ?? 0}
                onToggle={toggleFavoriteSport}
                isFavorite={true}
              />
            ))}
          </div>
        </motion.section>
      )}

      {/* Empty State */}
      {!hasContent && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_CONFIGS.gentle, delay: 0.1 }}
          className="flex flex-col items-center justify-center py-16 text-center"
        >
          <div className="relative mb-4">
            <div className="w-16 h-16 rounded-full bg-[#FF4444]/10 flex items-center justify-center">
              <Heart className="w-8 h-8 text-[#FF4444]" />
            </div>
            <motion.span
              className="absolute -top-1 -right-1 text-xl"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            >
              ❤️
            </motion.span>
          </div>
          <h3 className="text-base font-bold text-white mb-2">No favorites yet</h3>
          <p className="text-sm text-[#94A3B8] max-w-[240px]">
            Tap the <Heart className="w-3 h-3 text-[#FF4444] fill-[#FF4444] inline" /> on any match to add it here.
          </p>
        </motion.div>
      )}

      {/* Favorite Matches Grouped by Sport */}
      <AnimatePresence mode="wait">
        {hasFavoriteMatches && (
          <motion.div
            key="fav-matches"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-4"
          >
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Favorite Matches</h3>
              <span className="text-[10px] font-bold text-[#FF4444] bg-[#FF4444]/10 px-2 py-0.5 rounded-full tabular-nums">
                {favoriteMatches.length}
              </span>
            </div>

            {Object.entries(sportGroups).map(([sportId, sportMatches]) => {
              const meta = SPORT_META[sportId] ?? { label: sportId, icon: '🏅' };
              return (
                <div key={sportId} className="flex flex-col gap-2">
                  {/* Sport Header */}
                  <button
                    onClick={() => {
                      setActiveSport(sportId);
                    }}
                    className="flex items-center gap-2 group cursor-pointer"
                  >
                    <span className="text-base">{meta.icon}</span>
                    <span className="text-sm font-bold text-white">{meta.label}</span>
                    <span className="text-[10px] font-semibold text-[#94A3B8] bg-white/5 px-2 py-0.5 rounded-full tabular-nums">
                      {sportMatches.length}
                    </span>
                    <ChevronRight className="w-3 h-3 text-[#64748B] group-hover:text-white transition-colors ml-auto" />
                  </button>

                  {/* Matches */}
                  <div className="flex flex-col gap-2">
                    {sportMatches.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sport suggestions when only matches are favorited (show unfollowed sports) */}
      {!hasFavoriteSports && hasFavoriteMatches && (
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col gap-2"
        >
          <h3 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Quick Add Sports</h3>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {Object.entries(availableSports)
              .filter(([id]) => !isFavoriteSport(id))
              .slice(0, 6)
              .map(([sportId, count]) => (
                <FavoriteSportButton
                  key={sportId}
                  sportId={sportId}
                  count={count}
                  onToggle={toggleFavoriteSport}
                  isFavorite={false}
                />
              ))}
          </div>
        </motion.section>
      )}
    </div>
  );
}
