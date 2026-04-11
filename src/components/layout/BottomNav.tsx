'use client';

import { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Radio, Gamepad2, Gift, Receipt, Shield, Bell, Heart } from 'lucide-react';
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

const BASE_TABS: NavTab[] = [
  { id: 'sports', label: 'Sports', icon: Trophy },
  { id: 'live', label: 'Live', icon: Radio, badge: liveMatches.length },
  { id: 'favorites', label: 'Favs', icon: Heart },
  { id: 'casino', label: 'Casino', icon: Gamepad2 },
  { id: 'promotions', label: 'Promos', icon: Gift },
  { id: 'my-bets', label: 'My Bets', icon: Receipt },
];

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

// ─── Bottom Nav Component ───────────────────────────────────────────────────

export default function BottomNav() {
  const { activeTab, setActiveTab } = useUIStore();
  const selectionCount = useBettingStore((s) => s.selections.length);
  const role = useUserStore((s) => s.role);
  const userId = useUserStore((s) => s.userId);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const prevActiveTabRef = useRef(activeTab);
  const [agentPendingCount, setAgentPendingCount] = useState(0);
  const [pressingTab, setPressingTab] = useState<string | null>(null);

  // Simulated notification count (mock: 3 unread when logged in)
  const notificationCount = isAuthenticated ? 3 : 0;

  // Periodically check pending top-up requests for agents
  useEffect(() => {
    if (role !== 'AGENT' || !userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAgentPendingCount(0);
      return;
    }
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
    const interval = setInterval(check, 10000); // check every 10s instead of 5s
    return () => clearInterval(interval);
  }, [role, userId]);

  // Compute tabs dynamically based on user role
  const tabs = useMemo(() => {
    const dynamic: NavTab[] = [...BASE_TABS];
    if (role === 'AGENT') {
      dynamic.push({ id: 'agent' as ActiveTab, label: 'Agent', icon: Shield });
    } else if (role === 'SUPERADMIN') {
      dynamic.push({ id: 'admin' as ActiveTab, label: 'Admin', icon: Shield });
    }
    return dynamic;
  }, [role]);

  // Track which tab should play bounce animation
  const [bouncingTab, setBouncingTab] = useState<string | null>(null);

  useEffect(() => {
    if (prevActiveTabRef.current !== activeTab) {
      prevActiveTabRef.current = activeTab;
      const timer = setTimeout(() => setBouncingTab(null), 400);
      // Trigger bounce via timeout to avoid synchronous setState in effect
      const startTimer = setTimeout(() => setBouncingTab(activeTab), 0);
      return () => {
        clearTimeout(timer);
        clearTimeout(startTimer);
      };
    }
  }, [activeTab]);

  // Sliding indicator: compute position from active tab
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
    // Initial position after mount
    requestAnimationFrame(updateIndicator);
  }, [updateIndicator]);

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

      {/* Sliding indicator line with enhanced glow */}
      <span
        className="bottom-nav-indicator absolute top-0 h-[2px] rounded-full"
        style={{
          left: 0,
          width: 0,
          background: 'linear-gradient(90deg, transparent 0%, #1C6FBF 30%, #1C6FBF 70%, transparent 100%)',
          boxShadow: '0 0 10px rgba(28,111,191,0.5), 0 2px 20px rgba(28,111,191,0.2)',
          transition: 'left 0.35s cubic-bezier(0.4, 0, 0.2, 1), width 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />

      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        const isLast = tab === tabs[tabs.length - 1];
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
            transition={{
                            ...SPRING_CONFIGS.stiff,
            }}
            className={`
              relative flex flex-col items-center justify-center gap-0.5 w-full h-full
              text-xs font-medium transition-colors duration-200 cursor-pointer
              rounded-lg
              ${isActive
                ? 'text-[#1C6FBF]'
                : 'text-[#64748B] hover:text-[#94A3B8] hover:bg-white/5'
              }
            `}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
          >
            {/* Glow dot under active icon */}
            <AnimatePresence>
              {isActive && (
                <motion.span
                  className="absolute -bottom-0.5 w-5 h-1 rounded-full"
                  style={{ background: 'rgba(28,111,191,0.4)' }}
                  initial={{ opacity: 0, scaleX: 0.3 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  exit={{ opacity: 0, scaleX: 0.3 }}
                  transition={{
                                        ...SPRING_CONFIGS.gentle,
                  }}
                />
              )}
            </AnimatePresence>

            <div className="relative">
              <motion.div
                className={bouncingTab === tab.id ? 'nav-icon-bounce' : ''}
                variants={iconGlowVariants}
                animate={isActive ? 'active' : 'inactive'}
              >
                <Icon className="w-[18px] h-[18px]" />
              </motion.div>

              {/* Live count badge (red) */}
              {tab.badge !== undefined && tab.badge > 0 && (
                <motion.span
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
                  className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#3B9EFF] text-[9px] font-bold text-white leading-none"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ ...SPRING_CONFIGS.bouncy }}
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
      })}
    </nav>
  );
}
