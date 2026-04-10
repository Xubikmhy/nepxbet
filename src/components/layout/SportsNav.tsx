'use client';

import { useRef, useEffect, useCallback } from 'react';
import {
  CircleDot,
  Zap,
  Trophy,
  Gamepad2,
  Target,
  Monitor,
  Shield,
  Swords,
  Bike,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { SPORTS_CATEGORIES, Z_INDEX } from '@/lib/constants';

// ─── Icon map: string name → Lucide component ─────────────────────────────────
// Covers the first 8 sports + extra used icons. Falls back to CircleDot.

const ICON_MAP: Record<string, LucideIcon> = {
  CircleDot,
  Bat: Trophy,        // cricket → trophy fallback
  Basketball: Trophy, // lucide doesn't have Basketball
  Trophy,
  Zap,
  Volleyball: Trophy, // lucide doesn't have Volleyball
  Gamepad2,
  Baseball: Trophy,   // lucide doesn't have Baseball/Diamond
  Diamond: Trophy,
  Swords,
  Shield,
  Target,
  Bike,
  Monitor,
};

function getSportIcon(iconName: string): LucideIcon {
  return ICON_MAP[iconName] ?? CircleDot;
}

// ─── Number of visible tabs ────────────────────────────────────────────────────

const VISIBLE_COUNT = 8;

export default function SportsNav() {
  const { activeSport, setActiveSport } = useUIStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Auto-scroll to active sport on mount / change
  useEffect(() => {
    const idx = SPORTS_CATEGORIES.findIndex((s) => s.slug === activeSport);
    if (idx >= 0 && scrollRef.current) {
      const tab = scrollRef.current.children[idx] as HTMLElement | undefined;
      tab?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeSport]);

  // Sliding indicator position
  const updateIndicator = useCallback(() => {
    const btn = tabRefs.current[activeSport];
    const scroll = scrollRef.current;
    if (!btn || !scroll) return;

    const scrollRect = scroll.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();

    const indicator = scroll.querySelector('.sports-nav-indicator') as HTMLElement;
    if (indicator) {
      indicator.style.left = `${btnRect.left - scrollRect.left + btnRect.width / 2 - 14}px`;
      indicator.style.width = '28px';
    }
  }, [activeSport]);

  useEffect(() => {
    requestAnimationFrame(updateIndicator);
  }, [updateIndicator]);

  const visibleSports = SPORTS_CATEGORIES.slice(0, VISIBLE_COUNT);

  return (
    <nav
      className="sticky top-[48px] flex items-center h-[40px] bg-[#0F172A] no-scrollbar overflow-x-auto relative"
      style={{ zIndex: Z_INDEX.sticky }}
    >
      {/* Sliding bottom indicator — wider & more prominent */}
      <span
        className="sports-nav-indicator absolute bottom-0 h-[2.5px] rounded-full bg-[#1C6FBF]"
        style={{
          left: 0,
          width: 0,
          boxShadow: '0 0 8px rgba(28,111,191,0.6), 0 0 16px rgba(28,111,191,0.3)',
        }}
      />
      {/* Gradient separator between nav and content */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[6px] pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(15,23,42,0.6) 0%, transparent 100%)',
        }}
      />

      <div ref={scrollRef} className="relative flex items-center gap-1 px-2 min-w-max">
        {visibleSports.map((sport) => {
          const isActive = activeSport === sport.slug;
          const Icon = getSportIcon(sport.icon);

          return (
            <button
              key={sport.id}
              ref={(el) => { tabRefs.current[sport.slug] = el; }}
              onClick={() => setActiveSport(sport.slug)}
              className={`
                relative flex items-center gap-1.5 h-[34px] px-3 rounded-md
                text-sm font-medium whitespace-nowrap shrink-0
                transition-all duration-200 btn-press cursor-pointer
                ${isActive
                  ? 'text-[#1C6FBF] bg-[#1C6FBF]/10 shadow-[0_0_10px_rgba(28,111,191,0.2)]'
                  : 'text-[#94A3B8] hover:text-[#FFFFFF] hover:bg-[#1E293B]'
                }
              `}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{sport.name}</span>
              <span
                className={`
                  text-[11px] leading-none px-1.5 py-0.5 rounded-full transition-colors duration-200
                  ${isActive
                    ? 'bg-[#1C6FBF]/15 text-[#1C6FBF]'
                    : 'bg-white/5 text-[#64748B]'
                  }
                `}
              >
                {sport.matchCount}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
