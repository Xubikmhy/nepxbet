'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ChevronUp,
  X,
} from 'lucide-react';
import { allMatches } from '@/lib/mockData';
import { useUIStore } from '@/store/useUIStore';

// ─── Types ──────────────────────────────────────────────────────────────────

type ActivityType = 'jackpot' | 'casino_win' | 'live_bet' | 'cashout' | 'achievement' | 'odds_change';

interface ActivityItem {
  id: string;
  player: string;
  type: ActivityType;
  emoji: string;
  message: string;
  amount?: number;
  amountColor: string;
  timestamp: number;
  avatarColor: string;
  avatarLetter: string;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const PLAYER_NAMES = [
  'Anjali_D', 'Rajesh_G', 'Kavitha_J', 'Amit_S', 'Suman_P',
  'Rahul_K', 'Priya_M', 'Sneha_R', 'Vikram_P', 'Meera_T',
  'Suresh_N', 'Deepika_V', 'Arjun_B', 'Mohit_L', 'Neha_C',
  'Sanjay_W', 'Ravi_M', 'Pooja_S', 'Kiran_T', 'Anita_R',
  'Bharat_P', 'Chitra_N', 'Dev_K', 'Esha_B', 'Farhan_S',
];

const CASINO_GAME_NAMES = [
  'Aviator', 'Crash', 'Dice', 'Mines', 'Spaceman', 'JetX',
  'Crazy Time', 'Sweet Bonanza', 'Gates of Olympus', 'Lightning Roulette',
  'Blackjack VIP', 'Mega Ball', 'Big Bass Bonanza', 'Starburst',
];

const CRASH_GAMES = ['Aviator', 'Crash', 'Spaceman', 'JetX'];

const ACHIEVEMENTS = [
  'Lucky Streak', 'High Roller', 'Big Winner', 'Casino King',
  'Sharp Shooter', 'Risk Taker', 'Gold Rush', 'Hot Streak',
  'Diamond Hands', 'Mega Spins', 'Jackpot Hunter', 'Pro Bettor',
];

const AVATAR_COLORS = [
  '#1C6FBF', '#22C55E', '#FFB800', '#F85149', '#A855F7',
  '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#3B9EFF',
  '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#06B6D4',
];

const MAX_VISIBLE_ITEMS = 20;
const ACTIVITY_LIFETIME_MS = 120000; // 2 minutes
const MIN_INTERVAL_MS = 5000;
const MAX_INTERVAL_MS = 10000;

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

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 5) return 'now';
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h`;
}

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ─── Activity Generator ─────────────────────────────────────────────────────

function generateActivity(): ActivityItem {
  const player = pick(PLAYER_NAMES);
  const avatarColor = getAvatarColor(player);
  const avatarLetter = player.charAt(0).toUpperCase();
  const now = Date.now();

  // Weight distribution for activity types
  const roll = Math.random();
  let type: ActivityType;
  if (roll < 0.08) {
    type = 'jackpot';
  } else if (roll < 0.28) {
    type = 'casino_win';
  } else if (roll < 0.48) {
    type = 'live_bet';
  } else if (roll < 0.62) {
    type = 'cashout';
  } else if (roll < 0.74) {
    type = 'achievement';
  } else {
    type = 'odds_change';
  }

  const base = { player, avatarColor, avatarLetter, timestamp: now, id: uid() };

  switch (type) {
    case 'jackpot': {
      const amount = randomBetween(50000, 500000);
      return {
        ...base,
        type: 'jackpot',
        emoji: '🔥',
        message: `won ${formatINR(amount)} on Mega Jackpot!`,
        amount,
        amountColor: 'text-[#FFB800]',
      };
    }
    case 'casino_win': {
      const game = pick(CASINO_GAME_NAMES);
      const isCrash = CRASH_GAMES.includes(game);
      if (isCrash) {
        const mult = (Math.random() * 15 + 1.5).toFixed(1);
        const amount = randomBetween(300, 25000);
        return {
          ...base,
          type: 'casino_win',
          emoji: '🎰',
          message: `won ${formatINR(amount)} on ${game} (${mult}x)`,
          amount,
          amountColor: 'text-[#22C55E]',
        };
      }
      const amount = randomBetween(200, 20000);
      return {
        ...base,
        type: 'casino_win',
        emoji: '🎰',
        message: `won ${formatINR(amount)} on ${game}`,
        amount,
        amountColor: 'text-[#22C55E]',
      };
    }
    case 'live_bet': {
      const match = pick(allMatches);
      const amount = randomBetween(500, 15000);
      return {
        ...base,
        type: 'live_bet',
        emoji: '⚽',
        message: `bet ${formatINR(amount)} on ${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`,
        amount,
        amountColor: 'text-[#3B9EFF]',
      };
    }
    case 'cashout': {
      const game = pick(CRASH_GAMES);
      const mult = (Math.random() * 10 + 1.5).toFixed(1);
      const amount = randomBetween(2000, 50000);
      return {
        ...base,
        type: 'cashout',
        emoji: '💰',
        message: `cashed out ${formatINR(amount)} on ${game} (${mult}x)`,
        amount,
        amountColor: 'text-[#22C55E]',
      };
    }
    case 'achievement': {
      const badge = pick(ACHIEVEMENTS);
      return {
        ...base,
        type: 'achievement',
        emoji: '🏆',
        message: `unlocked ${badge} badge!`,
        amountColor: 'text-[#FFB800]',
      };
    }
    case 'odds_change': {
      const match = pick(allMatches);
      const oldOdds = (Math.random() * 3 + 1.1).toFixed(2);
      const change = (Math.random() * 0.5 + 0.05).toFixed(2);
      const newOdds = (parseFloat(oldOdds) + parseFloat(change)).toFixed(2);
      return {
        ...base,
        type: 'odds_change',
        emoji: '📈',
        message: `${match.homeTeam.shortName} vs ${match.awayTeam.shortName} odds: ${oldOdds} → ${newOdds}`,
        amountColor: 'text-[#3B9EFF]',
      };
    }
  }
}

// ─── Type Badge Config ──────────────────────────────────────────────────────

const TYPE_CONFIG: Record<ActivityType, { label: string; bg: string; text: string }> = {
  jackpot: { label: 'JACKPOT', bg: 'bg-[#FFB800]/15', text: 'text-[#FFB800]' },
  casino_win: { label: 'WIN', bg: 'bg-[#22C55E]/15', text: 'text-[#22C55E]' },
  live_bet: { label: 'LIVE BET', bg: 'bg-[#3B9EFF]/15', text: 'text-[#3B9EFF]' },
  cashout: { label: 'CASHOUT', bg: 'bg-[#22C55E]/15', text: 'text-[#22C55E]' },
  achievement: { label: 'BADGE', bg: 'bg-[#FFB800]/15', text: 'text-[#FFB800]' },
  odds_change: { label: 'ODDS', bg: 'bg-[#3B9EFF]/15', text: 'text-[#3B9EFF]' },
};

// ─── Activity Row Component ─────────────────────────────────────────────────

function ActivityRow({ item, isExpired }: { item: ActivityItem; isExpired?: boolean }) {
  const config = TYPE_CONFIG[item.type];
  const timeAgo = formatTimeAgo(item.timestamp);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.97 }}
      animate={{
        opacity: isExpired ? 0.4 : 1,
        y: 0,
        scale: 1,
      }}
      exit={{ opacity: 0, y: 10, scale: 0.95, transition: { duration: 0.25 } }}
      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
      className={`flex items-start gap-2.5 px-3 py-2.5 rounded-lg transition-colors duration-200
        ${isExpired ? '' : 'bg-white/[0.03] hover:bg-white/[0.06]'}`}
    >
      {/* Avatar */}
      <div
        className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white mt-0.5"
        style={{ backgroundColor: item.avatarColor }}
      >
        {item.avatarLetter}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-[11px] leading-relaxed">
          <span className="font-semibold text-white">{item.player}</span>{' '}
          <span className="text-[#94A3B8]">{item.message}</span>
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          {/* Type badge */}
          <span className={`inline-flex items-center text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${config.bg} ${config.text}`}>
            {item.emoji} {config.label}
          </span>
          {/* Timestamp */}
          <span className="text-[9px] text-[#64748B]">{timeAgo}</span>
        </div>
      </div>

      {/* Amount indicator */}
      {item.amount && (
        <div className={`flex-shrink-0 text-right mt-0.5`}>
          <span className={`text-xs font-bold ${item.amountColor} tabular-nums`}>
            {formatINR(item.amount)}
          </span>
        </div>
      )}
    </motion.div>
  );
}

// ─── Desktop Feed Panel ─────────────────────────────────────────────────────

function DesktopFeed({ activities }: { activities: ActivityItem[] }) {
  const listRef = useRef<HTMLDivElement>(null);

  return (
    <div className="hidden lg:block fixed bottom-4 left-4 z-[70] w-[340px]">
      <div
        className="rounded-xl shadow-2xl border border-white/10 overflow-hidden"
        style={{ background: 'rgba(15, 23, 42, 0.94)', backdropFilter: 'blur(16px)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-[#3B9EFF]" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              LIVE ACTIVITY
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
          </div>
          <span className="text-[10px] text-[#64748B] tabular-nums">
            {activities.length > 0 ? `${activities.length} active` : ''}
          </span>
        </div>

        {/* Activity List with scroll */}
        <div
          ref={listRef}
          className="max-h-[420px] overflow-y-auto no-scrollbar"
        >
          <div className="p-1.5 flex flex-col gap-0.5">
            <AnimatePresence mode="popLayout">
              {activities.map((item) => {
                const isExpired = Date.now() - item.timestamp > ACTIVITY_LIFETIME_MS * 0.75;
                return (
                  <ActivityRow key={item.id} item={item} isExpired={isExpired} />
                );
              })}
            </AnimatePresence>

            {activities.length === 0 && (
              <div className="px-3 py-8 text-center">
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-2">
                  <Activity className="w-4 h-4 text-[#64748B]" />
                </div>
                <p className="text-xs text-[#64748B]">Waiting for activity...</p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom fade */}
        <div className="h-3 pointer-events-none" style={{
          background: 'linear-gradient(to top, rgba(15, 23, 42, 0.94), transparent)',
        }} />
      </div>
    </div>
  );
}

// ─── Mobile Ticker Bar ─────────────────────────────────────────────────────

function MobileTickerBar({ activities, onExpand }: { activities: ActivityItem[]; onExpand: () => void }) {
  const tickerItems = useMemo(() => activities.slice(0, 5), [activities]);

  return (
    <div
      className="lg:hidden fixed top-[88px] left-0 right-0 z-[45] w-full"
    >
      <button
        onClick={onExpand}
        className="w-full bg-[#0B1120]/95 border-b border-white/[0.06] overflow-hidden relative cursor-pointer"
        style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
        aria-label="Expand live activity feed"
      >
      <div className="flex items-center h-9">
        {/* Live indicator */}
        <div className="flex-shrink-0 flex items-center gap-1.5 pl-3 pr-2 border-r border-white/10">
          <div className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
          <span className="text-[9px] font-bold text-[#3B9EFF] uppercase tracking-wider">Live</span>
        </div>

        {/* Scrolling content */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="popLayout">
            {tickerItems.length > 0 && (
              <motion.div
                key={tickerItems[0].id}
                initial={{ x: '100%', opacity: 0 }}
                animate={{ x: '-120%', opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  x: {
                    duration: 12,
                    ease: 'linear',
                    repeat: Infinity,
                    repeatType: 'loop',
                    repeatDelay: 1,
                  },
                  opacity: { duration: 0.3 },
                }}
                className="absolute whitespace-nowrap flex items-center gap-5"
                style={{ top: '50%', transform: 'translateY(-50%)' }}
              >
                {tickerItems.map((item) => (
                  <span key={item.id} className="inline-flex items-center gap-1.5 text-[10px]">
                    <span
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-bold text-white flex-shrink-0"
                      style={{ backgroundColor: item.avatarColor }}
                    >
                      {item.avatarLetter}
                    </span>
                    <span className="font-semibold text-white/90">{item.player}</span>
                    <span className="text-[#94A3B8]">
                      {item.message.length > 40 ? item.message.slice(0, 40) + '...' : item.message}
                    </span>
                    {item.amount && (
                      <span className={`font-bold ${item.amountColor}`}>
                        {formatINR(item.amount)}
                      </span>
                    )}
                  </span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Expand arrow */}
        <div className="flex-shrink-0 flex items-center justify-center w-8 h-full border-l border-white/10">
          <ChevronUp className="w-3 h-3 text-[#64748B]" />
        </div>
      </div>
      </button>
    </div>
  );
}

// ─── Mobile Expanded Feed ──────────────────────────────────────────────────

function MobileExpandedFeed({
  activities,
  onClose,
}: {
  activities: ActivityItem[];
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="lg:hidden fixed inset-0 z-[200] flex flex-col"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Bottom sheet */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 400, damping: 35 }}
        className="relative mt-auto max-h-[85vh] flex flex-col rounded-t-2xl overflow-hidden"
        style={{ background: 'rgba(15, 23, 42, 0.98)', backdropFilter: 'blur(20px)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#3B9EFF]" />
            <span className="text-sm font-bold text-white uppercase tracking-wider">
              LIVE ACTIVITY
            </span>
            <div className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Activity list */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          <div className="p-2 flex flex-col gap-0.5">
            <AnimatePresence mode="popLayout">
              {activities.map((item) => {
                const isExpired = Date.now() - item.timestamp > ACTIVITY_LIFETIME_MS * 0.75;
                return (
                  <ActivityRow key={item.id} item={item} isExpired={isExpired} />
                );
              })}
            </AnimatePresence>

            {activities.length === 0 && (
              <div className="px-3 py-12 text-center">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-3">
                  <Activity className="w-5 h-5 text-[#64748B]" />
                </div>
                <p className="text-sm text-[#64748B]">Waiting for activity...</p>
                <p className="text-xs text-[#475569] mt-1">New bets and wins will appear here</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Activity Hook (shared state) ──────────────────────────────────────────

function useActivityStream() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cleanupRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Generate initial activities only on client to prevent hydration mismatch
  useEffect(() => {
    const initialBatch = Array.from({ length: 3 }, () => generateActivity());
    const now = Date.now();
    initialBatch.forEach((item, i) => {
      item.timestamp = now - (i * randomBetween(5000, 30000));
    });
    setActivities(initialBatch); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  const addActivity = useCallback(() => {
    const newItem = generateActivity();
    const now = Date.now();

    setActivities((prev) => {
      // Filter out expired items
      const live = prev.filter((a) => now - a.timestamp < ACTIVITY_LIFETIME_MS);
      // Add new item at the top, cap at MAX_VISIBLE_ITEMS
      return [newItem, ...live].slice(0, MAX_VISIBLE_ITEMS);
    });
  }, []);

  // Periodically clean up expired items
  useEffect(() => {
    cleanupRef.current = setInterval(() => {
      const now = Date.now();
      setActivities((prev) => prev.filter((a) => now - a.timestamp < ACTIVITY_LIFETIME_MS));
    }, 3000);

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

    // First one after 2 seconds
    timerRef.current = setTimeout(() => {
      addActivity();
      scheduleNext();
    }, 2000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [addActivity]);

  return activities;
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function LiveActivityFeed() {
  const activities = useActivityStream();
  const showLiveActivity = useUIStore((s) => s.showLiveActivity);
  const isActivityFeedOpen = useUIStore((s) => s.isActivityFeedOpen);
  const toggleActivityFeed = useUIStore((s) => s.toggleActivityFeed);
  const closeActivityFeed = useUIStore((s) => s.closeActivityFeed);

  // Don't render during SSR or if user has disabled it
  if (typeof window === 'undefined' || !showLiveActivity || activities.length === 0) {
    return null;
  }

  return (
    <>
      {/* Desktop: fixed bottom-left feed panel */}
      <DesktopFeed activities={activities} />

      {/* Mobile: ticker bar (always visible) */}
      <MobileTickerBar
        activities={activities}
        onExpand={toggleActivityFeed}
      />

      {/* Mobile: expanded bottom sheet (conditionally rendered) */}
      <AnimatePresence>
        {isActivityFeedOpen && (
          <MobileExpandedFeed
            activities={activities}
            onClose={closeActivityFeed}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Exported Mobile Ticker (for CasinoTab integration) ─────────────────────
// This is a simplified version that shows just the ticker in CasinoTab context.
// The main LiveActivityFeed component handles the full experience.

export function LiveActivityTicker() {
  const activities = useActivityStream();

  if (activities.length === 0) return null;

  return (
    <MobileTickerBar
      activities={activities}
      onExpand={() => useUIStore.getState().toggleActivityFeed()}
    />
  );
}
