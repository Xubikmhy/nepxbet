'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gamepad2, Flame, Sparkles, Tv, Table2, Rocket, Search, Star, Play, Trophy, Clock, History, ChevronRight, Sparkle, Eye } from 'lucide-react';
import { casinoGames } from '@/lib/mockData';
import { useUIStore } from '@/store/useUIStore';
import type { CasinoGame } from '@/types';

// ─── Category Types ─────────────────────────────────────────────────────────

type GameCategory = 'all' | 'slots' | 'live' | 'table' | 'crash';

interface CategoryOption {
  id: GameCategory;
  label: string;
  icon: React.ReactNode;
}

const categories: CategoryOption[] = [
  { id: 'all', label: 'All', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'slots', label: 'Slots', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'live', label: 'Live Casino', icon: <Tv className="w-3.5 h-3.5" /> },
  { id: 'table', label: 'Table Games', icon: <Table2 className="w-3.5 h-3.5" /> },
  { id: 'crash', label: 'Crash Games', icon: <Rocket className="w-3.5 h-3.5" /> },
];

// ─── Game Providers ────────────────────────────────────────────────────────

const GAME_PROVIDERS = [
  { name: 'Evolution', color: '#E2001A', bg: 'rgba(226,0,26,0.15)', border: 'rgba(226,0,26,0.3)' },
  { name: 'Pragmatic Play', color: '#1A8CD8', bg: 'rgba(26,140,216,0.15)', border: 'rgba(26,140,216,0.3)' },
  { name: 'NetEnt', color: '#7B2FF7', bg: 'rgba(123,47,247,0.15)', border: 'rgba(123,47,247,0.3)' },
  { name: 'Red Tiger', color: '#C62828', bg: 'rgba(198,40,40,0.15)', border: 'rgba(198,40,40,0.3)' },
  { name: "Play'n GO", color: '#00A651', bg: 'rgba(0,166,81,0.15)', border: 'rgba(0,166,81,0.3)' },
  { name: 'Microgaming', color: '#FF6B00', bg: 'rgba(255,107,0,0.15)', border: 'rgba(255,107,0,0.3)' },
  { name: 'PG Soft', color: '#E91E90', bg: 'rgba(233,30,144,0.15)', border: 'rgba(233,30,144,0.3)' },
  { name: 'Spribe', color: '#FF6B00', bg: 'rgba(255,107,0,0.15)', border: 'rgba(255,107,0,0.3)' },
];

function ProvidersSection({
  activeProvider,
  onSelectProvider,
}: {
  activeProvider: string | null;
  onSelectProvider: (name: string | null) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3 px-1">
        <span className="text-sm font-bold text-[#FFB800]">&#9670;</span>
        <h3 className="text-sm font-bold text-white">Providers</h3>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelectProvider(null)}
          className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-[11px] font-semibold transition-all duration-200 cursor-pointer border
            ${activeProvider === null
              ? 'bg-white/10 text-white border-white/20'
              : 'bg-[#1E293B] text-[#94A3B8] border-white/5 hover:text-white hover:border-white/10'
            }`}
        >
          All
        </motion.button>
        {GAME_PROVIDERS.map((provider) => (
          <motion.button
            key={provider.name}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelectProvider(provider.name)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-[11px] font-semibold transition-all duration-200 cursor-pointer border
              ${activeProvider === provider.name
                ? 'text-white border-[#3B9EFF]/50 shadow-[0_0_8px_rgba(59,158,255,0.15)]'
                : 'text-[#94A3B8] border-white/5 hover:text-white hover:border-white/10'
              }`}
            style={activeProvider === provider.name
              ? { backgroundColor: provider.bg, borderColor: provider.border }
              : { backgroundColor: 'rgba(30,41,59,0.8)' }
            }
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: provider.color }}
            />
            <span className="whitespace-nowrap">{provider.name}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

// ─── localStorage helper for recently played games ──────────────────────────

const RECENT_KEY = 'nepxbet_recently_played';
const MAX_RECENT = 8;

interface RecentGameEntry {
  id: string;
  timestamp: number;
}

function getRecentGames(): RecentGameEntry[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function addRecentGameId(gameId: string) {
  try {
    if (typeof window === 'undefined') return;
    const existing = getRecentGames();
    // Remove if already exists (move to front)
    const filtered = existing.filter((entry: RecentGameEntry) => entry.id !== gameId);
    const updated = [{ id: gameId, timestamp: Date.now() }, ...filtered].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {
    // Silently fail
  }
}

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Last played ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Last played ${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `Last played ${days}d ago`;
}

// ─── Mock rating data ───────────────────────────────────────────────

const gameRatings: Record<string, number> = {
  Aviator: 4.5,
  'Crazy Time': 5,
  'Sweet Bonanza': 5,
  'Lightning Roulette': 4.5,
  'Gates of Olympus': 5,
  'Blackjack VIP': 4,
  JetX: 4,
  Starburst: 4.5,
  'Mega Ball': 4,
  'Big Bass Bonanza': 4.5,
  'Speed Baccarat': 4,
  Spaceman: 4.5,
};

// ─── Mock player counts for live games ──────────────────────────────────────

const gamePlayerCount: Record<string, string> = {
  'Crazy Time': '3.2K',
  'Lightning Roulette': '2.8K',
  'Blackjack VIP': '1.5K',
  'Mega Ball': '1.1K',
  'Speed Baccarat': '890',
};

// ─── Game gradient colors based on name ─────────────────────────────────────

function getGameGradient(game: CasinoGame): string {
  const gradients: Record<string, string> = {
    Aviator: 'from-red-900/40 to-[#0D1117]',
    'Crazy Time': 'from-purple-900/40 to-[#0D1117]',
    'Sweet Bonanza': 'from-pink-900/40 to-[#0D1117]',
    'Lightning Roulette': 'from-yellow-900/40 to-[#0D1117]',
    'Gates of Olympus': 'from-blue-900/40 to-[#0D1117]',
    'Blackjack VIP': 'from-emerald-900/40 to-[#0D1117]',
    JetX: 'from-orange-900/40 to-[#0D1117]',
    Starburst: 'from-indigo-900/40 to-[#0D1117]',
    'Mega Ball': 'from-cyan-900/40 to-[#0D1117]',
    'Big Bass Bonanza': 'from-teal-900/40 to-[#0D1117]',
    'Speed Baccarat': 'from-amber-900/40 to-[#0D1117]',
    Spaceman: 'from-violet-900/40 to-[#0D1117]',
  };
  return gradients[game.name] || 'from-slate-800/40 to-[#0D1117]';
}

function getGameIcon(game: CasinoGame): string {
  if (game.isLive) return '🔴';
  if (game.name.includes('Bonanza') || game.name.includes('Starburst')) return '🎰';
  if (game.category === 'crash') return '🚀';
  if (game.category === 'table') return '🃏';
  return '🎮';
}

// ─── Star Rating Component ─────────────────────────────────────────────────

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-2.5 h-2.5 ${
            star <= Math.floor(rating)
              ? 'fill-[#FFB800] text-[#FFB800]'
              : star <= rating
                ? 'fill-[#FFB800]/50 text-[#FFB800]'
                : 'text-white/20'
          }`}
        />
      ))}
    </div>
  );
}

// ─── Jackpot Banner (Live Ticking, Golden Gradient) ──────────────────────────

function formatINR(num: number): string {
  return '₹' + num.toLocaleString('en-IN');
}

function JackpotBanner() {
  const BASE_JACKPOT = 1245678;
  const WIN_THRESHOLD_BASE = 2000000;
  const [jackpotValue, setJackpotValue] = useState(BASE_JACKPOT);
  const [isPulse, setIsPulse] = useState(false);
  const jackpotRef = useRef(BASE_JACKPOT);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function tick() {
      const delay = Math.floor(Math.random() * 5000) + 3000;
      timerRef.current = setTimeout(() => {
        // 5% chance of win threshold
        if (Math.random() < 0.05 && jackpotRef.current > WIN_THRESHOLD_BASE) {
          const wonAmount = jackpotRef.current;
          useUIStore.getState().addToast({
            type: 'success',
            title: `🎉 ${formatINR(wonAmount)} WON!`,
            message: 'Someone just hit the jackpot! A new pool is starting...',
          });
          jackpotRef.current = BASE_JACKPOT;
          setJackpotValue(BASE_JACKPOT);
        } else {
          const increment = Math.floor(Math.random() * 1500) + 500;
          jackpotRef.current += increment;
          setJackpotValue(jackpotRef.current);
          setIsPulse(true);
          setTimeout(() => setIsPulse(false), 300);
        }
        tick();
      }, delay);
    }

    tick();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-xl p-[1px]"
    >
      {/* Pulsing glow effect */}
      <motion.div
        animate={{
          boxShadow: [
            '0 0 15px rgba(255,184,0,0.2), 0 0 30px rgba(255,184,0,0.1)',
            '0 0 25px rgba(255,184,0,0.4), 0 0 50px rgba(255,184,0,0.2)',
            '0 0 15px rgba(255,184,0,0.2), 0 0 30px rgba(255,184,0,0.1)',
          ],
        }}
        transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-xl"
        style={{ background: 'linear-gradient(135deg, #FFB800, #FF8C00, #FFB800)' }}
      />

      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#FFB800]/10 via-[#1E293B] to-[#FFB800]/10 border border-[#FFB800]/20 p-4">
        {/* Animated shimmer background */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            animate={{ x: ['-100%', '200%'] }}
            transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFB800]/10 to-transparent"
          />
        </div>

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-full bg-[#FFB800]/20 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-[#FFB800]" />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-[#FFB800]/80 uppercase tracking-wider">
                Current Jackpot
              </p>
              <motion.p
                key={jackpotValue}
                initial={isPulse ? { scale: 1.08 } : { scale: 1 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                className="text-xl font-bold text-[#FFB800] tabular-nums tracking-tight"
              >
                {formatINR(jackpotValue)}
              </motion.p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <motion.span
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
              className="text-[10px] font-bold bg-[#FFB800] text-black px-2 py-0.5 rounded-full"
            >
              LIVE
            </motion.span>
            <span className="text-[10px] text-[#94A3B8]">Growing every second</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Enhanced Game Card Component ──────────────────────────────────────────

function GameCard({ game, index, onPlay }: { game: CasinoGame; index: number; onPlay: (game: CasinoGame) => void }) {
  const gradient = getGameGradient(game);
  const icon = getGameIcon(game);
  const rtp = game.rtp;
  const rating = gameRatings[game.name] || 4;
  const playerCount = gamePlayerCount[game.name];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      className="group rounded-xl overflow-hidden bg-[#1E293B] border border-white/5 cursor-pointer
                 hover:border-white/10 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-[#1C6FBF]/10"
      whileTap={{ scale: 0.97 }}
      onClick={() => onPlay(game)}
    >
      {/* Thumbnail Area */}
      <div className={`h-32 bg-gradient-to-br ${gradient} flex items-center justify-center relative`}>
        <span className="text-4xl">{icon}</span>
        <span className="text-white/60 text-lg font-bold mt-2 absolute bottom-3 left-1/2 -translate-x-1/2">
          {game.name}
        </span>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex gap-1">
          {game.isLive && (
            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
              LIVE
            </span>
          )}
          {game.isHot && (
            <span className="bg-[#FFB800] text-black text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <Flame className="w-2.5 h-2.5" />
              HOT
            </span>
          )}
          {game.isNew && (
            <span className="bg-[#1C6FBF] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
              NEW
            </span>
          )}
        </div>

        {/* RTP Badge */}
        {rtp && (
          <div className="absolute top-2 right-2">
            <span className="bg-black/60 backdrop-blur-sm text-[#22C55E] text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
              {rtp}% RTP
            </span>
          </div>
        )}

        {/* Player count indicator for live games */}
        {game.isLive && playerCount && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/60 backdrop-blur-sm rounded-full px-1.5 py-0.5">
            <Eye className="w-2.5 h-2.5 text-white/70" />
            <span className="text-[9px] font-medium text-white/80 tabular-nums">{playerCount} playing</span>
          </div>
        )}

        {/* Play Button Overlay on Hover */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-all duration-200">
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-1.5 bg-[#1C6FBF] text-white px-4 py-2 rounded-lg font-bold text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg shadow-[#1C6FBF]/30"
          >
            <Play className="w-3.5 h-3.5" fill="white" />
            PLAY
          </motion.div>
        </div>
      </div>

      {/* Game Info */}
      <div className="p-3">
        <p className="text-sm font-semibold text-white truncate">{game.name}</p>
        <p className="text-[10px] text-[#64748B] mt-0.5">{game.provider}</p>
        <div className="flex items-center justify-between mt-1.5">
          <StarRating rating={rating} />
          {rtp && (
            <span className="text-[10px] font-medium text-[#22C55E] tabular-nums">{rtp}%</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Top Game Card (larger, for horizontal row with TOP badge) ────────────

function TopGameCard({ game, index, onPlay }: { game: CasinoGame; index: number; onPlay: (game: CasinoGame) => void }) {
  const gradient = getGameGradient(game);
  const icon = getGameIcon(game);
  const rtp = game.rtp;
  const rating = gameRatings[game.name] || 4;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.08 }}
      className="shrink-0 w-[160px] rounded-xl overflow-hidden bg-[#1E293B] border border-[#FFB800]/20 cursor-pointer
                 hover:border-[#FFB800]/40 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-[#FFB800]/10 group"
      onClick={() => onPlay(game)}
    >
      {/* Thumbnail Area */}
      <div className={`h-40 bg-gradient-to-br ${gradient} flex items-center justify-center relative`}>
        <span className="text-5xl">{icon}</span>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex gap-1">
          {/* TOP badge */}
          <span className="bg-gradient-to-r from-[#FFB800] to-[#FF8C00] text-black text-[10px] font-black px-2 py-0.5 rounded shadow-sm flex items-center gap-0.5">
            <Trophy className="w-2.5 h-2.5" />
            TOP
          </span>
          {game.isHot && (
            <span className="bg-[#FFB800] text-black text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <Flame className="w-2.5 h-2.5" />
              HOT
            </span>
          )}
          {game.isLive && (
            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
              LIVE
            </span>
          )}
        </div>

        {/* RTP Badge */}
        {rtp && (
          <div className="absolute top-2 right-2">
            <span className="bg-black/60 backdrop-blur-sm text-[#22C55E] text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
              {rtp}% RTP
            </span>
          </div>
        )}

        {/* Play Button Overlay on Hover */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-all duration-200">
          <motion.div
            className="flex items-center gap-1.5 bg-[#FFB800] text-black px-4 py-2 rounded-lg font-bold text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg shadow-[#FFB800]/30"
          >
            <Play className="w-3.5 h-3.5" fill="black" />
            PLAY
          </motion.div>
        </div>
      </div>

      {/* Game Info */}
      <div className="p-3">
        <p className="text-sm font-semibold text-white truncate">{game.name}</p>
        <p className="text-[10px] text-[#FFB800]/80 font-medium mt-0.5">{game.provider}</p>
        <div className="flex items-center justify-between mt-1.5">
          <StarRating rating={rating} />
          <span className="text-[10px] font-medium text-[#22C55E] tabular-nums">{rtp || '—'}%</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Recently Played Card (localStorage-backed with time ago) ──────────────

function RecentlyPlayedCard({ game, timeAgo, onPlay }: { game: CasinoGame; timeAgo: string; onPlay: (game: CasinoGame) => void }) {
  const gradient = getGameGradient(game);
  const icon = getGameIcon(game);
  const rating = gameRatings[game.name] || 4;

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      className="shrink-0 w-[130px] rounded-xl overflow-hidden bg-[#1E293B] border border-white/5 cursor-pointer
                 hover:border-[#1C6FBF]/40 transition-all duration-200 hover:scale-105 group relative"
      whileTap={{ scale: 0.97 }}
      onClick={() => onPlay(game)}
    >
      {/* Thumbnail Area */}
      <div className={`h-24 bg-gradient-to-br ${gradient} flex items-center justify-center relative`}>
        <span className="text-2xl">{icon}</span>

        {/* Play Again overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/50 transition-all duration-200">
          <div className="px-3 py-1.5 rounded-full bg-[#1C6FBF] text-white text-[10px] font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <Play className="w-3 h-3" fill="white" />
            Play Again
          </div>
        </div>
      </div>

      {/* Game Info */}
      <div className="p-2">
        <p className="text-[11px] font-semibold text-white truncate">{game.name}</p>
        <div className="flex items-center gap-1 mt-0.5">
          <Clock className="w-2.5 h-2.5 text-[#64748B] shrink-0" />
          <p className="text-[9px] text-[#64748B] truncate">{timeAgo}</p>
        </div>
        <div className="flex items-center justify-between mt-1">
          <StarRating rating={rating} />
        </div>
      </div>
    </motion.div>
  );
}

// ─── Recently Played Section (localStorage-backed with timestamps) ──────────

function RecentlyPlayedSection({ onPlay }: { onPlay: (game: CasinoGame) => void }) {
  const [recentEntries, setRecentEntries] = useState<RecentGameEntry[]>(() => getRecentGames());

  // Refresh time-ago text every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setRecentEntries(getRecentGames());
    }, 30000);
    // Listen for custom event when games are played
    const handler = () => setRecentEntries(getRecentGames());
    window.addEventListener('nepxbet-recent-played', handler);
    return () => {
      clearInterval(interval);
      window.removeEventListener('nepxbet-recent-played', handler);
    };
  }, []);

  // Build {game, timeAgo} pairs
  const recentGamePairs = useMemo(() => {
    return recentEntries
      .map((entry) => {
        const game = casinoGames.find((g) => g.id === entry.id);
        if (!game) return null;
        return { game, timeAgo: formatTimeAgo(entry.timestamp) };
      })
      .filter((p): p is { game: CasinoGame; timeAgo: string } => p !== null);
  }, [recentEntries]);

  // Only show when there are recently played games
  if (recentGamePairs.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center gap-2 mb-2 px-1">
        <History className="w-4 h-4 text-[#94A3B8]" />
        <h3 className="text-sm font-bold text-white">Recently Played</h3>
        <span className="text-[10px] font-bold text-[#64748B] bg-[#0F172A] px-1.5 py-0.5 rounded-full tabular-nums">
          {recentGamePairs.length}
        </span>
      </div>
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {recentGamePairs.map(({ game, timeAgo }) => (
          <RecentlyPlayedCard key={game.id} game={game} timeAgo={timeAgo} onPlay={onPlay} />
        ))}
      </div>
    </motion.div>
  );
}

// ─── Lucky Wheel Banner Card ──────────────────────────────────────────────

function LuckyWheelBanner({ onPlay }: { onPlay: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      onClick={onPlay}
      className="relative overflow-hidden rounded-xl cursor-pointer group"
      whileTap={{ scale: 0.98 }}
    >
      {/* Gold gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#3B9EFF] via-[#FF9500] to-[#3B9EFF]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />

      {/* Animated shimmer */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ x: ['-100%', '200%'] }}
          transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
          className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      </div>

      {/* Pulsing glow */}
      <div className="absolute -inset-1 rounded-xl opacity-30 group-hover:opacity-50 transition-opacity">
        <div className="absolute inset-0 rounded-xl bg-[#3B9EFF] blur-lg" />
      </div>

      <div className="relative flex items-center justify-between px-4 py-3.5 sm:py-4">
        <div className="flex items-center gap-3">
          {/* Wheel icon */}
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black/20 backdrop-blur-sm flex items-center justify-center border-2 border-black/10 shrink-0"
          >
            <span className="text-2xl sm:text-3xl">🎰</span>
          </motion.div>

          <div>
            <h3 className="text-base sm:text-lg font-black text-black leading-tight">LUCKY WHEEL</h3>
            <p className="text-[10px] sm:text-xs text-black/60 font-medium mt-0.5">
              Spin to win up to <span className="font-bold text-black/80">₹10,000!</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div className="text-right">
            <p className="text-[9px] sm:text-[10px] font-semibold text-black/50 uppercase tracking-wider">
              Jackpot
            </p>
            <motion.p
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
              className="text-xl sm:text-2xl font-black text-black tabular-nums leading-tight"
            >
              ₹10,000
            </motion.p>
          </div>
          <div className="flex items-center gap-1 bg-black text-[#3B9EFF] px-3 py-1 rounded-full group-hover:bg-black/80 transition-colors">
            <span className="text-[10px] sm:text-xs font-bold">Play Now</span>
            <ChevronRight className="w-3 h-3" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── New Games Section ──────────────────────────────────────────────────────

function NewGamesSection({ onPlay }: { onPlay: (game: CasinoGame) => void }) {
  const newGames = useMemo(() => casinoGames.filter((g) => g.isNew), []);

  if (newGames.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center gap-2 mb-2 px-1">
        <Sparkle className="w-4 h-4 text-[#1C6FBF]" />
        <h3 className="text-sm font-bold text-white">New Games</h3>
        <span className="flex items-center gap-1 text-[10px] font-bold text-[#1C6FBF] bg-[#1C6FBF]/10 px-2 py-0.5 rounded-full">
          NEW
        </span>
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {newGames.map((game, i) => (
          <motion.div
            key={game.id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, delay: i * 0.08 }}
            className="shrink-0 w-[130px] rounded-xl overflow-hidden bg-[#1E293B] border border-[#1C6FBF]/20 cursor-pointer
                       hover:border-[#1C6FBF]/40 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-[#1C6FBF]/10 group relative"
            whileTap={{ scale: 0.97 }}
            onClick={() => onPlay(game)}
          >
            <div className={`h-24 bg-gradient-to-br ${getGameGradient(game)} flex items-center justify-center relative`}>
              <span className="text-2xl">{getGameIcon(game)}</span>
              {/* NEW badge */}
              <span className="absolute top-2 left-2 bg-[#1C6FBF] text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 badge-pulse">
                <Sparkle className="w-2.5 h-2.5" />
                NEW
              </span>
              {/* Play overlay */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-all duration-200">
                <div className="px-3 py-1.5 rounded-lg bg-[#1C6FBF] text-white text-[10px] font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg shadow-[#1C6FBF]/30">
                  <Play className="w-3 h-3" fill="white" />
                  PLAY
                </div>
              </div>
            </div>
            <div className="p-2">
              <p className="text-[11px] font-semibold text-white truncate">{game.name}</p>
              <p className="text-[9px] text-[#64748B] mt-0.5">{game.provider}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Casino Tab Component ───────────────────────────────────────────────────

export default function CasinoTab() {
  const [activeCategory, setActiveCategory] = useState<GameCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProvider, setActiveProvider] = useState<string | null>(null);

  const topGames = useMemo(() => casinoGames.filter((g) => g.isHot).slice(0, 5), []);

  const filteredGames = useMemo(() => {
    let games = activeCategory === 'all' ? casinoGames : casinoGames.filter((g) => g.category === activeCategory);
    if (activeProvider) {
      games = games.filter((g) => g.provider === activeProvider);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      games = games.filter(
        (g) =>
          g.name.toLowerCase().includes(query) ||
          g.provider.toLowerCase().includes(query)
      );
    }
    return games;
  }, [activeCategory, searchQuery, activeProvider]);

  const openCasinoGame = useUIStore((s) => s.openCasinoGame);

  const handlePlayGame = (game: CasinoGame) => {
    addRecentGameId(game.id);
    window.dispatchEvent(new CustomEvent('nepxbet-recent-played'));

    // Open playable games directly
    if (game.name === 'Aviator' || game.name === 'JetX' || game.name === 'Spaceman') {
      openCasinoGame('crash');
      return;
    }
    if (game.name === 'Mines') {
      openCasinoGame('mines');
      return;
    }
    if (game.name === 'Plinko') {
      openCasinoGame('plinko');
      return;
    }
    if (game.name === 'Mega Ball' || game.name === 'Speed Baccarat') {
      openCasinoGame('dice');
      return;
    }

    // Other games: show toast placeholder
    useUIStore.getState().addToast({
      type: 'info',
      title: `${game.name}`,
      message: 'This game is coming soon! Try Crash or Dice.',
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <Gamepad2 className="w-5 h-5 text-[#1C6FBF]" />
        <h2 className="text-lg font-bold text-white">Casino</h2>
      </div>

      {/* Jackpot Banner */}
      <JackpotBanner />

      {/* Lucky Wheel Banner */}
      <LuckyWheelBanner onPlay={() => openCasinoGame('lucky-wheel')} />

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search games or providers..."
          className="w-full bg-[#1E293B] border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white
                     placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50 focus:ring-1 focus:ring-[#1C6FBF]/30
                     transition-colors duration-200"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-white transition-colors text-xs cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Recently Played Section (localStorage-backed) */}
      {!searchQuery && !activeProvider && <RecentlyPlayedSection onPlay={handlePlayGame} />}

      {/* Top Games Row */}
      {!searchQuery && !activeProvider && (
        <div>
          <div className="flex items-center gap-2 mb-2 px-1">
            <Trophy className="w-4 h-4 text-[#FFB800]" />
            <h3 className="text-sm font-bold text-white">Top Games</h3>
            <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#FFB800] bg-[#FFB800]/10 px-2 py-0.5 rounded-full">
              <Flame className="w-2.5 h-2.5" />
              TRENDING
            </span>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {topGames.map((game, i) => (
              <TopGameCard key={game.id} game={game} index={i} onPlay={handlePlayGame} />
            ))}
          </div>
        </div>
      )}

      {/* Category Filters with animated underline */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar pb-1 relative">
        <div className="flex gap-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`relative flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold
                         whitespace-nowrap transition-all duration-200 shrink-0 cursor-pointer
                         ${activeCategory === cat.id
                           ? 'bg-[#1C6FBF] text-white shadow-[0_0_10px_rgba(28,111,191,0.3)]'
                           : 'bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#334155]'
                         }`}
            >
              {cat.icon}
              {cat.label}
              {activeCategory === cat.id && (
                <motion.div
                  layoutId="casino-cat-indicator"
                  className="absolute -bottom-1 left-2 right-2 h-[2px] rounded-full bg-white"
                  style={{ boxShadow: '0 0 6px rgba(255,255,255,0.4)' }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Provider Filter Row */}
      {!searchQuery && (
        <ProvidersSection activeProvider={activeProvider} onSelectProvider={setActiveProvider} />
      )}

      {/* New Games Sub-Section */}
      {!searchQuery && !activeProvider && activeCategory === 'all' && (
        <NewGamesSection onPlay={handlePlayGame} />
      )}

      {/* Game Grid */}
      {filteredGames.length > 0 && (
        <div className="flex items-center gap-2 px-1">
          <h3 className="text-sm font-bold text-white">
            {activeProvider
              ? activeProvider
              : activeCategory === 'all'
                ? 'All Games'
                : categories.find((c) => c.id === activeCategory)?.label
            }
          </h3>
          <span className="text-[10px] font-bold text-[#64748B] bg-[#0F172A] px-1.5 py-0.5 rounded-full tabular-nums">
            {filteredGames.length}
          </span>
        </div>
      )}
      {/* Game Grid Cards */}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {filteredGames.map((game, i) => (
          <GameCard key={game.id} game={game} index={i} onPlay={handlePlayGame} />
        ))}
      </div>

      <AnimatePresence>
        {filteredGames.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <Gamepad2 className="w-10 h-10 text-[#64748B] mb-3" />
            <p className="text-sm text-[#94A3B8]">
              {searchQuery
                ? 'No games found for your search'
                : activeProvider
                  ? `No games from ${activeProvider} in this category`
                  : 'No games found in this category'
              }
            </p>
            {(searchQuery || activeProvider) && (
              <button
                onClick={() => { setSearchQuery(''); setActiveProvider(null); }}
                className="mt-2 text-xs text-[#1C6FBF] hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
