'use client';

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
  type LucideIcon,
} from 'lucide-react';

interface QuickItem {
  label: string;
  icon: LucideIcon;
}

const QUICK_ITEMS: QuickItem[] = [
  { label: 'Live', icon: Radio },
  { label: 'Popular', icon: TrendingUp },
  { label: 'High Odds', icon: ArrowUpRight },
  { label: 'Cricket', icon: CircleDot },
  { label: 'Football', icon: Trophy },
  { label: 'Tennis', icon: Gamepad2 },
  { label: 'Basketball', icon: Disc },
  { label: 'Casino', icon: Dice1 },
];

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.3, ease: 'easeOut' },
  }),
};

export default function QuickAccessGrid() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {QUICK_ITEMS.map((item, i) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              custom={i}
              variants={itemVariants}
              initial="hidden"
              animate="visible"
              whileTap={{ scale: 0.95 }}
              className="flex flex-col items-center gap-1.5 min-w-[72px] rounded-xl bg-[#1E293B] p-3 hover:bg-[#334155] transition-colors duration-150 flex-shrink-0"
              aria-label={item.label}
            >
              <Icon className="w-5 h-5 text-brand-primary" />
              <span className="text-[10px] text-text-secondary font-medium leading-tight">
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
}
