'use client';

import { createElement } from 'react';
import { motion } from 'framer-motion';
import {
  Trophy,
  CircleDot,
  Zap,
  Gamepad2,
  Swords,
  Shield,
  Target,
  Bike,
  Monitor,
  Disc,
  type LucideIcon,
} from 'lucide-react';
import { SPORTS_CATEGORIES } from '@/lib/constants';
import { SPRING_CONFIGS } from '@/lib/constants';

// ─── Icon Mapping ────────────────────────────────────────────────────────────

const ICON_MAP: Record<string, LucideIcon> = {
  CircleDot,
  Bat: CircleDot,
  Basketball: Disc,
  Trophy,
  Zap,
  Volleyball: CircleDot,
  Gamepad2,
  Diamond: CircleDot,
  Swords,
  Shield,
  Target,
  Bike,
  Monitor,
};

function getSportIcon(iconName: string): LucideIcon {
  return ICON_MAP[iconName] ?? CircleDot;
}

// ─── Sport Card ──────────────────────────────────────────────────────────────

function SportCard({
  name,
  icon,
  matchCount,
}: {
  name: string;
  icon: string;
  matchCount: number;
}) {
  const IconComponent = getSportIcon(icon);

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      className="flex flex-col items-center gap-2 min-w-[76px] flex-shrink-0 rounded-xl bg-[#161B22] p-3 border border-border-subtle hover:border-border-default hover:bg-[#1C2333] transition-colors duration-150"
    >
      <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center">
        {createElement(IconComponent, { className: 'w-5 h-5 text-brand-primary' })}
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <span className="text-[10px] font-medium text-text-primary leading-tight text-center">
          {name}
        </span>
        <span className="text-[9px] text-text-muted tabular-nums">
          {matchCount} matches
        </span>
      </div>
    </motion.button>
  );
}

// ─── Section Component ───────────────────────────────────────────────────────

export default function SportHighlightSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-brand-primary" />
          <h2 className="text-sm font-bold text-text-primary">Top Sports</h2>
        </div>
      </div>

      {/* Scrollable sport cards */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {SPORTS_CATEGORIES.map((sport, i) => (
          <motion.div
            key={sport.id}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              ...SPRING_CONFIGS.gentle,
              delay: i * 0.04,
            }}
          >
            <SportCard
              name={sport.name}
              icon={sport.icon}
              matchCount={sport.matchCount}
            />
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
