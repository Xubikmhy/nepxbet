'use client';

import { useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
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

  // Auto-scroll to active sport on mount / change with momentum
  useEffect(() => {
    const idx = SPORTS_CATEGORIES.findIndex((s) => s.slug === activeSport);
    if (idx >= 0 && scrollRef.current) {
      const tab = scrollRef.current.children[idx] as HTMLElement | undefined;
      tab?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeSport]);

  // Enable momentum scrolling
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      (el.style as any).webkitOverflowScrolling = 'touch';
      el.style.scrollSnapType = 'x mandatory';
    }
  }, []);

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
      {/* Sliding bottom indicator — wider & more prominent with animated glow */}
      <span
        className="sports-nav-indicator absolute bottom-0 h-[3px] rounded-full bg-[#1C6FBF]"
        style={{
          left: 0,
          width: 0,
          boxShadow: '0 0 10px rgba(28,111,191,0.7), 0 0 20px rgba(28,111,191,0.4), 0 2px 6px rgba(28,111,191,0.3)',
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
        {visibleSports.map((sport, index) => {
          const isActive = activeSport === sport.slug;
          const Icon = getSportIcon(sport.icon);

          return (
            <motion.button
              key={sport.id}
              ref={(el) => { tabRefs.current[sport.slug] = el; }}
              onClick={() => setActiveSport(sport.slug)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring' as const, stiffness: 400, damping: 25 }}
              className={`
                relative flex items-center gap-1.5 h-[34px] px-3 rounded-md
                text-sm font-medium whitespace-nowrap shrink-0
                transition-all duration-250 cursor-pointer
                ${isActive
                  ? 'text-[#1C6FBF] bg-[#1C6FBF]/10 shadow-[0_0_12px_rgba(28,111,191,0.25)]'
                  : 'text-[#94A3B8] hover:text-[#FFFFFF] hover:bg-[#1E293B]/80'
                }
              `}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{sport.name}</span>
              <span
                className={`
                  text-[11px] leading-none px-1.5 py-0.5 rounded-full transition-all duration-250
                  ${isActive
                    ? 'bg-[#1C6FBF]/15 text-[#1C6FBF] font-semibold'
                    : 'bg-white/5 text-[#64748B]'
                  }
                `}
              >
                {sport.matchCount}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
