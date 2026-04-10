'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Radio,
  TrendingUp,
  ArrowUpRight,
  CircleDot,
  Trophy,
  Gamepad2,
  Disc,
  Dice1,
  ClipboardCheck,
  MonitorPlay,
  type LucideIcon,
} from 'lucide-react';
import { useMatchStore } from '@/store/useMatchStore';
import { useUIStore } from '@/store/useUIStore';
import { SportId } from '@/types';
import { SPORTS_CATEGORIES } from '@/lib/constants';

interface QuickItem {
  label: string;
  icon: LucideIcon;
  gradient: string;
  getCount: () => number;
}

const QUICK_ITEMS: QuickItem[] = [
  {
    label: 'Live',
    icon: Radio,
    gradient: 'from-red-950/30 to-transparent',
    getCount: () => 0, // computed dynamically via store
  },
  {
    label: 'Popular',
    icon: TrendingUp,
    gradient: 'from-orange-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'High Odds',
    icon: ArrowUpRight,
    gradient: 'from-amber-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'Cricket',
    icon: CircleDot,
    gradient: 'from-blue-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'Football',
    icon: Trophy,
    gradient: 'from-green-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'Tennis',
    icon: Gamepad2,
    gradient: 'from-yellow-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'Basketball',
    icon: Disc,
    gradient: 'from-rose-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'Casino',
    icon: Dice1,
    gradient: 'from-purple-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'Results',
    icon: ClipboardCheck,
    gradient: 'from-emerald-950/30 to-transparent',
    getCount: () => 0,
  },
  {
    label: 'Virtuals',
    icon: MonitorPlay,
    gradient: 'from-cyan-950/30 to-transparent',
    getCount: () => 0,
  },
];

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.3, ease: 'easeOut' },
  }),
};

// ─── Map quick-access labels to sport slugs ─────────────────────────────────

const LABEL_TO_SPORT_SLUG: Record<string, string> = {
  Cricket: 'cricket',
  Football: 'football',
  Tennis: 'tennis',
  Basketball: 'basketball',
};

export default function QuickAccessGrid() {
  const matchesMap = useMatchStore((s) => s.matches);
  const liveMatchIds = useMatchStore((s) => s.liveMatchIds);
  const featuredIds = useMatchStore((s) => s.featuredMatchIds);
  const { setActiveTab, setMatchFilter, setActiveSport, addToast } = useUIStore();

  const allMatches = useMemo(
    () => Object.values(matchesMap),
    [matchesMap]
  );

  const matchCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Live: liveMatchIds.length,
      Popular: featuredIds.length,
      'High Odds': 0,
      Cricket: allMatches.filter((m) => m.sportId === SportId.Cricket).length,
      Football: allMatches.filter((m) => m.sportId === SportId.Football).length,
      Tennis: allMatches.filter((m) => m.sportId === SportId.Tennis).length,
      Basketball: allMatches.filter((m) => m.sportId === SportId.Basketball).length,
      Casino: 0,
      Results: allMatches.filter((m) => m.status === 'finished').length,
      Virtuals: SPORTS_CATEGORIES.find((s) => s.id === SportId.Virtuals)?.matchCount ?? 120,
    };

    // High Odds: matches with at least one outcome > 5.0
    counts['High Odds'] = allMatches.filter((m) =>
      m.markets.some((market) =>
        market.outcomes.some((o) => o.odds >= 5.0 && !o.suspended)
      )
    ).length;

    return counts;
  }, [allMatches, liveMatchIds, featuredIds]);

  const handleQuickAccess = (label: string) => {
    switch (label) {
      case 'Live':
        setActiveTab('live');
        break;
      case 'Popular':
        setMatchFilter('popular');
        setActiveTab('sports');
        break;
      case 'High Odds':
        setMatchFilter('high-odds');
        setActiveTab('sports');
        break;
      case 'Casino':
        setActiveTab('casino');
        break;
      case 'Results':
        setMatchFilter('all');
        addToast({ type: 'info', title: 'Coming soon', message: 'Results feature is under development.' });
        break;
      case 'Virtuals':
        addToast({ type: 'info', title: 'Coming soon', message: 'Virtuals feature is under development.' });
        break;
      default: {
        const slug = LABEL_TO_SPORT_SLUG[label];
        if (slug) {
          setActiveSport(slug);
          setActiveTab('sports');
          setMatchFilter('all');
        }
        break;
      }
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 sm:gap-3">
        {QUICK_ITEMS.map((item, i) => {
          const Icon = item.icon;
          const count = matchCounts[item.label] ?? 0;
          return (
            <motion.button
              key={item.label}
              custom={i}
              variants={itemVariants}
              initial="hidden"
              animate="visible"
              whileTap={{ scale: 0.95 }}
              onClick={() => handleQuickAccess(item.label)}
              className="relative flex flex-col items-center gap-1.5 rounded-xl bg-[#1E293B] p-2.5 sm:p-3 hover:bg-[#334155] transition-colors duration-150 overflow-hidden cursor-pointer"
              aria-label={item.label}
            >
              {/* Subtle gradient background */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${item.gradient} pointer-events-none`}
              />

              {/* Icon with count badge */}
              <div className="relative flex flex-col items-center gap-1.5">
                <div className="relative">
                  <Icon className="w-5 h-5 text-brand-primary" />
                  {count > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] flex items-center justify-center
                                     px-1 rounded-full bg-[#1C6FBF] text-[8px] font-bold text-white leading-none">
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </div>
                <span className="text-[9px] sm:text-[10px] text-text-secondary font-medium leading-tight text-center">
                  {item.label}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
}
