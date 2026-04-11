'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, Coins, TrendingUp } from 'lucide-react';
import { allMatches, casinoGames } from '@/lib/mockData';

// ─── Types ──────────────────────────────────────────────────────────────────

type ActivityType = 'win' | 'bet';

interface ActivityItem {
  id: string;
  player: string;
  type: ActivityType;
  game: string;
  amount: number;
  multiplier?: number;
  timestamp: number;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const PLAYER_NAMES = [
  'Rahul_K', 'Priya_M', 'Amit_S', 'Sneha_R', 'Vikram_P',
  'Anjali_D', 'Rajesh_G', 'Meera_T', 'Suresh_N', 'Deepika_V',
  'Arjun_B', 'Kavitha_J', 'Mohit_L', 'Neha_C', 'Sanjay_W',
];

const CASINO_GAME_NAMES = [
  'Aviator', 'Crash', 'Dice', 'Mines', 'Spaceman', 'JetX',
  'Crazy Time', 'Sweet Bonanza', 'Gates of Olympus', 'Lightning Roulette',
  'Blackjack VIP', 'Mega Ball', 'Big Bass Bonanza', 'Starburst',
];

const MAX_VISIBLE_ITEMS = 6;
const ACTIVITY_LIFETIME_MS = 8000;
const MIN_INTERVAL_MS = 3000;
const MAX_INTERVAL_MS = 8000;

// ─── Helpers ────────────────────────────────────────────────────────────────

let idCounter = 0;
function uid(): string {
  return `activity-${Date.now()}-${++idCounter}`;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

// ─── Activity Generator ─────────────────────────────────────────────────────

function generateActivity(): ActivityItem {
  const player = pick(PLAYER_NAMES);
  const isWin = Math.random() > 0.4; // ~60% wins, 40% bets

  if (isWin) {
    const isCasinoWin = Math.random() > 0.3;
    if (isCasinoWin) {
      const game = pick(CASINO_GAME_NAMES);
      const isCrash = ['Aviator', 'Crash', 'Spaceman', 'JetX'].includes(game);
      if (isCrash) {
        const multiplier = (Math.random() * 8 + 1.2).toFixed(1);
        const amount = randomBetween(200, 15000);
        return {
          id: uid(),
          player,
          type: 'win',
          game: `${game} ${multiplier}x`,
          amount,
          multiplier: parseFloat(multiplier),
          timestamp: Date.now(),
        };
      }
      const amount = randomBetween(100, 25000);
      return {
        id: uid(),
        player,
        type: 'win',
        game,
        amount,
        timestamp: Date.now(),
      };
    } else {
      // Sports win
      const match = pick(allMatches);
      const amount = randomBetween(500, 20000);
      return {
        id: uid(),
        player,
        type: 'win',
        game: `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`,
        amount,
        timestamp: Date.now(),
      };
    }
  } else {
    // Bet activity
    const isCasinoBet = Math.random() > 0.5;
    if (isCasinoBet) {
      const game = pick(CASINO_GAME_NAMES);
      const amount = randomBetween(100, 5000);
      return {
        id: uid(),
        player,
        type: 'bet',
        game,
        amount,
        timestamp: Date.now(),
      };
    } else {
      const match = pick(allMatches);
      const amount = randomBetween(100, 10000);
      return {
        id: uid(),
        player,
        type: 'bet',
        game: `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`,
        amount,
        timestamp: Date.now(),
      };
    }
  }
}

// ─── Single Activity Row ────────────────────────────────────────────────────

function ActivityRow({ item }: { item: ActivityItem }) {
  const isWin = item.type === 'win';
  const Icon = isWin ? Trophy : Coins;
  const colorClass = isWin ? 'text-[#22C55E]' : 'text-[#1C6FBF]';

  const verb = isWin ? 'won' : 'bet';
  const preposition = isWin ? 'on' : 'on';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -60, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -30, scale: 0.95, transition: { duration: 0.3 } }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] transition-colors"
    >
      {/* Icon */}
      <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center ${
        isWin ? 'bg-[#22C55E]/10' : 'bg-[#1C6FBF]/10'
      }`}>
        <Icon className={`w-3.5 h-3.5 ${colorClass}`} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-xs leading-snug">
          <span className="font-semibold text-white">{item.player}</span>
          <span className="text-[#94A3B8]"> {verb} </span>
          <span className={`font-bold ${colorClass}`}>{formatINR(item.amount)}</span>
          <span className="text-[#94A3B8]"> {preposition} </span>
          <span className="text-white/80 font-medium">{item.game}</span>
        </p>
      </div>

      {/* Win badge */}
      {isWin && (
        <div className="flex-shrink-0">
          <TrendingUp className="w-3 h-3 text-[#22C55E]" />
        </div>
      )}
    </motion.div>
  );
}

// ─── Mobile Ticker (shown only in Casino tab) ──────────────────────────────

function MobileTicker({ activities }: { activities: ActivityItem[] }) {
  const [paused, setPaused] = useState(false);

  return (
    <div
      className="md:hidden bg-[#0F172A] border-b border-white/10 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="flex items-center h-9">
        {/* Live dot */}
        <div className="flex-shrink-0 flex items-center gap-1.5 pl-3 pr-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
          <span className="text-[10px] font-bold text-[#FFB800] uppercase tracking-wider">Live</span>
        </div>

        {/* Scrolling content */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="popLayout">
            {activities.length > 0 && (
              <motion.div
                key={activities[0].id}
                initial={{ x: '100%' }}
                animate={{ x: '-100%' }}
                exit={{ opacity: 0 }}
                transition={{
                  x: {
                    duration: 8,
                    ease: 'linear',
                    repeat: Infinity,
                    repeatType: 'loop',
                  },
                  opacity: { duration: 0.2 },
                }}
                className="absolute whitespace-nowrap flex items-center gap-2"
                style={{ top: '50%', transform: 'translateY(-50%)' }}
              >
                {activities.map((item) => (
                  <span key={item.id} className="inline-flex items-center gap-1 text-[11px] mr-8">
                    <span className="font-semibold text-white">{item.player}</span>
                    <span className="text-[#94A3B8]">
                      {item.type === 'win' ? 'won' : 'bet'}
                    </span>
                    <span className={`font-bold ${item.type === 'win' ? 'text-[#22C55E]' : 'text-[#1C6FBF]'}`}>
                      {formatINR(item.amount)}
                    </span>
                    <span className="text-white/70">{item.game}</span>
                  </span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ─── Desktop Feed Panel ─────────────────────────────────────────────────────

function DesktopFeed({ activities }: { activities: ActivityItem[] }) {
  return (
    <div className="hidden md:block fixed bottom-4 left-4 z-[70] w-[340px]">
      <div className="rounded-xl shadow-lg border border-white/10 overflow-hidden"
        style={{ background: 'rgba(15, 23, 42, 0.92)', backdropFilter: 'blur(12px)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
            <span className="text-xs font-bold text-[#FFB800] uppercase tracking-wider">
              Live Activity
            </span>
          </div>
          <span className="text-[10px] text-[#64748B]">
            {activities.length > 0 ? `${activities.length} recent` : ''}
          </span>
        </div>

        {/* Activity List */}
        <div className="max-h-[320px] overflow-y-auto no-scrollbar">
          <AnimatePresence mode="popLayout">
            {activities.map((item) => (
              <ActivityRow key={item.id} item={item} />
            ))}
          </AnimatePresence>

          {activities.length === 0 && (
            <div className="px-3 py-6 text-center">
              <p className="text-xs text-[#64748B]">Waiting for activity...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function LiveActivityFeed() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cleanupRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Add a new activity and remove expired ones
  const addActivity = useCallback(() => {
    const newItem = generateActivity();
    const now = Date.now();

    setActivities((prev) => {
      // Filter out expired items
      const live = prev.filter((a) => now - a.timestamp < ACTIVITY_LIFETIME_MS);
      // Add new item at the top, cap at MAX_VISIBLE_ITEMS
      const updated = [newItem, ...live].slice(0, MAX_VISIBLE_ITEMS);
      return updated;
    });
  }, []);

  // Periodically clean up expired items
  useEffect(() => {
    cleanupRef.current = setInterval(() => {
      const now = Date.now();
      setActivities((prev) => prev.filter((a) => now - a.timestamp < ACTIVITY_LIFETIME_MS));
    }, 2000);

    return () => {
      if (cleanupRef.current) clearInterval(cleanupRef.current);
    };
  }, []);

  // Generate new activities at random intervals
  useEffect(() => {
    const scheduleNext = () => {
      const delay = randomBetween(MIN_INTERVAL_MS, MAX_INTERVAL_MS);
      timerRef.current = setTimeout(() => {
        addActivity();
        scheduleNext();
      }, delay);
    };

    // Generate initial activity quickly
    const initialDelay = randomBetween(500, 1500);
    timerRef.current = setTimeout(() => {
      addActivity();
      scheduleNext();
    }, initialDelay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [addActivity]);

  return (
    <>
      {/* Desktop: fixed bottom-left feed panel */}
      <DesktopFeed activities={activities} />

      {/* Mobile: hidden by default, exported for CasinoTab usage */}
      {/* To use in CasinoTab, import and render: <LiveActivityTicker /> */}
    </>
  );
}

// ─── Exported Mobile Ticker (for CasinoTab integration) ─────────────────────

export function LiveActivityTicker() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cleanupRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const addActivity = useCallback(() => {
    const newItem = generateActivity();
    const now = Date.now();

    setActivities((prev) => {
      const live = prev.filter((a) => now - a.timestamp < ACTIVITY_LIFETIME_MS);
      return [newItem, ...live].slice(0, MAX_VISIBLE_ITEMS);
    });
  }, []);

  // Periodically clean up expired items
  useEffect(() => {
    cleanupRef.current = setInterval(() => {
      const now = Date.now();
      setActivities((prev) => prev.filter((a) => now - a.timestamp < ACTIVITY_LIFETIME_MS));
    }, 2000);

    return () => {
      if (cleanupRef.current) clearInterval(cleanupRef.current);
    };
  }, []);

  // Generate new activities at random intervals
  useEffect(() => {
    const scheduleNext = () => {
      const delay = randomBetween(MIN_INTERVAL_MS, MAX_INTERVAL_MS);
      timerRef.current = setTimeout(() => {
        addActivity();
        scheduleNext();
      }, delay);
    };

    const initialDelay = randomBetween(500, 1500);
    timerRef.current = setTimeout(() => {
      addActivity();
      scheduleNext();
    }, initialDelay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [addActivity]);

  if (activities.length === 0) return null;

  return <MobileTicker activities={activities} />;
}
