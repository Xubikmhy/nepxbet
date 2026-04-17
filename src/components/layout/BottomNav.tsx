'use client';

import { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Radio, Gamepad2, Gift, Receipt, Shield, Crown, ShoppingCart } from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { apiFetch } from '@/lib/api';
import type { LucideIcon } from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useBettingStore } from '@/store/useBettingStore';
import { Z_INDEX, SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';
import { liveMatches } from '@/lib/mockData';
import type { ActiveTab } from '@/types';

// ─── Tab definition ────────────────────────────────────────────────────────────

interface NavTab {
  id: ActiveTab;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

const LEFT_TABS: NavTab[] = [
  { id: 'sports', label: 'Sports', icon: Trophy },
  { id: 'live', label: 'Live', icon: Radio, badge: liveMatches.length },
  { id: 'favorites', label: 'Favs', icon: Gamepad2 },
];

const RIGHT_TABS: NavTab[] = [
  { id: 'casino', label: 'Casino', icon: Gamepad2 },
  { id: 'promotions', label: 'Promos', icon: Gift },
  { id: 'my-bets', label: 'My Bets', icon: Receipt },
];

// ─── VIP Level Config ──────────────────────────────────────────────────────────

const VIP_LEVEL_COLORS: Record<number, string> = {
  1: 'vip-level-1',
  2: 'vip-level-2',
  3: 'vip-level-3',
  4: 'vip-level-4',
  5: 'vip-level-5',
  6: 'vip-level-6',
  7: 'vip-level-7',
  8: 'vip-level-8',
  9: 'vip-level-9',
  10: 'vip-level-10',
};

function getVipLevelClass(level: number): string {
  return VIP_LEVEL_COLORS[level] || 'vip-level-1';
}

// ─── Animation Variants ─────────────────────────────────────────────────────

const iconGlowVariants = {
  inactive: {
    filter: 'drop-shadow(0 0 0px rgba(28,111,191,0))',
    transition: { duration: ANIMATION_TIMING.normal / 1000, ease: 'easeOut' as const },
  },
  active: {
    filter: 'drop-shadow(0 0 8px rgba(28,111,191,0.5))',
    transition: { duration: ANIMATION_TIMING.normal / 1000, ease: 'easeOut' as const },
  },
};

const pressVariants = {
  idle: { scale: 1 },
  pressing: { scale: 0.85 },
};

const centerBtnVariants = {
  idle: { scale: 1, y: 0 },
  pressing: { scale: 0.92, y: 0 },
  hover: { scale: 1.05, y: -2 },
};

// ─── Bottom Nav Component ───────────────────────────────────────────────────

export default function BottomNav() {
  const { activeTab, setActiveTab, openBetslip } = useUIStore();
  const selectionCount = useBettingStore((s) => s.selections.length);
  const role = useUserStore((s) => s.role);
  const userId = useUserStore((s) => s.userId);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const prevActiveTabRef = useRef(activeTab);
  const [agentPendingCount, setAgentPendingCount] = useState(0);
  const [pressingTab, setPressingTab] = useState<string | null>(null);
  const [pressingCenter, setPressingCenter] = useState(false);
  const [bouncingTab, setBouncingTab] = useState<string | null>(null);

  // ── VIP Level (mock: random 1–10, seeded by userId or a fixed value) ──
  const vipLevel = useMemo(() => {
    if (!isAuthenticated) return 0;
    // Deterministic "random" based on userId to keep it consistent per user
    const seed = userId || 'default-user';
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash) + seed.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash % 10) + 1; // 1–10
  }, [isAuthenticated, userId]);

  // ── Online Users Counter ──
  const [onlineCount, setOnlineCount] = useState(2.6);
  const onlineIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // Randomize initial value only on client to avoid hydration mismatch
    // Use setTimeout to avoid direct setState in effect (react-hooks lint rule)
    const timer = setTimeout(() => {
      const base = 2.4 + Math.random() * 0.7;
      setOnlineCount(parseFloat(base.toFixed(1)));
      setIsMounted(true);
    }, 0);

    onlineIntervalRef.current = setInterval(() => {
      setOnlineCount((prev) => {
        const delta = (Math.random() - 0.5) * 0.3;
        const next = Math.max(2.0, Math.min(3.5, prev + delta));
        return parseFloat(next.toFixed(1));
      });
    }, 30000);

    return () => {
      clearTimeout(timer);
      if (onlineIntervalRef.current) clearInterval(onlineIntervalRef.current);
    };
  }, []);

  // ── Periodically check pending top-up requests for agents ──
  const isAgent = role === 'AGENT' && !!userId;
  useEffect(() => {
    if (!isAgent) return;
    const check = async () => {
      try {
        const { data } = await apiFetch<Record<string, unknown>[]>('/api/topup');
        if (Array.isArray(data)) {
          const count = data.filter((r) => r.status === 'PENDING').length;
          setAgentPendingCount(count);
        }
      } catch {
        // silently fail
      }
    };
    check();
    const interval = setInterval(check, 10000);
    return () => clearInterval(interval);
  }, [isAgent]);

  // ── Compute right tabs dynamically based on user role ──
  const rightTabs = useMemo(() => {
    const dynamic: NavTab[] = [...RIGHT_TABS];
    if (role === 'AGENT') {
      dynamic.push({ id: 'agent' as ActiveTab, label: 'Agent', icon: Shield });
    } else if (role === 'SUPERADMIN') {
      dynamic.push({ id: 'admin' as ActiveTab, label: 'Admin', icon: Shield });
    }
    return dynamic;
  }, [role]);

  const allTabs = useMemo(() => [...LEFT_TABS, ...rightTabs], [rightTabs]);

  // ── Track which tab should play bounce animation ──
  useEffect(() => {
    if (prevActiveTabRef.current !== activeTab) {
      prevActiveTabRef.current = activeTab;
      const clearTimer = setTimeout(() => setBouncingTab(null), 400);
      const startTimer = setTimeout(() => setBouncingTab(activeTab), 0);
      return () => {
        clearTimeout(clearTimer);
        clearTimeout(startTimer);
      };
    }
  }, [activeTab]);

  // ── Spring scale badge key on selection count change ──
  const badgeKey = useMemo(() => {
    return selectionCount; // changes when selectionCount changes, triggers re-render for animation
  }, [selectionCount]);

  // ── Sliding indicator: compute position from active tab ──
  const updateIndicator = useCallback(() => {
    const btn = tabRefs.current[activeTab];
    const nav = navRef.current;
    if (!btn || !nav) return;

    const navRect = nav.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();

    const indicator = nav.querySelector('.bottom-nav-indicator') as HTMLElement;
    if (indicator) {
      indicator.style.left = `${btnRect.left - navRect.left + btnRect.width / 2 - 16}px`;
      indicator.style.width = '32px';
    }
  }, [activeTab]);

  useEffect(() => {
    requestAnimationFrame(updateIndicator);
  }, [updateIndicator]);

  // ── Helper: is the last tab (for notification badge) ──
  const lastTabId = allTabs[allTabs.length - 1]?.id;
  const notificationCount = isAuthenticated ? 3 : 0;

  // ── Render a single tab button ──
  const renderTab = (tab: NavTab) => {
    const isActive = activeTab === tab.id;
    const Icon = tab.icon;
    const isLast = tab.id === lastTabId;
    const isPressing = pressingTab === tab.id;

    // Show bet count badge on My Bets tab if there are selections
    const showBetBadge = tab.id === 'my-bets' && selectionCount > 0;
    // Show pending top-up count badge on Agent tab
    const showAgentBadge = tab.id === 'agent' && agentPendingCount > 0;

    return (
      <motion.button
        key={tab.id}
        ref={(el) => { tabRefs.current[tab.id] = el; }}
        onClick={() => setActiveTab(tab.id)}
        onTouchStart={() => setPressingTab(tab.id)}
        onTouchEnd={() => setPressingTab(null)}
        onMouseDown={() => setPressingTab(tab.id)}
        onMouseUp={() => setPressingTab(null)}
        onMouseLeave={() => setPressingTab(null)}
        variants={pressVariants}
        animate={isPressing ? 'pressing' : 'idle'}
        transition={{ ...SPRING_CONFIGS.stiff }}
        className={`
          relative flex flex-col items-center justify-center gap-0.5 w-full h-full
          text-[10px] font-medium transition-colors duration-200 cursor-pointer
          rounded-lg
          ${isActive
            ? 'text-[#1C6FBF]'
            : 'text-[#64748B] hover:text-[#94A3B8] hover:bg-white/5'
          }
        `}
        aria-label={tab.label}
        aria-current={isActive ? 'page' : undefined}
      >
        {/* Betslip pulsing dot on My Bets when selections exist */}
        {showBetBadge && (
          <span className="absolute top-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#1C6FBF] betslip-dot-glow" />
        )}

        <div className="relative">
          <motion.div
            className={bouncingTab === tab.id ? 'nav-icon-bounce' : ''}
            variants={iconGlowVariants}
            animate={isActive ? 'active' : 'inactive'}
          >
            <Icon className="w-[18px] h-[18px]" />
          </motion.div>

          {/* VIP badge overlay on Sports tab */}
          {tab.id === 'sports' && isAuthenticated && vipLevel > 0 && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...SPRING_CONFIGS.bouncy, delay: 0.5 }}
              className={`
                absolute -top-1.5 -right-3 flex items-center gap-0.5 px-1 py-px rounded-full
                ${getVipLevelClass(vipLevel)} text-[7px] font-bold text-black leading-none
                shadow-sm
              `}
            >
              <Crown className="w-[7px] h-[7px] text-black" />
              {vipLevel}
            </motion.span>
          )}

          {/* Live count badge (red) */}
          {tab.badge !== undefined && tab.badge > 0 && (
            <motion.span
              key={`live-${tab.badge}`}
              className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#FF4444] text-[9px] font-bold text-white leading-none"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING_CONFIGS.bouncy }}
            >
              {tab.badge}
            </motion.span>
          )}

          {/* Bet selection count badge (gold) */}
          {showBetBadge && (
            <motion.span
              key={`bet-${badgeKey}`}
              className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#FFB800] text-[9px] font-bold text-black leading-none"
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            >
              {selectionCount}
            </motion.span>
          )}

          {/* Agent pending top-up requests badge (red) */}
          {showAgentBadge && (
            <motion.span
              className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#FF4444] text-[9px] font-bold text-white leading-none"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING_CONFIGS.bouncy }}
            >
              {agentPendingCount}
            </motion.span>
          )}

          {/* Notification count badge on last tab (profile area) */}
          {isLast && notificationCount > 0 && !showBetBadge && !showAgentBadge && (
            <motion.span
              className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#1C6FBF] text-[9px] font-bold text-white leading-none"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING_CONFIGS.bouncy }}
            >
              {notificationCount}
            </motion.span>
          )}
        </div>

        <span>{tab.label}</span>
      </motion.button>
    );
  };

  return (
    <nav
      ref={navRef}
      className="fixed bottom-0 left-0 right-0 flex items-center justify-around min-h-[56px] bottom-nav-glass border-t border-white/[0.06]"
      style={{
        zIndex: Z_INDEX.fixed,
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Gradient overlay at top for content fade */}
      <div
        className="absolute bottom-full left-0 right-0 h-3 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, transparent 0%, rgba(15,23,42,0.4) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Online Users Counter - top edge */}
      <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
        <span className="online-counter-pulse inline-flex items-center gap-1 text-[9px] text-[#64748B] bg-[#0F172A]/90 backdrop-blur-sm px-2 py-0.5 rounded-full border border-white/5">
          <span className="w-1 h-1 rounded-full bg-emerald-500" />
          {onlineCount.toFixed(1)}K Online
        </span>
      </div>

      {/* Sliding indicator line with animated gradient */}
      <span
        className="bottom-nav-indicator active-tab-underline absolute top-0 h-[2px] rounded-full"
        style={{
          left: 0,
          width: 0,
          boxShadow: '0 0 10px rgba(28,111,191,0.5), 0 2px 20px rgba(28,111,191,0.2)',
          transition: 'left 0.35s cubic-bezier(0.4, 0, 0.2, 1), width 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />

      {/* Left tabs */}
      {LEFT_TABS.map(renderTab)}

      {/* Center Action Button (Betslip) */}
      <motion.button
        onClick={openBetslip}
        onTouchStart={() => setPressingCenter(true)}
        onTouchEnd={() => setPressingCenter(false)}
        onMouseDown={() => setPressingCenter(true)}
        onMouseUp={() => setPressingCenter(false)}
        onMouseLeave={() => setPressingCenter(false)}
        variants={centerBtnVariants}
        animate={pressingCenter ? 'pressing' : 'idle'}
        whileHover="hover"
        transition={{ ...SPRING_CONFIGS.stiff }}
        className="relative flex items-center justify-center w-12 h-12 -mt-3 rounded-full shadow-lg cursor-pointer"
        style={{
          background: 'linear-gradient(135deg, #1C6FBF, #3B9EFF)',
          boxShadow: '0 4px 20px rgba(28, 111, 191, 0.4), 0 2px 8px rgba(28, 111, 191, 0.3)',
        }}
        aria-label="Open betslip"
      >
        {/* Floating animation wrapper */}
        <span className="center-btn-float flex items-center justify-center w-full h-full">
          <ShoppingCart className="w-5 h-5 text-white" strokeWidth={2.2} />

          {/* Selection count gold badge */}
          <AnimatePresence>
            {selectionCount > 0 && (
              <motion.span
                key={`center-badge-${badgeKey}`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center px-1 rounded-full text-[10px] font-bold leading-none"
                style={{
                  background: 'linear-gradient(135deg, #FFB800, #FF8C00)',
                  color: '#000',
                  boxShadow: '0 2px 8px rgba(255, 184, 0, 0.5)',
                }}
              >
                {selectionCount}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </motion.button>

      {/* Right tabs */}
      {rightTabs.map(renderTab)}
    </nav>
  );
}
