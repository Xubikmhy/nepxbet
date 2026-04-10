'use client';

import { Trophy, Radio, Gamepad2, Gift, Receipt } from 'lucide-react';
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

const TABS: NavTab[] = [
  { id: 'sports', label: 'Sports', icon: Trophy },
  { id: 'live', label: 'Live', icon: Radio, badge: liveMatches.length },
  { id: 'casino', label: 'Casino', icon: Gamepad2 },
  { id: 'promotions', label: 'Promos', icon: Gift },
  { id: 'my-bets', label: 'My Bets', icon: Receipt },
];

export default function BottomNav() {
  const { activeTab, setActiveTab } = useUIStore();
  const selectionCount = useBettingStore((s) => s.selections.length);

  return (
    <nav
      className="safe-bottom fixed bottom-0 left-0 right-0 flex items-center justify-around h-[56px] bg-[#0F172A] border-t border-white/5"
      style={{ zIndex: Z_INDEX.fixed }}
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        // Show bet count badge on My Bets tab if there are selections
        const showBetBadge = tab.id === 'my-bets' && selectionCount > 0;

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              relative flex flex-col items-center justify-center gap-0.5 w-full h-full
              text-xs font-medium transition-colors duration-150 btn-press cursor-pointer
              ${isActive
                ? 'text-[#1C6FBF]'
                : 'text-[#64748B] hover:text-[#94A3B8]'
              }
            `}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
          >
            <div className="relative">
              <Icon className="w-[18px] h-[18px]" />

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
            </div>

            <span>{tab.label}</span>

            {/* Active indicator line */}
            {isActive && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-6 rounded-full bg-[#1C6FBF]" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
