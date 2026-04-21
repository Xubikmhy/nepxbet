'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  ArrowUpFromLine,
  Settings,
  LogOut,
  Trophy,
  TrendingUp,
  TrendingDown,
  User as UserIcon,
  Mail,
  Radio,
  Clock,
  Receipt,
  Trash2,
  Shield,
  Bell,
  Volume2,
  Globe,
  ChevronRight,
  Calendar,
  Target,
  Gamepad2,
  Flame,
  DollarSign,
  Gift,
  Users,
  Copy,
  Check,
  UserPlus,
  Award,
  Star,
  Lock,
  Sparkles,
  Zap,
  Dice1,
  Crown,
  Loader2,
  Activity,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import ClientTime from '@/components/ui/ClientTime';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';

// ─── Inline types & helpers (replaces @/lib/localStorage import) ─────────────

interface StoredBet {
  id: string;
  userId: string;
  selections: Array<{ matchId: string; matchName: string; marketName: string; outcomeName: string; odds: number }>;
  stakes: Record<string, number>;
  globalStake: number;
  totalStake: number;
  totalOdds: number;
  potentialWin: number;
  status: 'pending' | 'won' | 'lost' | 'cash_out';
  createdAt: string;
}

interface CasinoGameResult {
  id: string;
  userId: string;
  game: 'crash' | 'dice' | 'mines' | 'plinko' | 'lucky-wheel';
  bet: number;
  multiplier: number;
  payout: number;
  crashPoint?: number;
  diceTarget?: number;
  diceDirection?: 'over' | 'under';
  diceRoll?: number;
  won: boolean;
  timestamp: string;
}

interface CasinoStats {
  totalGames: number;
  totalWagered: number;
  totalWon: number;
  totalLost: number;
  netProfit: number;
  crashGamesPlayed: number;
  crashGamesWon: number;
  diceGamesPlayed: number;
  diceGamesWon: number;
  biggestMultiplier: number;
  biggestWin: number;
}

interface ReferralStats {
  code: string;
  totalReferrals: number;
  totalEarned: number;
  activeReferrals: number;
}

interface StoredUserForSession {
  id: string;
  username: string;
  referralCode: string;
  balance: number;
  createdAt: string;
}

interface ReferralRecord {
  id: string;
  referrerId: string;
  referredUserId: string;
  referredUsername: string;
  bonusAmount: number;
  earnedAt: string;
}

function lsGetItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getBets(userId: string): StoredBet[] {
  const all = lsGetItem<StoredBet[]>('nepxbet_bets', []);
  return all.filter((b) => b.userId === userId);
}

function getCasinoHistory(userId?: string): CasinoGameResult[] {
  const all = lsGetItem<CasinoGameResult[]>('nepxbet_casino_history', []);
  if (userId) return all.filter((g) => g.userId === userId);
  return all;
}

function getCasinoStats(userId?: string): CasinoStats {
  const history = getCasinoHistory(userId);
  return {
    totalGames: history.length,
    totalWagered: history.reduce((s, g) => s + g.bet, 0),
    totalWon: history.filter((g) => g.won).reduce((s, g) => s + g.payout, 0),
    totalLost: history.filter((g) => !g.won).reduce((s, g) => s + g.bet, 0),
    netProfit: history.reduce((s, g) => s + (g.won ? g.payout - g.bet : -g.bet), 0),
    crashGamesPlayed: history.filter((g) => g.game === 'crash').length,
    crashGamesWon: history.filter((g) => g.game === 'crash' && g.won).length,
    diceGamesPlayed: history.filter((g) => g.game === 'dice').length,
    diceGamesWon: history.filter((g) => g.game === 'dice' && g.won).length,
    biggestMultiplier: history.reduce((max, g) => Math.max(max, g.multiplier), 0),
    biggestWin: history.reduce((max, g) => (g.won ? Math.max(max, g.payout) : max), 0),
  };
}

function getCurrentSession(): StoredUserForSession | null {
  return lsGetItem<StoredUserForSession | null>('nepxbet_current_user', null);
}

function getReferralStats(userId: string): ReferralStats {
  const users = lsGetItem<StoredUserForSession[]>('nepxbet_users', []);
  const user = users.find((u) => u.id === userId);
  const referrals = lsGetItem<ReferralRecord[]>('nepxbet_referrals', []).filter((r) => r.referrerId === userId);
  const activeReferrals = referrals.filter((r) => {
    const referredUser = users.find((u) => u.id === r.referredUserId);
    return referredUser && referredUser.balance > 0;
  });
  return {
    code: user?.referralCode || '',
    totalReferrals: referrals.length,
    totalEarned: referrals.reduce((sum, r) => sum + r.bonusAmount, 0),
    activeReferrals: activeReferrals.length,
  };
}

// ─── Animation Variants ──────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const sheetVariants = {
  hidden: { y: '100%' },
  visible: {
    y: 0,
    transition: {
      ...SPRING_CONFIGS.smooth,
      damping: 30,
      stiffness: 300,
    },
  },
  exit: {
    y: '100%',
    transition: {
      duration: ANIMATION_TIMING.betslipClose / 1000,
      ease: [0.32, 0.72, 0, 1] as const,
    },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.1,
    },
  },
};

const staggerItem = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' as const },
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatINR(n: number): string {
  return '₹' + n.toLocaleString('en-IN');
}

function formatCompact(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function formatMemberSince(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  } catch {
    return 'N/A';
  }
}

// ─── VIP Level System ───────────────────────────────────────────────────────

interface VipLevel {
  level: number;
  name: string;
  emoji: string;
  color: string;
  gradient: string;
  pointsNeeded: number;
  bgGradient: string;
}

const VIP_LEVELS: VipLevel[] = [
  { level: 1, name: 'Bronze', emoji: '🥉', color: '#CD7F32', gradient: 'from-[#CD7F32] to-[#A0612A]', pointsNeeded: 0, bgGradient: 'linear-gradient(135deg, rgba(205,127,50,0.15) 0%, rgba(160,97,42,0.05) 100%)' },
  { level: 2, name: 'Silver', emoji: '🥈', color: '#C0C0C0', gradient: 'from-[#C0C0C0] to-[#A0A0A0]', pointsNeeded: 500, bgGradient: 'linear-gradient(135deg, rgba(192,192,192,0.15) 0%, rgba(160,160,160,0.05) 100%)' },
  { level: 3, name: 'Gold', emoji: '🥇', color: '#FFB800', gradient: 'from-[#FFB800] to-[#E6A600]', pointsNeeded: 2000, bgGradient: 'linear-gradient(135deg, rgba(255,184,0,0.15) 0%, rgba(230,166,0,0.05) 100%)' },
  { level: 4, name: 'Platinum', emoji: '💎', color: '#E5E4E2', gradient: 'from-[#E5E4E2] to-[#C0BFB9]', pointsNeeded: 5000, bgGradient: 'linear-gradient(135deg, rgba(229,228,226,0.15) 0%, rgba(192,191,185,0.05) 100%)' },
  { level: 5, name: 'Diamond', emoji: '💠', color: '#00BFFF', gradient: 'from-[#00BFFF] to-[#0088CC]', pointsNeeded: 15000, bgGradient: 'linear-gradient(135deg, rgba(0,191,255,0.15) 0%, rgba(0,136,204,0.05) 100%)' },
  { level: 6, name: 'Emerald', emoji: '💚', color: '#22C55E', gradient: 'from-[#22C55E] to-[#16A34A]', pointsNeeded: 35000, bgGradient: 'linear-gradient(135deg, rgba(34,197,94,0.15) 0%, rgba(22,163,74,0.05) 100%)' },
  { level: 7, name: 'Ruby', emoji: '❤️‍🔥', color: '#EF4444', gradient: 'from-[#EF4444] to-[#DC2626]', pointsNeeded: 75000, bgGradient: 'linear-gradient(135deg, rgba(239,68,68,0.15) 0%, rgba(220,38,38,0.05) 100%)' },
  { level: 8, name: 'Sapphire', emoji: '🔵', color: '#6366F1', gradient: 'from-[#6366F1] to-[#4F46E5]', pointsNeeded: 150000, bgGradient: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(79,70,229,0.05) 100%)' },
  { level: 9, name: 'Master', emoji: '👑', color: '#F59E0B', gradient: 'from-[#F59E0B] to-[#D97706]', pointsNeeded: 500000, bgGradient: 'linear-gradient(135deg, rgba(245,158,11,0.15) 0%, rgba(217,119,6,0.05) 100%)' },
  { level: 10, name: 'Legend', emoji: '🏆', color: '#FFD700', gradient: 'from-[#FFD700] via-[#FF6B6B] to-[#6366F1]', pointsNeeded: 1000000, bgGradient: 'linear-gradient(135deg, rgba(255,215,0,0.15) 0%, rgba(255,107,107,0.08) 50%, rgba(99,102,241,0.05) 100%)' },
];

function getVipPoints(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const stored = localStorage.getItem(`nepxbet_vip_points_${userId}`);
    if (stored) return JSON.parse(stored) as number;
  } catch { /* noop */ }
  return 0;
}

function computeVipLevel(userId: string, totalWagered: number, totalBets: number): { current: VipLevel; next: VipLevel | null; points: number; progress: number } {
  // VIP points = total wagered / 10 + total bets * 5
  let points = Math.floor(totalWagered / 10) + totalBets * 5;
  // Add any bonus points from localStorage
  points += getVipPoints(userId);

  let currentLevel = VIP_LEVELS[0];
  let nextLevel: VipLevel | null = VIP_LEVELS[1] ?? null;

  for (let i = VIP_LEVELS.length - 1; i >= 0; i--) {
    if (points >= VIP_LEVELS[i].pointsNeeded) {
      currentLevel = VIP_LEVELS[i];
      nextLevel = i < VIP_LEVELS.length - 1 ? VIP_LEVELS[i + 1] : null;
      break;
    }
  }

  const progress = nextLevel
    ? ((points - currentLevel.pointsNeeded) / (nextLevel.pointsNeeded - currentLevel.pointsNeeded)) * 100
    : 100;

  return { current: currentLevel, next: nextLevel, points, progress: Math.min(100, Math.max(0, progress)) };
}

// ─── Achievement Definitions ────────────────────────────────────────────────

interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: typeof Trophy;
  checkFn: (stats: { totalBets: number; totalWagered: number; totalWon: number; casinoGames: number; biggestWin: number; winRate: string }) => boolean;
  progressFn: (stats: { totalBets: number; totalWagered: number; totalWon: number; casinoGames: number; biggestWin: number; winRate: string }) => { current: number; target: number };
  color: string;
  bgColor: string;
}

const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-bet',
    name: 'First Bet',
    description: 'Place your first bet',
    icon: Zap,
    checkFn: (s) => s.totalBets >= 1,
    progressFn: (s) => ({ current: Math.min(s.totalBets, 1), target: 1 }),
    color: '#3B9EFF',
    bgColor: 'rgba(59,158,255,0.1)',
  },
  {
    id: 'ten-bets',
    name: 'Regular',
    description: 'Place 10 bets',
    icon: Target,
    checkFn: (s) => s.totalBets >= 10,
    progressFn: (s) => ({ current: Math.min(s.totalBets, 10), target: 10 }),
    color: '#1C6FBF',
    bgColor: 'rgba(28,111,191,0.1)',
  },
  {
    id: 'fifty-bets',
    name: 'Veteran',
    description: 'Place 50 bets',
    icon: Trophy,
    checkFn: (s) => s.totalBets >= 50,
    progressFn: (s) => ({ current: Math.min(s.totalBets, 50), target: 50 }),
    color: '#3B9EFF',
    bgColor: 'rgba(59,158,255,0.1)',
  },
  {
    id: 'big-winner',
    name: 'Big Winner',
    description: 'Win ₹5,000+ on a single bet',
    icon: Flame,
    checkFn: (s) => s.biggestWin >= 5000,
    progressFn: (s) => ({ current: Math.min(s.biggestWin, 5000), target: 5000 }),
    color: '#22C55E',
    bgColor: 'rgba(34,197,94,0.1)',
  },
  {
    id: 'high-roller',
    name: 'High Roller',
    description: 'Wager ₹50,000+ total',
    icon: DollarSign,
    checkFn: (s) => s.totalWagered >= 50000,
    progressFn: (s) => ({ current: Math.min(s.totalWagered, 50000), target: 50000 }),
    color: '#3B9EFF',
    bgColor: 'rgba(59,158,255,0.1)',
  },
  {
    id: 'casino-player',
    name: 'Casino Player',
    description: 'Play 5 casino games',
    icon: Dice1,
    checkFn: (s) => s.casinoGames >= 5,
    progressFn: (s) => ({ current: Math.min(s.casinoGames, 5), target: 5 }),
    color: '#06B6D4',
    bgColor: 'rgba(6,182,212,0.1)',
  },
  {
    id: 'consistent',
    name: 'Consistent',
    description: 'Achieve 30%+ win rate with 10+ bets',
    icon: TrendingUp,
    checkFn: (s) => s.totalBets >= 10 && parseFloat(s.winRate) >= 30,
    progressFn: (s) => ({
      current: Math.min(parseFloat(s.winRate), 30),
      target: 30,
    }),
    color: '#1C6FBF',
    bgColor: 'rgba(28,111,191,0.1)',
  },
  {
    id: 'crown',
    name: 'Crown',
    description: 'Place 100 bets',
    icon: Crown,
    checkFn: (s) => s.totalBets >= 100,
    progressFn: (s) => ({ current: Math.min(s.totalBets, 100), target: 100 }),
    color: '#3B9EFF',
    bgColor: 'rgba(59,158,255,0.1)',
  },
];

// ─── localStorage helpers for achievements ──────────────────────────────────

function getUnlockedAchievements(): string[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem('nepxbet_achievements');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setUnlockedAchievements(ids: string[]) {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem('nepxbet_achievements', JSON.stringify(ids));
  } catch { /* noop */ }
}

// ─── Achievement Badge Component ────────────────────────────────────────────

function AchievementBadge({ achievement, unlocked }: { achievement: AchievementDef; unlocked: boolean }) {
  const Icon = achievement.icon;
  const progress = unlocked
    ? { current: 100, target: 100 }
    : { current: 0, target: 100 }; // Will be overridden by actual stats

  return (
    <motion.div
      variants={staggerItem}
      className={`relative rounded-lg p-3 border flex flex-col gap-2 transition-all ${
        unlocked
          ? 'bg-[#1E293B] border-[#3B9EFF]/20'
          : 'bg-[#1E293B]/60 border-white/5 opacity-70'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 relative"
          style={{
            background: unlocked ? achievement.bgColor : 'rgba(100,116,139,0.1)',
          }}
        >
          {unlocked ? (
            <motion.div
              initial={{ rotate: -15 }}
              animate={{ rotate: 0 }}
              transition={{ ...SPRING_CONFIGS.bouncy }}
            >
              <Icon className="h-4 w-4" style={{ color: achievement.color }} />
            </motion.div>
          ) : (
            <Lock className="h-4 w-4 text-[#64748B]" />
          )}
          {unlocked && (
            <motion.span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center"
              style={{ background: achievement.color }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING_CONFIGS.bouncy, delay: 0.2 }}
            >
              <Check className="w-2 h-2 text-black" />
            </motion.span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold truncate ${unlocked ? 'text-white' : 'text-[#94A3B8]'}`}>
            {achievement.name}
          </p>
          <p className="text-[10px] text-[#64748B] truncate">{achievement.description}</p>
        </div>
      </div>

      {/* Progress Bar */}
      {!unlocked && (
        <div className="w-full h-1.5 rounded-full bg-[#0D1117] overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{
              background: achievement.color,
              opacity: 0.6,
            }}
            initial={{ width: '0%' }}
            animate={{ width: `${Math.round((progress.current / progress.target) * 100)}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' as const, delay: 0.3 }}
          />
        </div>
      )}

      {/* Unlocked glow label */}
      {unlocked && (
        <div className="flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5" style={{ color: achievement.color }} />
          <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: achievement.color }}>
            Unlocked
          </span>
        </div>
      )}
    </motion.div>
  );
}

// ─── Achievements Section Component ────────────────────────────────────────

function AchievementsSection({ userId }: { userId: string }) {
  const addToast = useUIStore((s) => s.addToast);

  // Compute stats
  const stats = useMemo(() => {
    const bets = getBets(userId);
    const wonBets = bets.filter((b) => b.status === 'won');
    const totalBets = bets.length;
    const totalWagered = bets.reduce((sum, b) => sum + b.totalStake, 0);
    const totalWon = wonBets.reduce((sum, b) => sum + b.potentialWin, 0);
    const biggestWin = wonBets.length > 0 ? Math.max(...wonBets.map((b) => b.potentialWin)) : 0;
    const winRate = totalBets > 0 ? ((wonBets.length / totalBets) * 100).toFixed(1) : '0.0';
    const casinoHistory = getCasinoHistory(userId);
    const casinoGames = casinoHistory.length;

    return { totalBets, totalWagered, totalWon, winRate, casinoGames, biggestWin };
  }, [userId]);

  // Check which achievements are unlocked
  const achievementStates = useMemo(() => {
    return ACHIEVEMENTS.map((a) => ({
      achievement: a,
      unlocked: a.checkFn(stats),
      progress: a.progressFn(stats),
    }));
  }, [stats]);

  // Persist newly unlocked achievements
  useEffect(() => {
    const prevUnlocked = new Set(getUnlockedAchievements());
    const nowUnlocked = achievementStates
      .filter((s) => s.unlocked)
      .map((s) => s.achievement.id);

    const newUnlocks = nowUnlocked.filter((id) => !prevUnlocked.has(id));
    if (newUnlocks.length > 0) {
      const merged = [...new Set([...prevUnlocked, ...newUnlocks])];
      // External system sync (localStorage) — valid effect use
      setUnlockedAchievements(merged);

      // Show toast for first new unlock
      if (newUnlocks.length > 0) {
        const ach = ACHIEVEMENTS.find((a) => a.id === newUnlocks[0]);
        if (ach) {
          addToast({
            type: 'success',
            title: '🏆 Achievement Unlocked!',
            message: `${ach.name} — ${ach.description}`,
          });
        }
      }
    }
  }, [achievementStates]);

  const unlockedCount = achievementStates.filter((s) => s.unlocked).length;
  const totalCount = achievementStates.length;

  return (
    <motion.section variants={staggerItem}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-[#3B9EFF]" />
          <p className="text-sm font-semibold text-white">Achievements</p>
        </div>
        <span className="text-[10px] font-semibold text-[#3B9EFF] bg-[#3B9EFF]/10 border border-[#3B9EFF]/20 px-2 py-0.5 rounded-full tabular-nums">
          {unlockedCount}/{totalCount}
        </span>
      </div>

      <motion.div
        className="grid grid-cols-2 gap-2"
        variants={{
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: { staggerChildren: 0.06, delayChildren: 0.1 },
          },
        }}
        initial="hidden"
        animate="visible"
      >
        {achievementStates.map(({ achievement, unlocked, progress }) => (
          <AchievementBadgeWithProgress
            key={achievement.id}
            achievement={achievement}
            unlocked={unlocked}
            progress={progress}
          />
        ))}
      </motion.div>
    </motion.section>
  );
}

// Wrapper that passes progress to the badge
function AchievementBadgeWithProgress({
  achievement,
  unlocked,
  progress,
}: {
  achievement: AchievementDef;
  unlocked: boolean;
  progress: { current: number; target: number };
}) {
  const Icon = achievement.icon;

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, scale: 0.95 },
        visible: {
          opacity: 1,
          scale: 1,
          transition: { ...SPRING_CONFIGS.gentle },
        },
      }}
      className={`relative rounded-lg p-3 border flex flex-col gap-2 transition-all ${
        unlocked
          ? 'bg-[#1E293B] border-[#3B9EFF]/20'
          : 'bg-[#1E293B]/60 border-white/5 opacity-70'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 relative"
          style={{
            background: unlocked ? achievement.bgColor : 'rgba(100,116,139,0.1)',
          }}
        >
          {unlocked ? (
            <motion.div
              initial={{ rotate: -15 }}
              animate={{ rotate: 0 }}
              transition={{ ...SPRING_CONFIGS.bouncy }}
            >
              <Icon className="h-4 w-4" style={{ color: achievement.color }} />
            </motion.div>
          ) : (
            <Lock className="h-4 w-4 text-[#64748B]" />
          )}
          {unlocked && (
            <motion.span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center"
              style={{ background: achievement.color }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING_CONFIGS.bouncy, delay: 0.2 }}
            >
              <Check className="w-2 h-2 text-black" />
            </motion.span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold truncate ${unlocked ? 'text-white' : 'text-[#94A3B8]'}`}>
            {achievement.name}
          </p>
          <p className="text-[10px] text-[#64748B] truncate">{achievement.description}</p>
        </div>
      </div>

      {/* Progress Bar (only for incomplete) */}
      {!unlocked && (
        <div className="w-full">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] text-[#64748B] tabular-nums">
              {progress.current >= 1000
                ? `₹${(progress.current / 1000).toFixed(1)}K`
                : progress.current}
            </span>
            <span className="text-[9px] text-[#64748B] tabular-nums">
              {progress.target >= 1000
                ? `₹${(progress.target / 1000).toFixed(1)}K`
                : progress.target}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#0D1117] overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{
                background: achievement.color,
                opacity: 0.7,
              }}
              initial={{ width: '0%' }}
              animate={{
                width: `${Math.min(100, Math.round((progress.current / progress.target) * 100))}%`,
              }}
              transition={{ duration: 0.8, ease: 'easeOut' as const, delay: 0.3 }}
            />
          </div>
        </div>
      )}

      {/* Unlocked label */}
      {unlocked && (
        <div className="flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5" style={{ color: achievement.color }} />
          <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: achievement.color }}>
            Unlocked
          </span>
        </div>
      )}
    </motion.div>
  );
}

// ─── AccountSheet Component ─────────────────────────────────────────────────

export default function AccountSheet() {
  const isAccountSheetOpen = useUIStore((s) => s.isAccountSheetOpen);
  const closeAccountSheet = useUIStore((s) => s.closeAccountSheet);
  const openDepositModal = useUIStore((s) => s.openDepositModal);
  const openWithdrawModal = useUIStore((s) => s.openWithdrawModal);
  const openReferralModal = useUIStore((s) => s.openReferralModal);
  const addToast = useUIStore((s) => s.addToast);
  const setActiveTab = useUIStore((s) => s.setActiveTab);
  const isSimulatingLive = useUIStore((s) => s.isSimulatingLive);
  const setSimulatingLive = useUIStore((s) => s.setSimulatingLive);
  const showLiveActivity = useUIStore((s) => s.showLiveActivity);
  const setShowLiveActivity = useUIStore((s) => s.setShowLiveActivity);

  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const username = useUserStore((s) => s.username);
  const email = useUserStore((s) => s.email);
  const balance = useUserStore((s) => s.balance);
  const role = useUserStore((s) => s.role);
  const logout = useUserStore((s) => s.logout);
  const userId = useUserStore((s) => s.userId);
  const deposit = useUserStore((s) => s.deposit);

  const oddsFormat = usePreferencesStore((s) => s.oddsFormat);
  const setOddsFormat = usePreferencesStore((s) => s.setOddsFormat);

  // Cosmetic localStorage settings
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('nepxbet_notifications') !== 'false';
  });
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('nepxbet_sound') !== 'false';
  });
  const [language, setLanguage] = useState(() => {
    if (typeof window === 'undefined') return 'en';
    return localStorage.getItem('nepxbet_language') || 'en';
  });

  const handleToggleNotifications = useCallback((checked: boolean) => {
    setNotificationsEnabled(checked);
    try { localStorage.setItem('nepxbet_notifications', JSON.stringify(checked)); } catch { /* noop */ }
  }, []);

  const handleToggleSound = useCallback((checked: boolean) => {
    setSoundEffectsEnabled(checked);
    try { localStorage.setItem('nepxbet_sound', JSON.stringify(checked)); } catch { /* noop */ }
  }, []);

  const handleSetLanguage = useCallback((lang: string) => {
    setLanguage(lang);
    try { localStorage.setItem('nepxbet_language', lang); } catch { /* noop */ }
  }, []);

  // Password change state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handlePasswordChange = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    setIsChangingPassword(true);
    try {
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        addToast({ type: 'success', title: 'Password Updated', message: 'Your password has been changed successfully' });
        setShowPasswordForm(false);
        setCurrentPassword('');
        setNewPassword('');
      } else {
        addToast({ type: 'error', title: 'Error', message: data.error || 'Failed to change password' });
      }
    } catch {
      addToast({ type: 'error', title: 'Error', message: 'Network error' });
    } finally {
      setIsChangingPassword(false);
    }
  }, [currentPassword, newPassword, addToast]);
  const [quickDepositLoading, setQuickDepositLoading] = useState<string | null>(null);
  const QUICK_DEPOSIT_AMOUNTS = [500, 1000, 2000, 5000];

  const handleQuickDeposit = useCallback(
    (amount: number) => {
      if (quickDepositLoading) return;
      setQuickDepositLoading(`₹${amount.toLocaleString('en-IN')}`);
      // Simulate brief processing for UX feedback
      setTimeout(() => {
        deposit(amount);
        addToast({
          type: 'success',
          title: 'Deposit Successful',
          message: `₹${amount.toLocaleString('en-IN')} has been added to your wallet`,
        });
        setQuickDepositLoading(null);
      }, 600);
    },
    [quickDepositLoading, deposit, addToast],
  );

  // Member since from session (synchronous localStorage read, no effect needed)
  const createdAt = useMemo(() => {
    try {
      if (typeof window === 'undefined') return '';
      if (!isAuthenticated) return '';
      const session = getCurrentSession();
      return session?.createdAt || '';
    } catch {
      return '';
    }
  }, [isAuthenticated, isAccountSheetOpen]);

  // Animated balance counter
  const [displayBalance, setDisplayBalance] = useState(0);
  const prevBalanceRef = useRef(0);

  useEffect(() => {
    if (!isAccountSheetOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset animated counter when sheet closes
      setDisplayBalance(0);
      prevBalanceRef.current = 0;
      return;
    }
    const start = prevBalanceRef.current;
    const target = balance;
    if (start === target) return;
    const duration = 800;
    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayBalance(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        prevBalanceRef.current = target;
      }
    };
    requestAnimationFrame(animate);
  }, [isAccountSheetOpen, balance]);

  // Statistics from localStorage
  const stats = useMemo(() => {
    if (!userId) {
      return {
        totalBets: 0,
        totalWagered: 0,
        totalWon: 0,
        winRate: '0.0',
        casinoGames: 0,
        biggestWin: 0,
      };
    }
    const bets = getBets(userId);
    const wonBets = bets.filter((b) => b.status === 'won');
    const totalBets = bets.length;
    const totalWagered = bets.reduce((sum, b) => sum + b.totalStake, 0);
    const totalWon = wonBets.reduce((sum, b) => sum + b.potentialWin, 0);
    const biggestWin = wonBets.length > 0 ? Math.max(...wonBets.map((b) => b.potentialWin)) : 0;
    const winRate = totalBets > 0 ? ((wonBets.length / totalBets) * 100).toFixed(1) : '0.0';
    const casinoHistory = getCasinoHistory(userId);
    const casinoGames = casinoHistory.length;

    return { totalBets, totalWagered, totalWon, winRate, casinoGames, biggestWin };
  }, [userId, isAccountSheetOpen]);

  // Referral stats from localStorage
  const referralStats = useMemo<ReferralStats>(() => {
    if (!userId) return { code: '', totalReferrals: 0, totalEarned: 0, activeReferrals: 0 };
    return getReferralStats(userId);
  }, [userId, isAccountSheetOpen]);

  // Casino history data (derived from localStorage, re-compute when sheet opens)
  const casinoStats = useMemo<CasinoStats | null>(() => {
    if (!userId) return null;
    return getCasinoStats(userId);
  }, [userId, isAccountSheetOpen]);

  const casinoHistory = useMemo<CasinoGameResult[]>(() => {
    if (!userId) return [];
    return getCasinoHistory(userId).slice(0, 10);
  }, [userId, isAccountSheetOpen]);

  // Lock body scroll when open
  useEffect(() => {
    if (isAccountSheetOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isAccountSheetOpen]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeAccountSheet();
    },
    [closeAccountSheet]
  );

  const handleDeposit = useCallback(() => {
    closeAccountSheet();
    setTimeout(openDepositModal, 200);
  }, [closeAccountSheet, openDepositModal]);

  const handleWithdraw = useCallback(() => {
    closeAccountSheet();
    setTimeout(openWithdrawModal, 200);
  }, [closeAccountSheet, openWithdrawModal]);

  const handleHistory = useCallback(() => {
    closeAccountSheet();
    setTimeout(() => setActiveTab('my-bets'), 200);
  }, [closeAccountSheet, setActiveTab]);

  const handleOpenReferral = useCallback(() => {
    closeAccountSheet();
    setTimeout(openReferralModal, 200);
  }, [closeAccountSheet, openReferralModal]);

  const handleLogout = useCallback(() => {
    closeAccountSheet();
    logout();
    addToast({ type: 'success', title: 'Logged Out', message: 'You have been signed out' });
  }, [closeAccountSheet, logout, addToast]);

  const handleDeleteAccount = useCallback(() => {
    addToast({ type: 'info', title: 'Coming Soon', message: 'Account deletion will be available in a future update.' });
  }, [addToast]);

  // VIP level computation
  const vipInfo = useMemo(() => {
    if (!userId) return computeVipLevel('', 0, 0);
    return computeVipLevel(userId, stats.totalWagered, stats.totalBets);
  }, [userId, stats.totalWagered, stats.totalBets]);

  // Role badge config
  const roleConfig = useMemo(() => {
    switch (role) {
      case 'SUPERADMIN':
        return { label: 'SUPERADMIN', color: 'bg-[#3B9EFF]/20 text-[#3B9EFF] border-[#3B9EFF]/30' };
      case 'AGENT':
        return { label: 'AGENT', color: 'bg-[#1C6FBF]/20 text-[#1C6FBF] border-[#1C6FBF]/30' };
      case 'PLAYER':
      default:
        return { label: 'PLAYER', color: 'bg-white/10 text-[#94A3B8] border-white/10' };
    }
  }, [role]);

  return (
    <AnimatePresence>
      {isAccountSheetOpen && isAuthenticated && (
        <div className="fixed inset-0" style={{ zIndex: Z_INDEX.modal }}>
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: ANIMATION_TIMING.betslipOpen / 1000 }}
            className="absolute inset-0 bg-black/70"
            onClick={handleBackdropClick}
            aria-hidden="true"
          />

          {/* Sheet */}
          <motion.div
            variants={sheetVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-0 left-0 right-0 flex flex-col rounded-t-2xl mx-auto"
            style={{ maxWidth: '28rem', background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
            role="dialog"
            aria-modal="true"
            aria-label="Account"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Close button */}
            <div className="flex justify-end px-4 pb-1 flex-shrink-0">
              <button
                onClick={closeAccountSheet}
                className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Content */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="overflow-y-auto overscroll-contain px-6 pb-8 pt-2 max-h-[85vh] flex flex-col gap-5"
            >
              {/* ─── 1. VIP Profile Card ─────────────────────────────────── */}
              <motion.section
                variants={staggerItem}
                className="rounded-xl p-5 relative overflow-hidden"
                style={{
                  background: vipInfo.current.bgGradient,
                  border: `1px solid ${vipInfo.current.color}20`,
                }}
              >
                {/* Animated shimmer overlay */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(105deg, transparent 40%, ${vipInfo.current.color}08 45%, ${vipInfo.current.color}12 50%, ${vipInfo.current.color}08 55%, transparent 60%)`,
                    backgroundSize: '200% 100%',
                  }}
                  animate={{ backgroundPosition: ['200% 0', '-200% 0'] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                />
                {/* Decorative circles */}
                <div
                  className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-[0.06] pointer-events-none"
                  style={{ background: vipInfo.current.color, transform: 'translate(30%, -40%)' }}
                />
                <div
                  className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-[0.04] pointer-events-none"
                  style={{ background: vipInfo.current.color, transform: 'translate(-30%, 30%)' }}
                />
                <div className="relative z-10">
                  {/* Top: Avatar + Name + VIP Badge */}
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 p-[2.5px]"
                      style={{ background: `linear-gradient(135deg, ${vipInfo.current.color} 0%, ${vipInfo.current.color}88 100%)` }}
                    >
                      <div className="w-full h-full rounded-full flex items-center justify-center bg-[#1E293B]">
                        <span className="text-lg font-bold text-white">
                          {username?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-bold text-white truncate">{username}</h2>
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full"
                          style={{
                            background: `${vipInfo.current.color}20`,
                            color: vipInfo.current.color,
                            border: `1px solid ${vipInfo.current.color}30`,
                          }}
                        >
                          <span>{vipInfo.current.emoji}</span>
                          {vipInfo.current.name}
                        </motion.span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${roleConfig.color}`}
                        >
                          <Shield className="h-3 w-3" />
                          {roleConfig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Mail className="h-3 w-3 text-[#64748B]" />
                        <p className="text-xs text-[#94A3B8] truncate">{email}</p>
                      </div>
                      {createdAt && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <Calendar className="h-3 w-3 text-[#64748B]" />
                          <p className="text-[10px] text-[#64748B]">
                            Member since <ClientTime iso={createdAt} formatter={formatMemberSince} />
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Stats Row */}
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    <div className="text-center">
                      <p className="text-[10px] text-[#64748B]">Total Bets</p>
                      <p className="text-sm font-bold text-white tabular-nums">{stats.totalBets}</p>
                    </div>
                    <div className="text-center border-x border-white/5">
                      <p className="text-[10px] text-[#64748B]">Win Rate</p>
                      <p className="text-sm font-bold tabular-nums" style={{ color: vipInfo.current.color }}>
                        {stats.winRate}%
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-[#64748B]">Wagered</p>
                      <p className="text-sm font-bold text-white tabular-nums">{formatCompact(stats.totalWagered)}</p>
                    </div>
                  </div>
                  {/* VIP Progress */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5" style={{ color: vipInfo.current.color }} />
                        <span className="text-[10px] font-semibold text-[#94A3B8]">
                          {vipInfo.current.emoji} {vipInfo.current.name}
                          {vipInfo.next && <span className="text-[#64748B]"> → {vipInfo.next.emoji} {vipInfo.next.name}</span>}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold tabular-nums" style={{ color: vipInfo.current.color }}>
                        {vipInfo.points.toLocaleString('en-IN')} pts
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#0F172A] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          background: `linear-gradient(90deg, ${vipInfo.current.color}, ${vipInfo.current.color}AA)`,
                        }}
                        initial={{ width: 0 }}
                        animate={{ width: `${vipInfo.progress}%` }}
                        transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                      />
                    </div>
                    {vipInfo.next && (
                      <p className="text-[9px] text-[#64748B] mt-1.5">
                        {(vipInfo.next.pointsNeeded - vipInfo.points).toLocaleString('en-IN')} points to {vipInfo.next.name}
                      </p>
                    )}
                  </div>
                  {/* Quick Actions */}
                  <div className="flex gap-2 mt-4">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => addToast({ type: 'info', title: 'Coming Soon', message: 'Profile editing will be available soon' })}
                      className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-[11px] font-semibold text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <UserIcon className="h-3.5 w-3.5" />
                      Edit Profile
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setShowPasswordForm(!showPasswordForm)}
                      className={`flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                        showPasswordForm ? 'text-white bg-[#1C6FBF]' : 'text-[#94A3B8] bg-white/5 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Security
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleLogout}
                      className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-[11px] font-semibold text-red-400 bg-red-500/5 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </motion.button>
                  </div>

                  {/* Password Change Form */}
                  <AnimatePresence>
                    {showPasswordForm && (
                      <motion.form
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={handlePasswordChange}
                        className="mt-4 p-4 rounded-xl bg-[#0F172A] border border-[#1C6FBF]/20 flex flex-col gap-3 overflow-hidden"
                      >
                        <h4 className="text-xs font-bold text-[#1C6FBF] uppercase tracking-wider flex items-center gap-2">
                          <Shield className="w-3.5 h-3.5" />
                          Update Password
                        </h4>
                        <div className="space-y-2">
                          <input
                            type="password"
                            placeholder="Current Password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="w-full bg-[#1E293B] border border-white/5 rounded-lg px-3 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50"
                            required
                          />
                          <input
                            type="password"
                            placeholder="New Password (min 6 chars)"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full bg-[#1E293B] border border-white/5 rounded-lg px-3 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50"
                            required
                            minLength={6}
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={isChangingPassword}
                          className="w-full bg-[#1C6FBF] hover:bg-[#1C6FBF]/90 disabled:opacity-50 text-white text-[11px] font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          {isChangingPassword ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Confirm Change'}
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              </motion.section>

              {/* ─── Quick Deposit Shortcut ──────────────────────────────── */}
              <motion.section variants={staggerItem}>
                <div className="flex items-center gap-2 mb-2.5">
                  <Zap className="h-4 w-4 text-[#3B9EFF]" />
                  <p className="text-sm font-semibold text-white">Quick Deposit</p>
                </div>
                <div className="flex gap-2">
                  {QUICK_DEPOSIT_AMOUNTS.map((amount) => {
                    const label = `₹${amount.toLocaleString('en-IN')}`;
                    const isLoading = quickDepositLoading === label;
                    return (
                      <motion.button
                        key={amount}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleQuickDeposit(amount)}
                        disabled={!!quickDepositLoading}
                        className="flex-1 h-10 rounded-full text-xs font-bold tabular-nums transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          background: isLoading
                            ? 'rgba(28,111,191,0.3)'
                            : 'linear-gradient(135deg, #1C6FBF 0%, #3B9EFF 100%)',
                          color: '#FFFFFF',
                          border: '1px solid rgba(59,158,255,0.2)',
                        }}
                      >
                        {isLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Wallet className="w-3 h-3" />
                        )}
                        {label}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.section>

              {/* ─── 2. Balance Card ─────────────────────────────────────── */}
              <motion.section
                variants={staggerItem}
                className="rounded-xl p-5 relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, rgba(28,111,191,0.2) 0%, rgba(59,158,255,0.1) 100%)',
                  border: '1px solid rgba(28,111,191,0.15)',
                }}
              >
                {/* Decorative glow */}
                <div
                  className="absolute top-0 right-0 w-28 h-28 rounded-full opacity-[0.06]"
                  style={{ background: '#1C6FBF', transform: 'translate(30%, -30%)' }}
                />
                <div
                  className="absolute bottom-0 left-0 w-20 h-20 rounded-full opacity-[0.04]"
                  style={{ background: '#3B9EFF', transform: 'translate(-30%, 30%)' }}
                />

                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <Wallet className="h-4 w-4 text-[#94A3B8]" />
                    <span className="text-xs text-[#94A3B8]">Available Balance</span>
                  </div>
                  <p className="text-3xl font-bold tabular-nums tracking-tight" style={{ color: '#3B9EFF' }}>
                    {formatCurrency(displayBalance)}
                  </p>

                  <div className="grid grid-cols-3 gap-3 mt-4">
                    <button
                      onClick={handleDeposit}
                      className="h-11 rounded-lg flex flex-col items-center justify-center gap-1 text-xs font-semibold text-white transition-all hover:bg-white/10 active:scale-[0.97] bg-white/5"
                    >
                      <Wallet className="h-4 w-4" />
                      Deposit
                    </button>
                    <button
                      onClick={handleWithdraw}
                      className="h-11 rounded-lg flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[#94A3B8] transition-all hover:bg-white/10 hover:text-white active:scale-[0.97] bg-white/5"
                    >
                      <ArrowUpFromLine className="h-4 w-4" />
                      Withdraw
                    </button>
                    <button
                      onClick={handleHistory}
                      className="h-11 rounded-lg flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[#94A3B8] transition-all hover:bg-white/10 hover:text-white active:scale-[0.97] bg-white/5"
                    >
                      <Receipt className="h-4 w-4" />
                      History
                    </button>
                  </div>
                </div>
              </motion.section>

              {/* ─── 3. Statistics Grid (2x3) ────────────────────────────── */}
              <motion.section variants={staggerItem}>
                <div className="flex items-center gap-2 mb-3">
                  <Trophy className="h-4 w-4 text-[#94A3B8]" />
                  <p className="text-sm font-semibold text-white">Statistics</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Total Bets */}
                  <div className="bg-[#1E293B] rounded-lg p-3 flex items-center gap-3 border border-white/5">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(28,111,191,0.1)' }}>
                      <Target className="h-4 w-4" style={{ color: '#1C6FBF' }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Total Bets</p>
                      <p className="text-sm font-bold text-white tabular-nums">{stats.totalBets}</p>
                    </div>
                  </div>

                  {/* Total Wagered */}
                  <div className="bg-[#1E293B] rounded-lg p-3 flex items-center gap-3 border border-white/5">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59,158,255,0.1)' }}>
                      <DollarSign className="h-4 w-4" style={{ color: '#3B9EFF' }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Total Wagered</p>
                      <p className="text-sm font-bold text-white tabular-nums">{formatCompact(stats.totalWagered)}</p>
                    </div>
                  </div>

                  {/* Total Won */}
                  <div className="bg-[#1E293B] rounded-lg p-3 flex items-center gap-3 border border-white/5">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(34,197,94,0.1)' }}>
                      <TrendingUp className="h-4 w-4 text-green-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Total Won</p>
                      <p className="text-sm font-bold text-green-400 tabular-nums">{formatCompact(stats.totalWon)}</p>
                    </div>
                  </div>

                  {/* Win Rate */}
                  <div className="bg-[#1E293B] rounded-lg p-3 flex items-center gap-3 border border-white/5">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(28,111,191,0.1)' }}>
                      <TrendingUp className="h-4 w-4" style={{ color: '#1C6FBF' }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Win Rate</p>
                      <p className="text-sm font-bold text-white tabular-nums">{stats.winRate}%</p>
                    </div>
                  </div>

                  {/* Casino Games */}
                  <div className="bg-[#1E293B] rounded-lg p-3 flex items-center gap-3 border border-white/5">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(168,85,247,0.1)' }}>
                      <Gamepad2 className="h-4 w-4 text-purple-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Casino Games</p>
                      <p className="text-sm font-bold text-white tabular-nums">{stats.casinoGames}</p>
                    </div>
                  </div>

                  {/* Biggest Win */}
                  <div className="bg-[#1E293B] rounded-lg p-3 flex items-center gap-3 border border-white/5">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59,158,255,0.1)' }}>
                      <Flame className="h-4 w-4" style={{ color: '#3B9EFF' }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Biggest Win</p>
                      <p className="text-sm font-bold tabular-nums" style={{ color: '#3B9EFF' }}>
                        {stats.biggestWin > 0 ? formatCompact(stats.biggestWin) : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.section>

              {/* ─── 3b. Referral Program ────────────────────────────── */}
              <motion.section variants={staggerItem}>
                <div className="flex items-center gap-2 mb-3">
                  <Gift className="h-4 w-4" style={{ color: '#3B9EFF' }} />
                  <p className="text-sm font-semibold" style={{ color: '#3B9EFF' }}>Referral Program</p>
                </div>

                <div
                  className="rounded-xl p-4 relative overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, rgba(59,158,255,0.08) 0%, rgba(59,158,255,0.02) 100%)',
                    border: '1px solid rgba(59,158,255,0.15)',
                  }}
                >
                  {/* Decorative glow */}
                  <div
                    className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-[0.06] pointer-events-none"
                    style={{ background: '#3B9EFF', transform: 'translate(30%, -30%)' }}
                  />

                  <div className="relative z-10">
                    {/* Referral code row */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-[#64748B]">Your Code</p>
                        <p
                          className="text-base font-bold tracking-wider uppercase"
                          style={{ color: '#3B9EFF' }}
                        >
                          {referralStats.code || '---'}
                        </p>
                      </div>
                      <div className="flex gap-3 text-center">
                        <div>
                          <p className="text-[10px] text-[#64748B]">Friends</p>
                          <p className="text-sm font-bold text-white tabular-nums">{referralStats.totalReferrals}</p>
                        </div>
                        <div className="w-px bg-white/10" />
                        <div>
                          <p className="text-[10px] text-[#64748B]">Earned</p>
                          <p className="text-sm font-bold text-green-400 tabular-nums">{formatCurrency(referralStats.totalEarned)}</p>
                        </div>
                      </div>
                    </div>

                    {/* Invite button */}
                    <button
                      onClick={handleOpenReferral}
                      className="w-full h-10 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold transition-all active:scale-[0.97]"
                      style={{
                        background: 'linear-gradient(135deg, #3B9EFF 0%, #2563EB 100%)',
                        color: '#FFFFFF',
                      }}
                    >
                      <UserPlus className="h-4 w-4" />
                      Invite Friends — Earn ₹50/Referral
                    </button>
                  </div>
                </div>
              </motion.section>

              {/* ─── 4. Settings Section ─────────────────────────────────── */}
              <motion.section variants={staggerItem}>
                <div className="flex items-center gap-2 mb-3">
                  <Settings className="h-4 w-4 text-[#94A3B8]" />
                  <p className="text-sm font-semibold text-white">Settings</p>
                </div>

                <div className="space-y-2">
                  {/* Live Score Simulation */}
                  <div className="bg-[#1E293B] rounded-lg p-4 flex items-center justify-between gap-3 border border-white/5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: isSimulatingLive ? 'rgba(239,68,68,0.15)' : 'rgba(28,111,191,0.1)' }}
                      >
                        <Radio
                          className="h-4 w-4"
                          style={{ color: isSimulatingLive ? '#EF4444' : '#64748B' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white">Live Score Simulation</p>
                        <p className="text-[10px] text-[#64748B] mt-0.5">Auto-update scores & odds</p>
                      </div>
                    </div>
                    <Switch
                      checked={isSimulatingLive}
                      onCheckedChange={setSimulatingLive}
                      aria-label="Toggle live simulation"
                      className="data-[state=checked]:bg-red-500 flex-shrink-0"
                    />
                  </div>

                  {isSimulatingLive && (
                    <div className="flex items-center gap-2 px-2">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <p className="text-[10px] text-red-400">Simulation active — live matches are being updated</p>
                    </div>
                  )}

                  {/* Live Activity Feed */}
                  <div className="bg-[#1E293B] rounded-lg p-4 flex items-center justify-between gap-3 border border-white/5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: showLiveActivity ? 'rgba(59,158,255,0.1)' : 'rgba(100,116,139,0.1)' }}
                      >
                        <Activity
                          className="h-4 w-4"
                          style={{ color: showLiveActivity ? '#3B9EFF' : '#64748B' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white">Live Activity Feed</p>
                        <p className="text-[10px] text-[#64748B] mt-0.5">Show real-time bets & wins</p>
                      </div>
                    </div>
                    <Switch
                      checked={showLiveActivity}
                      onCheckedChange={setShowLiveActivity}
                      aria-label="Toggle live activity feed"
                      className="data-[state=checked]:bg-[#3B9EFF] flex-shrink-0"
                    />
                  </div>

                  {/* Notifications */}
                  <div className="bg-[#1E293B] rounded-lg p-4 flex items-center justify-between gap-3 border border-white/5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: notificationsEnabled ? 'rgba(28,111,191,0.1)' : 'rgba(100,116,139,0.1)' }}
                      >
                        <Bell
                          className="h-4 w-4"
                          style={{ color: notificationsEnabled ? '#1C6FBF' : '#64748B' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white">Notifications</p>
                        <p className="text-[10px] text-[#64748B] mt-0.5">Bet results & promotions</p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationsEnabled}
                      onCheckedChange={handleToggleNotifications}
                      aria-label="Toggle notifications"
                      className="data-[state=checked]:bg-[#1C6FBF] flex-shrink-0"
                    />
                  </div>

                  {/* Sound Effects */}
                  <div className="bg-[#1E293B] rounded-lg p-4 flex items-center justify-between gap-3 border border-white/5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: soundEffectsEnabled ? 'rgba(28,111,191,0.1)' : 'rgba(100,116,139,0.1)' }}
                      >
                        <Volume2
                          className="h-4 w-4"
                          style={{ color: soundEffectsEnabled ? '#1C6FBF' : '#64748B' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white">Sound Effects</p>
                        <p className="text-[10px] text-[#64748B] mt-0.5">Game sounds & alerts</p>
                      </div>
                    </div>
                    <Switch
                      checked={soundEffectsEnabled}
                      onCheckedChange={handleToggleSound}
                      aria-label="Toggle sound effects"
                      className="data-[state=checked]:bg-[#1C6FBF] flex-shrink-0"
                    />
                  </div>

                  {/* Language Selector */}
                  <div className="bg-[#1E293B] rounded-lg p-4 flex items-center justify-between gap-3 border border-white/5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(28,111,191,0.1)' }}>
                        <Globe className="h-4 w-4" style={{ color: '#1C6FBF' }} />
                      </div>
                      <p className="text-sm font-medium text-white">Language</p>
                    </div>
                    <div className="flex items-center gap-1 bg-[#0D1117] rounded-lg p-0.5">
                      {[
                        { code: 'en', label: 'EN' },
                        { code: 'hi', label: 'HI' },
                        { code: 'ne', label: 'NE' },
                      ].map((lang) => (
                        <button
                          key={lang.code}
                          onClick={() => handleSetLanguage(lang.code)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                            language === lang.code
                              ? 'bg-[#1C6FBF] text-white'
                              : 'text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Odds Format */}
                  <div className="bg-[#1E293B] rounded-lg p-4 flex items-center justify-between gap-3 border border-white/5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59,158,255,0.1)' }}>
                        <TrendingUp className="h-4 w-4" style={{ color: '#3B9EFF' }} />
                      </div>
                      <p className="text-sm font-medium text-white">Odds Format</p>
                    </div>
                    <div className="flex items-center gap-1 bg-[#0D1117] rounded-lg p-0.5">
                      {([
                        { value: 'decimal' as const, label: 'Dec' },
                        { value: 'fractional' as const, label: 'Frac' },
                        { value: 'american' as const, label: 'Amer' },
                      ]).map((fmt) => (
                        <button
                          key={fmt.value}
                          onClick={() => setOddsFormat(fmt.value)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                            oddsFormat === fmt.value
                              ? 'bg-[#1C6FBF] text-white'
                              : 'text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Currency Display */}
                  <div className="bg-[#1E293B] rounded-lg p-4 flex items-center justify-between gap-3 border border-white/5">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59,158,255,0.1)' }}>
                        <DollarSign className="h-4 w-4" style={{ color: '#3B9EFF' }} />
                      </div>
                      <p className="text-sm font-medium text-white">Currency</p>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0D1117]">
                      <span className="text-sm font-semibold text-white">INR</span>
                      <span className="text-sm text-[#94A3B8]">₹</span>
                    </div>
                  </div>
                </div>
              </motion.section>

              {/* ─── 5. Casino History ─────────────────────────────────── */}
              {isAuthenticated && userId && (
                <motion.section variants={staggerItem}>
                  <div className="flex items-center gap-2 mb-3">
                    <Gamepad2 className="h-4 w-4 text-[#94A3B8]" />
                    <p className="text-sm font-semibold text-white">Casino History</p>
                  </div>

                  {/* Casino Stats Grid */}
                  {casinoStats && casinoStats.totalGames > 0 && (
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <div className="bg-[#1E293B] rounded-lg p-3 flex flex-col items-center justify-center gap-1 border border-white/5">
                        <p className="text-[10px] text-[#94A3B8]">Games Played</p>
                        <p className="text-sm font-bold text-white tabular-nums">{casinoStats.totalGames}</p>
                      </div>
                      <div className="bg-[#1E293B] rounded-lg p-3 flex flex-col items-center justify-center gap-1 border border-white/5">
                        <p className="text-[10px] text-[#94A3B8]">Total Wagered</p>
                        <p className="text-sm font-bold text-white tabular-nums">{formatINR(casinoStats.totalWagered)}</p>
                      </div>
                      <div className="bg-[#1E293B] rounded-lg p-3 flex flex-col items-center justify-center gap-1 border border-white/5">
                        <p className="text-[10px] text-[#94A3B8]">Net Profit</p>
                        <p
                          className={`text-sm font-bold tabular-nums ${
                            casinoStats.netProfit > 0 ? 'text-green-400' : casinoStats.netProfit < 0 ? 'text-red-400' : 'text-white'
                          }`}
                        >
                          {formatINR(casinoStats.netProfit)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Recent Casino Games List */}
                  {casinoHistory.length > 0 ? (
                    <div className="space-y-1.5 max-h-[250px] overflow-y-auto no-scrollbar">
                      {casinoHistory.map((game) => {
                        const gameIcons: Record<string, string> = {
                          crash: '✈️',
                          dice: '🎲',
                          mines: '💣',
                          plinko: '⚪',
                        };
                        const gameLabel = game.game.charAt(0).toUpperCase() + game.game.slice(1);
                        return (
                          <div
                            key={game.id}
                            className={`flex items-center gap-3 rounded-lg p-3 border-l-2 bg-[#1E293B] border border-white/5 ${
                              game.won ? 'border-l-green-400' : 'border-l-red-400'
                            }`}
                          >
                            <span className="text-lg flex-shrink-0">{gameIcons[game.game] || '🎯'}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-white">{gameLabel}</p>
                              <p className="text-[10px] text-[#64748B] tabular-nums">
                                Bet: {formatINR(game.bet)} × {game.multiplier.toFixed(2)}x
                              </p>
                            </div>
                            <div className="flex flex-col items-end flex-shrink-0">
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                  game.won ? 'bg-green-400/10 text-green-400' : 'bg-red-400/10 text-red-400'
                                }`}
                              >
                                {game.won ? 'Won' : 'Lost'}
                              </span>
                              <p
                                className={`text-xs font-bold tabular-nums mt-0.5 ${
                                  game.won ? 'text-green-400' : 'text-[#64748B]'
                                }`}
                              >
                                {game.won ? `+${formatINR(game.payout)}` : `-${formatINR(game.bet)}`}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-[#1E293B] rounded-lg p-6 flex flex-col items-center justify-center border border-white/5">
                      <Gamepad2 className="h-8 w-8 text-[#64748B] mb-2" />
                      <p className="text-xs text-[#64748B]">No casino games played yet</p>
                    </div>
                  )}
                </motion.section>
              )}

              {/* ─── 6. Achievements ─────────────────────────────────────── */}
              <motion.section variants={staggerItem}>
                <button
                  onClick={() => {
                    closeAccountSheet();
                    setTimeout(() => useUIStore.getState().openAchievementCenter(), 200);
                  }}
                  className="w-full flex items-center justify-between bg-[#1E293B] rounded-lg p-3 border border-white/5 hover:bg-[#1E293B]/80 hover:border-[#FFB800]/20 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(255,184,0,0.15) 0%, rgba(255,140,0,0.08) 100%)' }}>
                      <Award className="h-4 w-4 text-[#FFB800]" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-white">Achievements</p>
                      <p className="text-[10px] text-[#64748B]">View all badges & rewards</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#64748B] group-hover:text-[#FFB800] transition-colors" />
                </button>
              </motion.section>
              {isAuthenticated && userId && <AchievementsSection userId={userId} />}

              {/* ─── 7. Danger Zone ──────────────────────────────────────── */}
              <motion.section variants={staggerItem}>
                <div className="border-t border-white/5 pt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Trash2 className="h-4 w-4 text-red-400" />
                    <p className="text-sm font-semibold text-red-400">Danger Zone</p>
                  </div>

                  <div className="space-y-2">
                    {/* Logout */}
                    <button
                      onClick={handleLogout}
                      className="w-full h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.97]"
                      style={{ background: '#F85149' }}
                    >
                      <LogOut className="h-4 w-4" />
                      Log Out
                    </button>

                    {/* Delete Account */}
                    <button
                      onClick={handleDeleteAccount}
                      className="w-full h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-all hover:bg-red-500/10 active:scale-[0.97]"
                      style={{
                        background: 'transparent',
                        border: '1px solid rgba(248,81,73,0.3)',
                        color: '#F85149',
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete Account
                    </button>
                  </div>
                </div>

                {/* App Version */}
                <div className="text-center py-3">
                  <p className="text-xs text-[#64748B]">Nepxbet v1.0.0</p>
                </div>
              </motion.section>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
