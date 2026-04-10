'use client';

import { useRef, useEffect } from 'react';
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

  // Auto-scroll to active sport on mount
  useEffect(() => {
    const idx = SPORTS_CATEGORIES.findIndex((s) => s.slug === activeSport);
    if (idx >= 0 && scrollRef.current) {
      const tab = scrollRef.current.children[idx] as HTMLElement | undefined;
      tab?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeSport]);

  const visibleSports = SPORTS_CATEGORIES.slice(0, VISIBLE_COUNT);

  return (
    <nav
      className="sticky top-[48px] flex items-center h-[40px] bg-[#0F172A] border-b border-white/5 no-scrollbar overflow-x-auto"
      style={{ zIndex: Z_INDEX.sticky }}
    >
      <div ref={scrollRef} className="flex items-center gap-1 px-2 min-w-max">
        {visibleSports.map((sport) => {
          const isActive = activeSport === sport.slug;
          const Icon = getSportIcon(sport.icon);

          return (
            <button
              key={sport.id}
              onClick={() => setActiveSport(sport.slug)}
              className={`
                relative flex items-center gap-1.5 h-[34px] px-3 rounded-md
                text-sm font-medium whitespace-nowrap shrink-0
                transition-colors duration-150 btn-press cursor-pointer
                ${isActive
                  ? 'text-[#1C6FBF]'
                  : 'text-[#94A3B8] hover:text-[#FFFFFF] hover:bg-[#1E293B]'
                }
              `}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{sport.name}</span>
              <span
                className={`
                  text-[11px] leading-none px-1.5 py-0.5 rounded-full
                  ${isActive
                    ? 'bg-[#1C6FBF]/15 text-[#1C6FBF]'
                    : 'bg-white/5 text-[#64748B]'
                  }
                `}
              >
                {sport.matchCount}
              </span>

              {/* Active bottom border indicator */}
              {isActive && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-4 rounded-full bg-[#1C6FBF]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
