'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Zap, ChevronRight } from 'lucide-react';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';

// ─── Types ───────────────────────────────────────────────────────────────────

interface VirtualEvent {
  id: string;
  name: string;
  icon: string;
  subtitle: string;
  startSeconds: number;
  odds: [number, number, number];
  oddsLabels: [string, string, string];
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const INITIAL_EVENTS: VirtualEvent[] = [
  {
    id: 'v-football',
    name: 'Virtual Football',
    icon: '🏟️',
    subtitle: 'FC Virtual vs City Rovers',
    startSeconds: 180,
    odds: [2.10, 3.25, 3.40],
    oddsLabels: ['1', 'X', '2'],
  },
  {
    id: 'v-horse',
    name: 'Virtual Horse Racing',
    icon: '🏇',
    subtitle: 'Race 247 — 6 Runners',
    startSeconds: 95,
    odds: [4.50, 2.80, 5.20],
    oddsLabels: ['#3', '#7', '#1'],
  },
  {
    id: 'v-cricket',
    name: 'Virtual Cricket',
    icon: '🏏',
    subtitle: 'Lions vs Panthers — T20',
    startSeconds: 240,
    odds: [1.85, 2.10, 3.90],
    oddsLabels: ['LIO', 'PAN', 'TIE'],
  },
  {
    id: 'v-greyhounds',
    name: 'Virtual Greyhounds',
    icon: '🐕',
    subtitle: 'Trap 6 — Quick Results',
    startSeconds: 60,
    odds: [3.10, 3.60, 2.90],
    oddsLabels: ['#2', '#5', '#4'],
  },
  {
    id: 'v-tennis',
    name: 'Virtual Tennis',
    icon: '🎾',
    subtitle: 'DjokoBot vs FedExpress',
    startSeconds: 155,
    odds: [1.65, 2.20, 4.50],
    oddsLabels: ['P1', 'P2', 'OVR'],
  },
];

// ─── Animation Variants ─────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
            ...SPRING_CONFIGS.gentle,
    },
  },
};

// ─── Countdown Hook ─────────────────────────────────────────────────────────

function useCountdown(seconds: number) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    // Sync initial value without direct setState — use a ref to skip first tick reset
    let isFirstTick = true;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (isFirstTick) {
          isFirstTick = false;
          return seconds;
        }
        if (prev <= 1) {
          // Reset to a new random time (1-5 min)
          const next = Math.floor(Math.random() * 240) + 60;
          return next;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [seconds]);

  return remaining;
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`;
  return `${s}s`;
}

// ─── Virtual Event Card ─────────────────────────────────────────────────────

function VirtualEventCard({ event, index }: { event: VirtualEvent; index: number }) {
  const remaining = useCountdown(event.startSeconds);

  return (
    <motion.div
      variants={cardVariants}
      className="relative flex-shrink-0 w-[200px] snap-start"
    >
      <div
        className="relative rounded-xl overflow-hidden border transition-shadow duration-300"
        style={{
          background: 'linear-gradient(145deg, rgba(6,182,212,0.08) 0%, rgba(6,182,212,0.02) 100%)',
          borderColor: 'rgba(6,182,212,0.2)',
          boxShadow: '0 0 20px rgba(6,182,212,0.06), inset 0 1px 0 rgba(6,182,212,0.1)',
        }}
      >
        {/* Virtual Badge */}
        <div className="absolute top-2 left-2 z-10">
          <span
            className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
            style={{
              background: 'rgba(6,182,212,0.15)',
              color: '#06B6D4',
              border: '1px solid rgba(6,182,212,0.25)',
            }}
          >
            <span className="w-1 h-1 rounded-full bg-[#06B6D4] animate-pulse" />
            Virtual
          </span>
        </div>

        {/* Card Content */}
        <div className="p-3 pt-7">
          {/* Icon + Event Name */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">{event.icon}</span>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-white truncate">{event.name}</h3>
              <p className="text-[10px] text-[#94A3B8] truncate">{event.subtitle}</p>
            </div>
          </div>

          {/* Countdown Timer */}
          <div className="flex items-center gap-1.5 mb-3">
            <motion.div
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: '#06B6D4' }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                ease: 'easeInOut' as const,
              }}
            />
            <span className="text-[10px] font-semibold text-[#06B6D4] tabular-nums">
              Starts in {formatCountdown(remaining)}
            </span>
          </div>

          {/* Mini Odds Buttons */}
          <div className="flex gap-1.5">
            {event.odds.map((odds, i) => (
              <button
                key={i}
                className="flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 transition-all duration-150 active:scale-95 cursor-pointer"
                style={{
                  background: 'rgba(6,182,212,0.08)',
                  border: '1px solid rgba(6,182,212,0.15)',
                }}
              >
                <span className="text-[9px] font-semibold text-[#94A3B8]">
                  {event.oddsLabels[i]}
                </span>
                <span className="text-[11px] font-bold text-[#06B6D4] tabular-nums">
                  {odds.toFixed(2)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── VirtualSportsSection Component ─────────────────────────────────────────

export default function VirtualSportsSection() {
  return (
    <section className="flex flex-col gap-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#06B6D4]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">
            Virtual Sports
          </h2>
        </div>
        <button className="flex items-center gap-0.5 text-xs font-semibold text-[#06B6D4] hover:text-[#22D3EE] transition-colors cursor-pointer">
          Play Now
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Horizontal Scrollable Cards */}
      <motion.div
        className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {INITIAL_EVENTS.map((event, index) => (
          <VirtualEventCard key={event.id} event={event} index={index} />
        ))}
      </motion.div>
    </section>
  );
}
