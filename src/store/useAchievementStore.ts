'use client';

import { create } from 'zustand';

// ─── Achievement Types ─────────────────────────────────────────────────────

export type AchievementCategory = 'betting' | 'casino' | 'finance' | 'streak' | 'special';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  points: number;
  tier: AchievementTier;
  isSecret: boolean;
  condition?: string;
}

export interface AchievementNotification {
  id: string;
  achievement: Achievement;
  unlockedAt: number;
  dismissed: boolean;
}

// ─── Tier Colors ───────────────────────────────────────────────────────────

export const TIER_COLORS: Record<AchievementTier, { color: string; glow: string; bg: string; label: string }> = {
  bronze:   { color: '#CD7F32', glow: 'rgba(205,127,50,0.35)', bg: 'rgba(205,127,50,0.08)', label: 'Bronze' },
  silver:   { color: '#C0C0C0', glow: 'rgba(192,192,192,0.35)', bg: 'rgba(192,192,192,0.08)', label: 'Silver' },
  gold:     { color: '#FFB800', glow: 'rgba(255,184,0,0.35)',   bg: 'rgba(255,184,0,0.08)',   label: 'Gold' },
  platinum: { color: '#E5E4E2', glow: 'rgba(229,228,226,0.40)', bg: 'rgba(229,228,226,0.10)', label: 'Platinum' },
};

// ─── Category Config ───────────────────────────────────────────────────────

export const CATEGORY_CONFIG: Record<AchievementCategory, { icon: string; label: string; color: string }> = {
  betting:  { icon: '🏆', label: 'Betting',  color: '#3B9EFF' },
  casino:   { icon: '🎰', label: 'Casino',   color: '#06B6D4' },
  finance:  { icon: '💰', label: 'Finance',  color: '#22C55E' },
  streak:   { icon: '🔥', label: 'Streak',   color: '#F97316' },
  special:  { icon: '⭐', label: 'Special',  color: '#FFB800' },
};

// ─── Achievement Definitions ───────────────────────────────────────────────

const ACHIEVEMENTS: Achievement[] = [
  // ── Betting ─────────────────────────────────────────────────────────
  { id: 'first-bet',           name: 'First Bet',             description: 'Place your first bet',               icon: '🎯', category: 'betting',  points: 10,  tier: 'bronze',   isSecret: false, condition: 'Place 1 bet' },
  { id: 'ten-bets',            name: 'Regular',               description: 'Place 10 bets',                      icon: '📋', category: 'betting',  points: 25,  tier: 'bronze',   isSecret: false, condition: 'Place 10 bets' },
  { id: 'hundred-bets',        name: 'Century',               description: 'Place 100 bets',                     icon: '💯', category: 'betting',  points: 100, tier: 'silver',   isSecret: false, condition: 'Place 100 bets' },
  { id: 'accumulator-master',  name: 'Accumulator Master',    description: 'Place an accumulator with 5+ legs',   icon: '🎯', category: 'betting',  points: 75,  tier: 'silver',   isSecret: false, condition: '5+ leg accumulator' },
  { id: 'high-roller',         name: 'High Roller',           description: 'Place a single bet of ₹10,000+',      icon: '💎', category: 'betting',  points: 150, tier: 'gold',     isSecret: false, condition: 'Single bet ₹10K+' },

  // ── Casino ──────────────────────────────────────────────────────────
  { id: 'first-spin',          name: 'First Spin',            description: 'Play your first casino game',         icon: '🎰', category: 'casino',   points: 10,  tier: 'bronze',   isSecret: false, condition: 'Play 1 casino game' },
  { id: 'crash-winner',        name: 'Crash Winner',          description: 'Cashout at 2x+ in Crash',             icon: '🚀', category: 'casino',   points: 50,  tier: 'silver',   isSecret: false, condition: 'Cashout 2x+ in Crash' },
  { id: 'lucky-streak',        name: 'Lucky Streak',          description: 'Win 3 casino games in a row',          icon: '🍀', category: 'casino',   points: 100, tier: 'gold',     isSecret: false, condition: '3 casino wins in a row' },
  { id: 'diamond-hands',       name: 'Diamond Hands',         description: 'Cashout at 10x+ multiplier',          icon: '💎', category: 'casino',   points: 200, tier: 'platinum', isSecret: true,  condition: 'Cashout 10x+ multiplier' },

  // ── Finance ─────────────────────────────────────────────────────────
  { id: 'first-deposit',       name: 'First Deposit',         description: 'Make your first deposit',              icon: '🏦', category: 'finance',  points: 10,  tier: 'bronze',   isSecret: false, condition: 'Make 1 deposit' },
  { id: 'big-depositor',       name: 'Big Depositor',         description: 'Deposit ₹50,000+ total',               icon: '💰', category: 'finance',  points: 150, tier: 'gold',     isSecret: false, condition: 'Total deposits ₹50K+' },
  { id: 'cashout-king',        name: 'Cashout King',          description: 'Complete 10 successful cashouts',      icon: '👑', category: 'finance',  points: 75,  tier: 'silver',   isSecret: false, condition: '10 successful cashouts' },

  // ── Streak ──────────────────────────────────────────────────────────
  { id: 'daily-login',         name: 'Daily Login',           description: 'Log in 7 consecutive days',            icon: '📅', category: 'streak',   points: 25,  tier: 'bronze',   isSecret: false, condition: '7-day login streak' },
  { id: 'week-warrior',        name: 'Week Warrior',          description: 'Place a bet 7 consecutive days',       icon: '⚔️', category: 'streak',   points: 100, tier: 'gold',     isSecret: false, condition: 'Bet 7 days in a row' },
  { id: 'monthly-loyal',       name: 'Monthly Loyal',         description: 'Active for 30 days',                   icon: '🌟', category: 'streak',   points: 200, tier: 'platinum', isSecret: true,  condition: '30 days active' },

  // ── Special ─────────────────────────────────────────────────────────
  { id: 'early-bird',          name: 'Early Bird',            description: 'Be one of the first 100 users',        icon: '🐦', category: 'special',  points: 50,  tier: 'silver',   isSecret: true,  condition: 'First 100 users' },
  { id: 'vip-status',          name: 'VIP Status',            description: 'Reach Gold tier in the loyalty program', icon: '👑', category: 'special',  points: 300, tier: 'platinum', isSecret: true,  condition: 'Reach Gold VIP tier' },
];

// ─── Persistence helpers ──────────────────────────────────────────────────

const STORAGE_KEY = 'nepxbet_achievement_store';

interface PersistedState {
  unlockedIds: string[];
  unlockDates: Record<string, number>;
}

function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined') return { unlockedIds: [], unlockDates: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { unlockedIds: [], unlockDates: {} };
    return JSON.parse(raw) as PersistedState;
  } catch {
    return { unlockedIds: [], unlockDates: {} };
  }
}

function persistState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage unavailable
  }
}

// ─── Store State ───────────────────────────────────────────────────────────

interface AchievementState {
  achievements: Achievement[];
  unlockedIds: string[];
  unlockDates: Record<string, number>;
  notifications: AchievementNotification[];
  points: number;
  isHydrated: boolean;
}

// ─── Store Actions ─────────────────────────────────────────────────────────

interface AchievementActions {
  hydrate: () => void;
  unlockAchievement: (id: string) => boolean;
  checkAndUnlock: (id: string) => boolean;
  dismissNotification: (id: string) => void;
  dismissAllNotifications: () => void;
  getProgress: (id: string) => number;
  getUnlockedCount: () => number;
  getTotalCount: () => number;
  getPointsByCategory: () => Record<AchievementCategory, number>;
}

// ─── Store ─────────────────────────────────────────────────────────────────

export const useAchievementStore = create<AchievementState & AchievementActions>()((set, get) => ({
  achievements: ACHIEVEMENTS,
  unlockedIds: [],
  unlockDates: {},
  notifications: [],
  points: 0,
  isHydrated: false,

  hydrate: () => {
    const persisted = loadPersistedState();
    const points = persisted.unlockedIds.reduce((sum, id) => {
      const ach = ACHIEVEMENTS.find((a) => a.id === id);
      return sum + (ach?.points ?? 0);
    }, 0);
    set({
      unlockedIds: persisted.unlockedIds,
      unlockDates: persisted.unlockDates,
      points,
      isHydrated: true,
    });
  },

  unlockAchievement: (id: string) => {
    const { unlockedIds, unlockDates, notifications } = get();
    if (unlockedIds.includes(id)) return false;

    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return false;

    const now = Date.now();
    const newUnlockedIds = [...unlockedIds, id];
    const newUnlockDates = { ...unlockDates, [id]: now };
    const newNotification: AchievementNotification = {
      id: `ach-notif-${now}`,
      achievement: ach,
      unlockedAt: now,
      dismissed: false,
    };

    const points = newUnlockedIds.reduce((sum, achId) => {
      const found = ACHIEVEMENTS.find((a) => a.id === achId);
      return sum + (found?.points ?? 0);
    }, 0);

    persistState({ unlockedIds: newUnlockedIds, unlockDates: newUnlockDates });

    set({
      unlockedIds: newUnlockedIds,
      unlockDates: newUnlockDates,
      points,
      notifications: [newNotification, ...notifications],
    });

    return true;
  },

  checkAndUnlock: (id: string) => {
    const { unlockedIds } = get();
    if (unlockedIds.includes(id)) return false;
    return get().unlockAchievement(id);
  },

  dismissNotification: (id: string) => {
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, dismissed: true } : n,
      ),
    }));
  },

  dismissAllNotifications: () => {
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, dismissed: true })),
    }));
  },

  getProgress: (id: string) => {
    const { unlockedIds } = get();
    return unlockedIds.includes(id) ? 100 : 0;
  },

  getUnlockedCount: () => get().unlockedIds.length,

  getTotalCount: () => get().achievements.length,

  getPointsByCategory: () => {
    const { unlockedIds } = get();
    const result = {} as Record<AchievementCategory, number>;
    for (const ach of ACHIEVEMENTS) {
      if (unlockedIds.includes(ach.id)) {
        result[ach.category] = (result[ach.category] ?? 0) + ach.points;
      }
    }
    return result;
  },
}));
