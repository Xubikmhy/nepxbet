'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';

// ─── Seeded PRNG (mulberry32) for deterministic hydration-safe values ─────────

function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Constants ──────────────────────────────────────────────────────────────

const USERNAMES = [
  'Rahul_K',
  'Priya_M',
  'Vikram_P',
  'Sneha_R',
  'Amit_S',
  'Anjali_D',
  'Rajesh_G',
  'Meera_T',
  'Deepika_V',
  'Arjun_B',
];

const GAMES = [
  'Crash 4.2x',
  'Dice Over 65',
  'Mines 3💣',
  'Aviator 8.1x',
  'Plinko High',
];

const AVATAR_COLORS = ['#1C6FBF', '#22C55E', '#FFB800', '#A855F7', '#F97316', '#EC4899'];

const CARD_VARIANTS = {
  hidden: { opacity: 0, x: 20 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.08, duration: 0.35, ease: 'easeOut' as const },
  }),
};

// ─── Helpers (deterministic) ────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return amount.toLocaleString('en-IN');
}

interface Winner {
  username: string;
  game: string;
  winAmount: number;
  avatarColor: string;
}

function generateWinners(count: number, seed: number): Winner[] {
  const rand = seededRandom(seed);
  const winners: Winner[] = [];
  const usedIndices = new Set<number>();

  for (let i = 0; i < count; i++) {
    let nameIdx: number;
    do {
      nameIdx = Math.floor(rand() * USERNAMES.length);
    } while (usedIndices.has(nameIdx) && usedIndices.size < USERNAMES.length);
    usedIndices.add(nameIdx);

    // Deterministic win amount: random between 500 and 50000, rounded to nice numbers
    const raw = rand() * 49500 + 500;
    const winAmount = Math.round(raw / 100) * 100;

    winners.push({
      username: USERNAMES[nameIdx],
      game: GAMES[Math.floor(rand() * GAMES.length)],
      winAmount,
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
    });
  }

  return winners;
}

// ─── Winner Card ────────────────────────────────────────────────────────────

function WinnerCard({ winner, index }: { winner: Winner; index: number }) {
  const initial = winner.username.charAt(0);

  return (
    <motion.div
      custom={index}
      variants={CARD_VARIANTS}
      initial="hidden"
      animate="visible"
      className="min-w-[180px] snap-start shrink-0 bg-[#1E293B] rounded-xl border border-[#22C55E]/10 p-3"
    >
      {/* Avatar + Username */}
      <div className="flex items-center gap-2.5 mb-2">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
          style={{ backgroundColor: winner.avatarColor }}
        >
          {initial}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white truncate">
            {winner.username}
          </p>
          <p className="text-[10px] text-[#94A3B8] truncate">{winner.game}</p>
        </div>
      </div>

      {/* Win amount */}
      <p className="text-sm font-bold text-[#22C55E] tabular-nums">
        +₹{formatCurrency(winner.winAmount)}
      </p>
    </motion.div>
  );
}

// ─── Section Component ──────────────────────────────────────────────────────

export default function TopWinnersSection() {
  const winners = useMemo(() => generateWinners(5, 12345), []);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Trophy className="w-4 h-4 text-[#FFB800]" />
        <h2 className="text-sm font-bold text-white">🏆 Top Winners</h2>
      </div>

      {/* Horizontal scrolling cards */}
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1 snap-x snap-mandatory">
        {winners.map((winner, i) => (
          <WinnerCard key={winner.username} winner={winner} index={i} />
        ))}
      </div>
    </motion.section>
  );
}
