'use client';

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  Lock,
  CalendarCheck,
  Flame,
  Sparkles,
  IndianRupee,
  Trophy,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';

// ─── Inline daily rewards (replaces @/lib/localStorage import) ──────────────

const DAILY_REWARD_AMOUNTS = [50, 75, 100, 150, 200, 300, 500] as const;
const DAILY_REWARD_TOTAL = 1375;

interface DailyRewardsData {
  lastClaimDate: string;
  currentStreak: number;
  totalClaimed: number;
  claimHistory: string[];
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

function lsSetItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable
  }
}

function getTodayStr(): string {
  return new Date().toISOString().split('T')[0];
}

function getYesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

function getDailyRewards(): DailyRewardsData {
  return lsGetItem<DailyRewardsData>('nepxbet_daily_rewards', {
    lastClaimDate: '',
    currentStreak: 0,
    totalClaimed: 0,
    claimHistory: [],
  });
}

function canClaimToday(): boolean {
  const data = getDailyRewards();
  return data.lastClaimDate !== getTodayStr();
}

function getCurrentStreakInfo(): { streak: number; canClaim: boolean; dayInCycle: number; nextReward: number } {
  const data = getDailyRewards();
  const today = getTodayStr();
  const yesterday = getYesterdayStr();

  let streak = data.currentStreak;
  let dayInCycle = streak;
  let canClaim = false;

  if (data.lastClaimDate === today) {
    dayInCycle = streak;
    canClaim = false;
  } else if (data.lastClaimDate === yesterday) {
    canClaim = true;
    if (streak >= 7) {
      dayInCycle = 1;
    } else {
      dayInCycle = streak + 1;
    }
  } else if (data.lastClaimDate === '') {
    canClaim = true;
    dayInCycle = 1;
  } else {
    canClaim = true;
    dayInCycle = 1;
  }

  const nextReward = DAILY_REWARD_AMOUNTS[(dayInCycle - 1) % 7] ?? 500;

  return { streak, canClaim, dayInCycle, nextReward };
}

function claimDailyReward(): { success: boolean; reward: number; newStreak: number } {
  const data = getDailyRewards();
  const today = getTodayStr();
  const yesterday = getYesterdayStr();

  if (data.lastClaimDate === today) {
    return { success: false, reward: 0, newStreak: data.currentStreak };
  }

  let newStreak: number;

  if (data.lastClaimDate === yesterday) {
    newStreak = data.currentStreak >= 7 ? 1 : data.currentStreak + 1;
  } else {
    newStreak = 1;
  }

  const reward = DAILY_REWARD_AMOUNTS[(newStreak - 1) % 7] ?? 500;

  const updated: DailyRewardsData = {
    lastClaimDate: today,
    currentStreak: newStreak,
    totalClaimed: data.totalClaimed + reward,
    claimHistory: [...data.claimHistory, today],
  };

  lsSetItem('nepxbet_daily_rewards', updated);

  return { success: true, reward, newStreak };
}

// ─── Animation Variants ──────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const drawerVariants = {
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
      staggerChildren: 0.06,
      delayChildren: 0.15,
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

// ─── Confetti Particle ───────────────────────────────────────────────────────

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  angle: number;
  velocity: number;
  rotate: number;
}

const CONFETTI_COLORS = ['#3B9EFF', '#FF6B00', '#1C6FBF', '#16A34A', '#E11D48', '#8B5CF6'];

function ConfettiOverlay({ active }: { active: boolean }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!active) {
      setParticles([]);
      return;
    }

    // Generate initial burst of particles
    const initial: Particle[] = Array.from({ length: 40 }, (_, i) => ({
      id: i,
      x: 50 + (Math.random() - 0.5) * 20, // center-ish
      y: 40,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      size: 4 + Math.random() * 6,
      angle: Math.random() * 360,
      velocity: 2 + Math.random() * 4,
      rotate: Math.random() * 360,
    }));

    setParticles(initial);

    let frame = 0;
    const animate = () => {
      frame++;
      setParticles((prev) =>
        prev
          .map((p) => ({
            ...p,
            y: p.y + p.velocity * 0.5,
            x: p.x + Math.sin(frame * 0.05 + p.id) * 0.5,
            rotate: p.rotate + p.velocity * 2,
            velocity: p.velocity + 0.08,
          }))
          .filter((p) => p.y < 120)
      );

      if (frame < 120) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [active]);

  return (
    <AnimatePresence>
      {particles.length > 0 && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
          {particles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute rounded-sm"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: `${p.size}px`,
                height: `${p.size * 0.6}px`,
                backgroundColor: p.color,
                transform: `rotate(${p.rotate}deg)`,
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}

// ─── Day Cell ────────────────────────────────────────────────────────────────

function DayCell({
  day,
  reward,
  status,
}: {
  day: number;
  reward: number;
  status: 'claimed' | 'available' | 'locked';
}) {
  const isClaimed = status === 'claimed';
  const isAvailable = status === 'available';
  const isLocked = status === 'locked';

  return (
    <motion.div
      className="flex flex-col items-center gap-1.5"
      variants={staggerItem}
    >
      {/* Circle */}
      <div
        className="relative w-14 h-14 rounded-full flex items-center justify-center"
        style={{
          background: isClaimed
            ? 'rgba(22,163,74,0.15)'
            : isAvailable
              ? 'linear-gradient(135deg, #3B9EFF 0%, #2563EB 100%)'
              : 'rgba(255,255,255,0.05)',
          border: isAvailable
            ? '2px solid #3B9EFF'
            : isClaimed
              ? '2px solid rgba(22,163,74,0.4)'
              : '2px solid rgba(255,255,255,0.08)',
          boxShadow: isAvailable
            ? '0 0 20px rgba(59,158,255,0.3), 0 0 40px rgba(59,158,255,0.1)'
            : 'none',
        }}
      >
        {isClaimed && (
          <Check className="w-6 h-6 text-[#16A34A]" />
        )}
        {isAvailable && (
          <IndianRupee className="w-5 h-5 text-[#0F172A]" strokeWidth={2.5} />
        )}
        {isLocked && (
          <Lock className="w-4 h-4 text-[#475569]" />
        )}

        {/* Pulsing ring for available */}
        {isAvailable && (
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{ border: '2px solid rgba(59,158,255,0.5)' }}
            animate={{
              scale: [1, 1.25, 1],
              opacity: [0.6, 0, 0.6],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut' as const,
            }}
          />
        )}
      </div>

      {/* Day label */}
      <span
        className="text-[10px] font-semibold"
        style={{
          color: isAvailable ? '#3B9EFF' : isClaimed ? '#16A34A' : '#475569',
        }}
      >
        Day {day}
      </span>

      {/* Amount */}
      <span
        className="text-xs font-bold tabular-nums"
        style={{
          color: isAvailable ? '#3B9EFF' : isClaimed ? '#94A3B8' : '#334155',
        }}
      >
        ₹{reward}
      </span>
    </motion.div>
  );
}

// ─── DailyRewardsModal Component ─────────────────────────────────────────────

export default function DailyRewardsModal() {
  const isDailyRewardsOpen = useUIStore((s) => s.isDailyRewardsOpen);
  const closeDailyRewards = useUIStore((s) => s.closeDailyRewards);
  const addToast = useUIStore((s) => s.addToast);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const userId = useUserStore((s) => s.userId);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const balance = useUserStore((s) => s.balance);

  const [showConfetti, setShowConfetti] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Compute streak info (re-read on every render to stay in sync)
  const streakInfo = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    refreshKey;
    return getCurrentStreakInfo();
  }, [refreshKey, isDailyRewardsOpen]);

  const rewardsData = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    refreshKey;
    return getDailyRewards();
  }, [refreshKey]);

  // Determine status for each day
  const dayStatuses = useMemo(() => {
    const statuses: Array<'claimed' | 'available' | 'locked'> = [];

    for (let i = 0; i < 7; i++) {
      if (streakInfo.canClaim && streakInfo.dayInCycle === i + 1) {
        statuses.push('available');
      } else if (!streakInfo.canClaim && rewardsData.lastClaimDate) {
        // Today already claimed
        if (i < rewardsData.currentStreak) {
          statuses.push('claimed');
        } else {
          statuses.push('locked');
        }
      } else {
        // Can claim but this is not the current day
        if (i < rewardsData.currentStreak) {
          statuses.push('claimed');
        } else if (i + 1 < streakInfo.dayInCycle) {
          // This shouldn't normally happen, but treat as locked
          statuses.push('locked');
        } else if (i + 1 === streakInfo.dayInCycle) {
          statuses.push('available');
        } else {
          statuses.push('locked');
        }
      }
    }

    return statuses;
  }, [streakInfo, rewardsData]);

  // Auto-open once per day if not claimed and user is logged in
  useEffect(() => {
    if (!isAuthenticated) return;
    const autoOpenKey = 'nepxbet_daily_rewards_auto_shown';
    const today = new Date().toISOString().split('T')[0];

    try {
      const lastShown = localStorage.getItem(autoOpenKey);
      if (lastShown !== today && canClaimToday()) {
        // Delay auto-open slightly so the page has time to render
        const timer = setTimeout(() => {
          useUIStore.getState().openDailyRewards();
          localStorage.setItem(autoOpenKey, today);
        }, 1500);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  // Body scroll lock
  useEffect(() => {
    if (isDailyRewardsOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isDailyRewardsOpen]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeDailyRewards();
    },
    [closeDailyRewards]
  );

  const handleClaim = useCallback(() => {
    if (claiming) return;

    setClaiming(true);

    const result = claimDailyReward();

    if (result.success) {
      // Credit reward directly to balance (server-side top-up not needed for daily rewards)
      updateBalance(balance + result.reward);

      // Show confetti
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2500);

      // Toast
      addToast({
        type: 'success',
        title: `₹${result.reward} Claimed!`,
        message: `Day ${result.newStreak} of 7 reward added to your balance`,
      });

      // Refresh local state
      setRefreshKey((k) => k + 1);
    } else {
      addToast({
        type: 'warning',
        title: 'Already Claimed',
        message: 'You already claimed your reward today. Come back tomorrow!',
      });
    }

    setClaiming(false);
  }, [claiming, updateBalance, balance, addToast]);

  // Progress bar calculation
  const progressPercent = streakInfo.canClaim
    ? ((streakInfo.dayInCycle - 1) / 7) * 100
    : (rewardsData.currentStreak / 7) * 100;

  if (!isAuthenticated) return null;

  return (
    <AnimatePresence>
      {isDailyRewardsOpen && (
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

          {/* Modal Card */}
          <motion.div
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-0 left-0 right-0 flex flex-col rounded-t-2xl mx-auto"
            style={{ maxWidth: '28rem', background: '#0F172A' }}
            role="dialog"
            aria-modal="true"
            aria-label="Daily Rewards"
          >
            {/* Confetti overlay */}
            <ConfettiOverlay active={showConfetti} />

            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0 relative z-10">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pb-2 flex-shrink-0 relative z-10">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(59,158,255,0.15)' }}
                >
                  <CalendarCheck className="h-5 w-5" style={{ color: '#3B9EFF' }} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Daily Rewards</h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    {streakInfo.canClaim
                      ? `Claim your Day ${streakInfo.dayInCycle} reward!`
                      : rewardsData.currentStreak >= 7
                        ? 'Complete! Streak resets tomorrow'
                        : 'Come back tomorrow for your next reward'}
                  </p>
                </div>
              </div>
              <button
                onClick={closeDailyRewards}
                className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors active:scale-[0.97] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="overflow-y-auto overscroll-contain px-5 pb-8 flex-1 relative z-10"
            >
              {/* ─── Streak Banner ─────────────────────────────────────── */}
              <motion.div
                variants={staggerItem}
                className="rounded-xl p-4 mt-2 relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, rgba(59,158,255,0.12) 0%, rgba(255,107,0,0.06) 100%)',
                  border: '1px solid rgba(59,158,255,0.2)',
                }}
              >
                <div
                  className="absolute top-0 right-0 w-28 h-28 rounded-full opacity-[0.05] pointer-events-none"
                  style={{ background: '#3B9EFF', transform: 'translate(30%, -30%)' }}
                />
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ background: 'rgba(59,158,255,0.15)' }}
                    >
                      <Flame className="h-5 w-5" style={{ color: '#3B9EFF' }} />
                    </div>
                    <div>
                      <p className="text-xs text-[#94A3B8]">Current Streak</p>
                      <p className="text-lg font-bold text-white tabular-nums">
                        {streakInfo.canClaim
                          ? `${Math.max(rewardsData.currentStreak, 0)}/7 days`
                          : `${rewardsData.currentStreak}/7 days`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[#64748B]">Total Earned</p>
                    <p className="text-sm font-bold text-white tabular-nums">
                      ₹{rewardsData.totalClaimed.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3">
                  <div
                    className="w-full h-1.5 rounded-full overflow-hidden"
                    style={{ background: 'rgba(255,255,255,0.08)' }}
                  >
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: 'linear-gradient(90deg, #16A34A, #3B9EFF)' }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(progressPercent, 100)}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' as const, delay: 0.3 }}
                    />
                  </div>
                </div>
              </motion.div>

              {/* ─── 7-Day Calendar ────────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4" style={{ color: '#3B9EFF' }} />
                    7-Day Reward Calendar
                  </p>
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-[#3B9EFF]" />
                    <span className="text-[10px] font-semibold text-[#3B9EFF] tabular-nums">
                      Total: ₹{DAILY_REWARD_TOTAL.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Day cells - scrollable on small screens */}
                <div className="grid grid-cols-7 gap-y-3 justify-items-center">
                  {DAILY_REWARD_AMOUNTS.map((amount, i) => (
                    <DayCell
                      key={i}
                      day={i + 1}
                      reward={amount}
                      status={dayStatuses[i]}
                    />
                  ))}
                </div>

                {/* Connecting line between claimed days */}
                <div className="relative h-0.5 mt-0 mx-auto" style={{ maxWidth: 'calc(100% - 40px)' }}>
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'rgba(255,255,255,0.05)' }}
                  />
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ background: rewardsData.currentStreak > 0 ? 'linear-gradient(90deg, #16A34A, #3B9EFF)' : 'transparent' }}
                    initial={{ width: 0 }}
                    animate={{
                      width: `${(Math.min(rewardsData.currentStreak, 7) / 7) * 100}%`,
                    }}
                    transition={{ duration: 0.8, ease: 'easeOut' as const, delay: 0.4 }}
                  />
                </div>
              </motion.div>

              {/* ─── Claim Button ──────────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-5">
                {streakInfo.canClaim ? (
                  <motion.button
                    onClick={handleClaim}
                    disabled={claiming}
                    className="w-full h-12 rounded-xl flex items-center justify-center gap-2 text-base font-bold transition-all active:scale-[0.97] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: 'linear-gradient(135deg, #3B9EFF 0%, #2563EB 100%)',
                      color: '#FFFFFF',
                      boxShadow: '0 0 20px rgba(59,158,255,0.3), 0 4px 12px rgba(59,158,255,0.2)',
                    }}
                    whileTap={{ scale: 0.97 }}
                  >
                    {claiming ? (
                      <motion.div
                        className="w-5 h-5 border-2 border-[#0F172A]/30 border-t-[#0F172A] rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' as const }}
                      />
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Claim ₹{streakInfo.nextReward}
                      </>
                    )}
                  </motion.button>
                ) : (
                  <div
                    className="w-full h-12 rounded-xl flex items-center justify-center gap-2"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <Check className="w-4 h-4 text-[#16A34A]" />
                    <span className="text-sm font-semibold text-[#94A3B8]">
                      Today&apos;s reward claimed — see you tomorrow!
                    </span>
                  </div>
                )}
              </motion.div>

              {/* ─── Info ─────────────────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-4">
                <div
                  className="rounded-xl p-3.5"
                  style={{ background: 'rgba(28,111,191,0.08)', border: '1px solid rgba(28,111,191,0.15)' }}
                >
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    <span className="font-semibold text-white">How it works:</span> Check in daily to build your streak. Miss a day and the streak resets to Day 1.
                    Complete all 7 days to earn <span className="font-semibold" style={{ color: '#3B9EFF' }}>₹{DAILY_REWARD_TOTAL.toLocaleString('en-IN')}</span> total!
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
