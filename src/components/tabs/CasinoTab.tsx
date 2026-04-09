'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Gamepad2, Flame, Sparkles, Tv, Table2, Rocket } from 'lucide-react';
import { casinoGames } from '@/lib/mockData';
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

// ─── Game Card Component ────────────────────────────────────────────────────

function GameCard({ game, index }: { game: CasinoGame; index: number }) {
  const gradient = getGameGradient(game);
  const icon = getGameIcon(game);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      className="rounded-xl overflow-hidden bg-[#161B22] border border-white/5 cursor-pointer
                 hover:border-white/10 transition-colors duration-200"
      whileTap={{ scale: 0.97 }}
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
            <span className="bg-[#FFB800] text-black text-[10px] font-bold px-1.5 py-0.5 rounded">
              HOT
            </span>
          )}
          {game.isNew && (
            <span className="bg-[#1C6FBF] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
              NEW
            </span>
          )}
        </div>
      </div>

      {/* Game Info */}
      <div className="p-3">
        <p className="text-sm font-semibold text-white truncate">{game.name}</p>
        <p className="text-[10px] text-[#6E7681] mt-0.5">{game.provider}</p>
      </div>
    </motion.div>
  );
}

// ─── Casino Tab Component ───────────────────────────────────────────────────

export default function CasinoTab() {
  const [activeCategory, setActiveCategory] = useState<GameCategory>('all');

  const filteredGames = useMemo(() => {
    if (activeCategory === 'all') return casinoGames;
    return casinoGames.filter((g) => g.category === activeCategory);
  }, [activeCategory]);

  return (
    <div className="flex flex-col gap-4">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <Gamepad2 className="w-5 h-5 text-[#1C6FBF]" />
        <h2 className="text-lg font-bold text-white">Casino</h2>
      </div>

      {/* Category Filters */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold
                       whitespace-nowrap transition-colors duration-200 shrink-0 cursor-pointer
                       ${activeCategory === cat.id
                         ? 'bg-[#1C6FBF] text-white'
                         : 'bg-[#161B22] text-[#8B949E] hover:text-white'
                       }`}
          >
            {cat.icon}
            {cat.label}
          </button>
        ))}
      </div>

      {/* Game Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {filteredGames.map((game, i) => (
          <GameCard key={game.id} game={game} index={i} />
        ))}
      </div>

      {filteredGames.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Gamepad2 className="w-10 h-10 text-[#6E7681] mb-3" />
          <p className="text-sm text-[#8B949E]">No games found in this category</p>
        </div>
      )}
    </div>
  );
}
