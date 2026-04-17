'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trophy, ChevronRight, Sparkles, Lock } from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import {
  useAchievementStore,
  TIER_COLORS,
  CATEGORY_CONFIG,
} from '@/store/useAchievementStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';
import type { Achievement, AchievementCategory } from '@/store/useAchievementStore';

// ─── Animation Variants ──────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const panelVariants = {
  hidden: { x: '100%' },
  visible: {
    x: 0,
    transition: { ...SPRING_CONFIGS.smooth, damping: 30, stiffness: 300 },
  },
  exit: {
    x: '100%',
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
    transition: { staggerChildren: 0.04, delayChildren: 0.05 },
  },
};

const staggerItem = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: 'easeOut' as const },
  },
};

// ─── Category filter tabs ───────────────────────────────────────────────────

type FilterTab = 'all' | AchievementCategory;

const FILTER_TABS: { key: FilterTab; label: string; icon: string }[] = [
  { key: 'all',      label: 'All',      icon: '🏆' },
  { key: 'betting',  label: 'Betting',  icon: CATEGORY_CONFIG.betting.icon },
  { key: 'casino',   label: 'Casino',   icon: CATEGORY_CONFIG.casino.icon },
  { key: 'finance',  label: 'Finance',  icon: CATEGORY_CONFIG.finance.icon },
  { key: 'streak',   label: 'Streak',   icon: CATEGORY_CONFIG.streak.icon },
  { key: 'special',  label: 'Special',  icon: CATEGORY_CONFIG.special.icon },
];

// ─── Helper: format relative time ────────────────────────────────────────────

function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ─── Achievement Card ────────────────────────────────────────────────────────

function AchievementCard({
  achievement,
  isUnlocked,
  unlockDate,
}: {
  achievement: Achievement;
  isUnlocked: boolean;
  unlockDate?: number;
}) {
  const tier = TIER_COLORS[achievement.tier];

  return (
    <motion.div
      variants={staggerItem}
      whileTap={isUnlocked ? { scale: 0.98 } : undefined}
      className={`relative rounded-xl p-3 border transition-all ${
        isUnlocked
          ? 'bg-[#1E293B] cursor-default'
          : 'bg-[#1E293B]/50 border-white/5 opacity-60'
      }`}
      style={
        isUnlocked
          ? {
              borderColor: `${tier.color}33`,
              boxShadow: `0 0 20px ${tier.glow}, inset 0 1px 0 ${tier.color}11`,
            }
          : undefined
      }
    >
      {/* Icon + Info */}
      <div className="flex items-start gap-3">
        <div
          className="w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0 relative text-xl"
          style={{
            background: isUnlocked ? tier.bg : 'rgba(100,116,139,0.08)',
          }}
        >
          {isUnlocked ? (
            <motion.span
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ ...SPRING_CONFIGS.bouncy, delay: 0.1 }}
            >
              {achievement.icon}
            </motion.span>
          ) : achievement.isSecret ? (
            <span className="text-lg">❓</span>
          ) : (
            <Lock className="h-4 w-4 text-[#64748B]" />
          )}

          {/* Unlocked sparkle */}
          {isUnlocked && (
            <motion.div
              className="absolute -top-1 -right-1"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING_CONFIGS.bouncy, delay: 0.2 }}
            >
              <Sparkles
                className="w-3.5 h-3.5"
                style={{ color: tier.color }}
              />
            </motion.div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p
              className={`text-sm font-semibold truncate ${
                isUnlocked ? 'text-white' : 'text-[#94A3B8]'
              }`}
            >
              {achievement.isSecret && !isUnlocked
                ? '???'
                : achievement.name}
            </p>
          </div>
          <p className="text-xs text-[#64748B] truncate mt-0.5">
            {achievement.isSecret && !isUnlocked
              ? 'Keep playing to discover!'
              : achievement.description}
          </p>

          {/* Points badge */}
          <div className="flex items-center gap-2 mt-2">
            <span
              className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums"
              style={{
                color: tier.color,
                background: tier.bg,
                border: `1px solid ${tier.color}22`,
              }}
            >
              +{achievement.points} pts
            </span>
            <span
              className="text-[9px] font-medium px-1.5 py-0.5 rounded"
              style={{
                color: tier.color,
                background: `${tier.color}11`,
              }}
            >
              {tier.label}
            </span>
          </div>
        </div>
      </div>

      {/* Unlocked date */}
      {isUnlocked && unlockDate && (
        <p className="text-[10px] text-[#64748B] mt-2 tabular-nums pl-14">
          Unlocked {formatRelativeTime(unlockDate)}
        </p>
      )}

      {/* Condition hint for locked */}
      {!isUnlocked && !achievement.isSecret && achievement.condition && (
        <p className="text-[10px] text-[#475569] mt-2 pl-14 italic">
          {achievement.condition}
        </p>
      )}
    </motion.div>
  );
}

// ─── Recent Unlocks Section ─────────────────────────────────────────────────

function RecentUnlocks() {
  const { unlockedIds, unlockDates, achievements } = useAchievementStore();

  const recent = useMemo(() => {
    return Object.entries(unlockDates)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([id, date]) => {
        const ach = achievements.find((a) => a.id === id);
        return ach ? { achievement: ach, date } : null;
      })
      .filter(Boolean) as { achievement: Achievement; date: number }[];
  }, [unlockedIds, unlockDates, achievements]);

  if (recent.length === 0) return null;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="h-4 w-4 text-[#FFB800]" />
        <p className="text-sm font-semibold text-white">Recent Unlocks</p>
      </div>
      <div className="flex flex-col gap-2">
        {recent.map(({ achievement, date }) => (
          <div
            key={achievement.id}
            className="flex items-center gap-3 bg-[#1E293B] rounded-lg p-2.5 border border-white/5"
          >
            <span className="text-lg">{achievement.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {achievement.name}
              </p>
              <p className="text-[10px] text-[#64748B]">
                {formatRelativeTime(date)}
              </p>
            </div>
            <span
              className="text-[10px] font-bold tabular-nums"
              style={{ color: TIER_COLORS[achievement.tier].color }}
            >
              +{achievement.points}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Next Achievements Section ──────────────────────────────────────────────

function NextAchievements() {
  const { unlockedIds, achievements } = useAchievementStore();

  const next = useMemo(() => {
    return achievements
      .filter((a) => !unlockedIds.includes(a.id) && !a.isSecret)
      .slice(0, 3);
  }, [unlockedIds, achievements]);

  if (next.length === 0) return null;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <ChevronRight className="h-4 w-4 text-[#3B9EFF]" />
        <p className="text-sm font-semibold text-white">Next to Unlock</p>
      </div>
      <div className="flex flex-col gap-2">
        {next.map((ach) => (
          <div
            key={ach.id}
            className="flex items-center gap-3 bg-[#1E293B]/50 rounded-lg p-2.5 border border-white/5"
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-base bg-[#0F172A]"
            >
              {ach.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#94A3B8] truncate">
                {ach.name}
              </p>
              <p className="text-[10px] text-[#64748B]">
                {ach.condition || ach.description}
              </p>
            </div>
            <span
              className="text-[10px] font-bold tabular-nums"
              style={{ color: TIER_COLORS[ach.tier].color }}
            >
              +{ach.points}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Animated Points Counter ────────────────────────────────────────────────

function AnimatedPoints({ target }: { target: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (target === display) return;
    const duration = 600;
    const start = Date.now();
    const from = display;
    const animate = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [target]);

  return (
    <span className="tabular-nums font-bold">{display.toLocaleString()}</span>
  );
}

// ─── Main AchievementCenter Component ───────────────────────────────────────

export default function AchievementCenter() {
  const isOpen = useUIStore((s) => s.isAchievementCenterOpen);
  const close = useUIStore((s) => s.closeAchievementCenter);

  const {
    achievements,
    unlockedIds,
    unlockDates,
    points,
    isHydrated,
    hydrate,
  } = useAchievementStore();

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  // Hydrate from localStorage on mount
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Reset filter when opening — use ref to avoid stale closure
  const prevIsOpenRef = useRef(isOpen);
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset UI state when panel opens
      setActiveFilter('all');
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen]);

  // Lock body scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Filter achievements
  const filteredAchievements = useMemo(() => {
    if (activeFilter === 'all') return achievements;
    return achievements.filter((a) => a.category === activeFilter);
  }, [achievements, activeFilter]);

  // Sort: unlocked first (by date desc), then locked (by tier desc, then points desc)
  const sortedAchievements = useMemo(() => {
    const tierOrder: Record<string, number> = {
      platinum: 4,
      gold: 3,
      silver: 2,
      bronze: 1,
    };
    return [...filteredAchievements].sort((a, b) => {
      const aUnlocked = unlockedIds.includes(a.id);
      const bUnlocked = unlockedIds.includes(b.id);
      if (aUnlocked && !bUnlocked) return -1;
      if (!aUnlocked && bUnlocked) return 1;
      if (aUnlocked && bUnlocked) {
        return (unlockDates[b.id] ?? 0) - (unlockDates[a.id] ?? 0);
      }
      return (tierOrder[b.tier] ?? 0) - (tierOrder[a.tier] ?? 0) || b.points - a.points;
    });
  }, [filteredAchievements, unlockedIds, unlockDates]);

  const unlockedCount = unlockedIds.length;
  const totalCount = achievements.length;
  const completionPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0" style={{ zIndex: Z_INDEX.modal }}>
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: ANIMATION_TIMING.betslipOpen / 1000 }}
            className="absolute inset-0 bg-black/70"
            onClick={close}
            aria-hidden="true"
          />

          {/* Side Panel */}
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute top-0 right-0 bottom-0 w-full max-w-md flex flex-col"
            style={{
              background: '#0F172A',
              borderLeft: '1px solid rgba(255,255,255,0.05)',
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Achievement Center"
          >
            {/* ─── Header ─────────────────────────────────────── */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{
                    background: 'linear-gradient(135deg, #FFB800 0%, #FF8C00 100%)',
                  }}
                >
                  <Trophy className="h-4 w-4 text-black" />
                </div>
                <h2 className="text-lg font-bold text-white">Achievements</h2>
              </div>

              {/* Points Badge */}
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255,184,0,0.2) 0%, rgba(255,140,0,0.1) 100%)',
                    color: '#FFB800',
                    border: '1px solid rgba(255,184,0,0.3)',
                  }}
                >
                  <Sparkles className="w-3 h-3" />
                  <AnimatedPoints target={points} />
                  <span className="text-[#FFB800]/60">pts</span>
                </div>
                <button
                  onClick={close}
                  className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* ─── Overall Progress ────────────────────────────── */}
            <div className="px-4 pt-4 pb-3 flex-shrink-0">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-[#94A3B8]">
                  Overall Completion
                </p>
                <p className="text-xs font-semibold text-white tabular-nums">
                  {unlockedCount}/{totalCount} unlocked ({completionPct}%)
                </p>
              </div>
              <div className="w-full h-2 rounded-full bg-[#1E293B] overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, #1C6FBF 0%, #3B9EFF 50%, #FFB800 100%)',
                  }}
                  initial={{ width: '0%' }}
                  animate={{ width: `${completionPct}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' as const, delay: 0.2 }}
                />
              </div>
            </div>

            {/* ─── Category Filter Tabs ────────────────────────── */}
            <div className="px-4 pb-3 flex-shrink-0">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveFilter(tab.key)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex-shrink-0 ${
                        isActive
                          ? 'text-white'
                          : 'text-[#64748B] hover:text-[#94A3B8] hover:bg-white/5'
                      }`}
                      style={
                        isActive
                          ? {
                              background:
                                tab.key === 'all'
                                  ? 'linear-gradient(135deg, #1C6FBF 0%, #3B9EFF 100%)'
                                  : `${CATEGORY_CONFIG[tab.key as AchievementCategory]?.color}22`,
                              color:
                                tab.key === 'all'
                                  ? '#FFFFFF'
                                  : CATEGORY_CONFIG[tab.key as AchievementCategory]?.color,
                              border: `1px solid ${
                                tab.key === 'all'
                                  ? 'rgba(59,158,255,0.3)'
                                  : `${CATEGORY_CONFIG[tab.key as AchievementCategory]?.color}33`
                              }`,
                            }
                          : undefined
                      }
                    >
                      <span className="text-sm">{tab.icon}</span>
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ─── Scrollable Content ──────────────────────────── */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
              {isHydrated ? (
                <motion.div
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  key={activeFilter}
                  className="flex flex-col gap-4"
                >
                  {/* Recent Unlocks */}
                  {activeFilter === 'all' && <RecentUnlocks />}

                  {/* Achievement Grid (1 column on this side panel) */}
                  <section>
                    <div className="flex items-center gap-2 mb-3">
                      <Trophy className="h-4 w-4 text-[#94A3B8]" />
                      <p className="text-sm font-semibold text-white">
                        {activeFilter === 'all'
                          ? 'All Achievements'
                          : CATEGORY_CONFIG[activeFilter as AchievementCategory]?.label}
                      </p>
                      <span className="text-[10px] text-[#64748B] ml-auto tabular-nums">
                        {sortedAchievements.filter((a) => unlockedIds.includes(a.id)).length}/
                        {sortedAchievements.length}
                      </span>
                    </div>

                    <motion.div
                      className="grid grid-cols-1 gap-2.5"
                      variants={{
                        hidden: { opacity: 0 },
                        visible: {
                          opacity: 1,
                          transition: { staggerChildren: 0.03, delayChildren: 0.05 },
                        },
                      }}
                    >
                      {sortedAchievements.map((ach) => (
                        <AchievementCard
                          key={ach.id}
                          achievement={ach}
                          isUnlocked={unlockedIds.includes(ach.id)}
                          unlockDate={unlockDates[ach.id]}
                        />
                      ))}
                    </motion.div>
                  </section>

                  {/* Next to Unlock */}
                  {activeFilter === 'all' && <NextAchievements />}
                </motion.div>
              ) : (
                <div className="flex items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-[#3B9EFF] border-t-transparent" />
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
