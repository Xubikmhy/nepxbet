'use client';

import { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { Trophy, Radio, Gamepad2, Gift, Receipt, Shield } from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { getTopUpRequests } from '@/lib/localStorage';
import type { LucideIcon } from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useBettingStore } from '@/store/useBettingStore';
import { Z_INDEX } from '@/lib/constants';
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
  { id: 'casino', label: 'Casino', icon: Gamepad2 },
  { id: 'promotions', label: 'Promos', icon: Gift },
  { id: 'my-bets', label: 'My Bets', icon: Receipt },
];

export default function BottomNav() {
  const { activeTab, setActiveTab } = useUIStore();
  const selectionCount = useBettingStore((s) => s.selections.length);
  const role = useUserStore((s) => s.role);
  const userId = useUserStore((s) => s.userId);
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const prevActiveTabRef = useRef(activeTab);
  const [agentPendingCount, setAgentPendingCount] = useState(0);

  // Periodically check pending top-up requests for agents
  useEffect(() => {
    if (role !== 'AGENT' || !userId) {
      return;
    }
    const check = () => {
      const count = getTopUpRequests(userId).filter((r) => r.status === 'PENDING').length;
      setAgentPendingCount(count);
    };
    check();
    const interval = setInterval(check, 5000);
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
      indicator.style.left = `${btnRect.left - navRect.left + btnRect.width / 2 - 12}px`;
      indicator.style.width = '24px';
    }
  }, [activeTab]);

  useEffect(() => {
    // Initial position after mount
    requestAnimationFrame(updateIndicator);
  }, [updateIndicator]);

  return (
    <nav
      ref={navRef}
      className="safe-bottom fixed bottom-0 left-0 right-0 flex items-center justify-around h-[56px] bg-[#0F172A] border-t border-white/5"
      style={{ zIndex: Z_INDEX.fixed }}
    >
      {/* Sliding indicator line with glow */}
      <span
        className="bottom-nav-indicator absolute top-0 h-[2px] rounded-full bg-[#1C6FBF]"
        style={{
          left: 0,
          width: 0,
          transition: 'left 0.3s ease, width 0.3s ease',
          boxShadow: '0 0 8px rgba(28, 111, 191, 0.4)',
        }}
      />

      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        // Show bet count badge on My Bets tab if there are selections
        const showBetBadge = tab.id === 'my-bets' && selectionCount > 0;
        // Show pending top-up count badge on Agent tab
        const showAgentBadge = tab.id === 'agent' && agentPendingCount > 0;

        return (
          <button
            key={tab.id}
            ref={(el) => { tabRefs.current[tab.id] = el; }}
            onClick={() => setActiveTab(tab.id)}
            className={`
              relative flex flex-col items-center justify-center gap-0.5 w-full h-full
              text-xs font-medium transition-colors duration-150 btn-press cursor-pointer
              rounded-lg
              ${isActive
                ? 'text-[#1C6FBF]'
                : 'text-[#64748B] hover:text-[#94A3B8] hover:bg-white/5'
              }
            `}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
          >
            <div className="relative">
              <div className={bouncingTab === tab.id ? 'nav-icon-bounce' : ''}>
                <Icon className="w-[18px] h-[18px]" />
              </div>

              {/* Live count badge (red) */}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#FF4444] text-[9px] font-bold text-white leading-none">
                  {tab.badge}
                </span>
              )}

              {/* Bet selection count badge (gold) */}
              {showBetBadge && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#FFB800] text-[9px] font-bold text-black leading-none">
                  {selectionCount}
                </span>
              )}

              {/* Agent pending top-up requests badge (red) */}
              {showAgentBadge && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center px-1 rounded-full bg-[#FF4444] text-[9px] font-bold text-white leading-none">
                  {agentPendingCount}
                </span>
              )}
            </div>

            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
