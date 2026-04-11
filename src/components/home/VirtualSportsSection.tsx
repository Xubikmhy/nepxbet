'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { Gamepad2, ChevronRight } from 'lucide-react';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';
import { useBettingStore } from '@/store/useBettingStore';
import type { BetSelection } from '@/types';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface VirtualEvent {
  id: string;
  name: string;
  icon: string;
  subtitle: string;
  competitor1: string;
  competitor2: string;
  score1: number;
  score2: number;
  startSeconds: number;
  odds: [number, number, number];
  oddsLabels: [string, string, string];
  isLive: boolean;
  durationSeconds: number;
}

// ─── Initial Events ───────────────────────────────────────────────────────────

function createInitialEvents(): VirtualEvent[] {
  return [
    {
      id: 'v-football',
      name: 'Virtual Football League',
      icon: '🏟️',
      subtitle: 'FC Virtual vs City Rovers',
      competitor1: 'FC Virtual',
      competitor2: 'City Rovers',
      score1: 2,
      score2: 1,
      startSeconds: 0,
      odds: [2.10, 3.25, 3.40],
      oddsLabels: ['1', 'X', '2'],
      isLive: true,
      durationSeconds: 180,
    },
    {
      id: 'v-horse',
      name: 'Virtual Horse Racing',
      icon: '🏇',
      subtitle: 'Race 247 — 6 Runners',
      competitor1: 'Thunder Bolt',
      competitor2: 'Golden Arrow',
      score1: 0,
      score2: 0,
      startSeconds: 45,
      odds: [4.50, 2.80, 5.20],
      oddsLabels: ['#3', '#7', '#1'],
      isLive: false,
      durationSeconds: 120,
    },
    {
      id: 'v-greyhounds',
      name: 'Virtual Greyhounds',
      icon: '🐕',
      subtitle: 'Trap 6 — Quick Results',
      competitor1: 'Trap 2',
      competitor2: 'Trap 5',
      score1: 0,
      score2: 0,
      startSeconds: 0,
      odds: [3.10, 3.60, 2.90],
      oddsLabels: ['#2', '#5', '#4'],
      isLive: true,
      durationSeconds: 90,
    },
    {
      id: 'v-cricket',
      name: 'Virtual Cricket',
      icon: '🏏',
      subtitle: 'Lions vs Panthers — T20',
      competitor1: 'Lions',
      competitor2: 'Panthers',
      score1: 156,
      score2: 142,
      startSeconds: 0,
      odds: [1.85, 2.10, 3.90],
      oddsLabels: ['LIO', 'PAN', 'TIE'],
      isLive: true,
      durationSeconds: 240,
    },
    {
      id: 'v-tennis',
      name: 'Virtual Tennis',
      icon: '🎾',
      subtitle: 'DjokoBot vs FedExpress',
      competitor1: 'DjokoBot',
      competitor2: 'FedExpress',
      score1: 6,
      score2: 4,
      startSeconds: 0,
      odds: [1.65, 2.20, 4.50],
      oddsLabels: ['P1', 'P2', 'OVR'],
      isLive: true,
      durationSeconds: 210,
    },
    {
      id: 'v-basketball',
      name: 'Virtual Basketball',
      icon: '🏀',
      subtitle: 'Cyber Hawks vs Neo Bulls',
      competitor1: 'Cyber Hawks',
      competitor2: 'Neo Bulls',
      score1: 78,
      score2: 72,
      startSeconds: 30,
      odds: [1.90, 1.90, 15.00],
      oddsLabels: ['HAW', 'BUL', 'TIE'],
      isLive: false,
      durationSeconds: 150,
    },
  ];
}

// ─── Animation Variants ────────────────────────────────────────────────────────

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

// ─── Format Countdown ──────────────────────────────────────────────────────────

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`;
  return `${s}s`;
}

// ─── Virtual Event Card ────────────────────────────────────────────────────────

function VirtualEventCard({ event }: { event: VirtualEvent }) {
  const addSelection = useBettingStore((s) => s.addSelection);
  const selections = useBettingStore((s) => s.selections);

  const handleOddsClick = useCallback(
    (odds: number, label: string, idx: number) => {
      const selId = `virtual-${event.id}-outcome-${idx}`;
      // If already selected, remove it
      if (selections.some((s) => s.id === selId)) return;
      const selection: BetSelection = {
        id: selId,
        matchId: event.id,
        matchName: event.name,
        marketName: 'Winner',
        outcomeName: label,
        oddsAtSelection: odds,
        currentOdds: odds,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: false,
      };
      addSelection(selection);
    },
    [event, selections, addSelection]
  );

  const isSelected = useCallback(
    (idx: number) => selections.some((s) => s.id === `virtual-${event.id}-outcome-${idx}`),
    [event.id, selections]
  );

  return (
    <motion.div
      variants={cardVariants}
      className="relative flex-shrink-0 w-[210px] snap-start"
    >
      <div
        className={`
          relative rounded-xl overflow-hidden border transition-all duration-500
          ${event.isLive
            ? 'border-[#22C55E]/40 shadow-[0_0_20px_rgba(34,197,94,0.12)]'
            : 'border-white/5'
          }
        `}
        style={{
          background: event.isLive
            ? 'linear-gradient(145deg, rgba(34,197,94,0.06) 0%, rgba(34,197,94,0.01) 100%)'
            : 'linear-gradient(145deg, rgba(6,182,212,0.08) 0%, rgba(6,182,212,0.02) 100%)',
        }}
      >
        {/* Live pulsing border overlay */}
        {event.isLive && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none"
            style={{
              border: '1px solid rgba(34,197,94,0.3)',
            }}
            animate={{
              boxShadow: [
                '0 0 8px rgba(34,197,94,0.1), inset 0 0 8px rgba(34,197,94,0.05)',
                '0 0 20px rgba(34,197,94,0.25), inset 0 0 12px rgba(34,197,94,0.1)',
                '0 0 8px rgba(34,197,94,0.1), inset 0 0 8px rgba(34,197,94,0.05)',
              ],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}

        {/* Badge */}
        <div className="absolute top-2 left-2 z-10">
          {event.isLive ? (
            <span
              className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
              style={{
                background: 'rgba(34,197,94,0.15)',
                color: '#22C55E',
                border: '1px solid rgba(34,197,94,0.25)',
              }}
            >
              <span className="w-1 h-1 rounded-full bg-[#22C55E] animate-pulse" />
              LIVE
            </span>
          ) : (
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
          )}
        </div>

        {/* Card Content */}
        <div className="p-3 pt-7">
          {/* Icon + Event Name */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">{event.icon}</span>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-white truncate">{event.name}</h3>
            </div>
          </div>

          {/* Competitors + Score / Countdown */}
          <div className="mb-2.5">
            {event.isLive ? (
              <>
                {/* Live score display */}
                <div className="flex items-center justify-between bg-black/20 rounded-lg px-2.5 py-2 mb-1.5">
                  <span className="text-[11px] font-medium text-[#94A3B8] truncate max-w-[60%]">
                    {event.competitor1}
                  </span>
                  <motion.span
                    className="text-sm font-black text-white tabular-nums"
                    animate={
                      event.isLive
                        ? {
                            textShadow: [
                              '0 0 8px rgba(34,197,94,0.4)',
                              '0 0 16px rgba(34,197,94,0.6)',
                              '0 0 8px rgba(34,197,94,0.4)',
                            ],
                          }
                        : {}
                    }
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    {event.score1} - {event.score2}
                  </motion.span>
                  <span className="text-[11px] font-medium text-[#94A3B8] truncate max-w-[60%] text-right">
                    {event.competitor2}
                  </span>
                </div>

                {/* Event duration indicator */}
                <div className="flex items-center gap-1.5">
                  <motion.div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: '#22C55E' }}
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      ease: 'easeInOut' as const,
                    }}
                  />
                  <span className="text-[10px] font-semibold text-[#22C55E] tabular-nums">
                    {formatCountdown(event.startSeconds)} remaining
                  </span>
                </div>
              </>
            ) : (
              /* Countdown to start */
              <div className="flex items-center gap-1.5 bg-black/20 rounded-lg px-2.5 py-2">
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
                  Starts in {formatCountdown(event.startSeconds)}
                </span>
              </div>
            )}
          </div>

          {/* Odds Buttons */}
          <div className="flex gap-1.5">
            {event.odds.map((odds, i) => {
              const selected = isSelected(i);
              return (
                <button
                  key={i}
                  onClick={() => handleOddsClick(odds, event.oddsLabels[i], i)}
                  className={`
                    flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 transition-all duration-150 active:scale-95 cursor-pointer
                    ${selected
                      ? 'bg-[#FFB800] border border-[#FFB800]'
                      : event.isLive
                        ? 'bg-[#22C55E]/8 border border-[#22C55E]/15 hover:bg-[#22C55E]/15'
                        : 'bg-[#06B6D4]/8 border border-[#06B6D4]/15 hover:bg-[#06B6D4]/15'
                    }
                  `}
                >
                  <span className={`text-[9px] font-semibold ${selected ? 'text-black' : 'text-[#94A3B8]'}`}>
                    {event.oddsLabels[i]}
                  </span>
                  <span className={`text-[11px] font-bold tabular-nums ${selected ? 'text-black' : event.isLive ? 'text-[#22C55E]' : 'text-[#06B6D4]'}`}>
                    {odds.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── VirtualSportsSection Component ─────────────────────────────────────────────

export default function VirtualSportsSection() {
  const [events, setEvents] = useState<VirtualEvent[]>(createInitialEvents);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Main simulation loop: every second
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setEvents((prev) =>
        prev.map((event) => {
          // Decrement start seconds
          let newStart = event.startSeconds - 1;

          // If countdown reaches 0 and not live yet, start the event
          if (newStart < 0 && !event.isLive) {
            return { ...event, isLive: true, startSeconds: event.durationSeconds };
          }

          // If live and countdown reaches 0, restart with new random values
          if (event.isLive && newStart <= 0) {
            const nextDuration = 180 + Math.floor(Math.random() * 120); // 3-5 min
            const resetScore = () => Math.floor(Math.random() * 3);
            const nudgeOdds = (o: number) =>
              Math.round((o + (Math.random() - 0.5) * 0.3) * 100) / 100;
            const clampOdds = (o: number) => Math.max(1.05, Math.min(12.0, o));

            return {
              ...event,
              isLive: true,
              startSeconds: nextDuration,
              score1: event.id === 'v-cricket' ? 100 + Math.floor(Math.random() * 80) : resetScore(),
              score2: event.id === 'v-cricket' ? 100 + Math.floor(Math.random() * 80) : resetScore(),
              odds: [
                clampOdds(nudgeOdds(event.odds[0])),
                clampOdds(nudgeOdds(event.odds[1])),
                clampOdds(nudgeOdds(event.odds[2])),
              ] as [number, number, number],
            };
          }

          return { ...event, startSeconds: Math.max(0, newStart) };
        })
      );
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Score simulation: every 15-30 seconds, randomly update a live event's score
  useEffect(() => {
    const scoreInterval = setInterval(() => {
      setEvents((prev) =>
        prev.map((event) => {
          if (!event.isLive || event.startSeconds <= 10) return event;

          // 40% chance of a score change for any live event each tick
          if (Math.random() > 0.4) return event;

          const isTeam1 = Math.random() > 0.5;
          const increment = event.id === 'v-cricket'
            ? Math.floor(Math.random() * 6) + 1
            : event.id === 'v-basketball'
              ? Math.floor(Math.random() * 3) + 1
              : 1;

          return {
            ...event,
            score1: isTeam1 ? event.score1 + increment : event.score1,
            score2: !isTeam1 ? event.score2 + increment : event.score2,
          };
        })
      );
    }, 15000 + Math.random() * 15000);

    return () => clearInterval(scoreInterval);
  }, []);

  // Small odds fluctuation every 8 seconds for live events
  useEffect(() => {
    const oddsInterval = setInterval(() => {
      setEvents((prev) =>
        prev.map((event) => {
          if (!event.isLive) return event;
          if (Math.random() > 0.5) return event;

          const nudgeOdds = (o: number) =>
            Math.round((o + (Math.random() - 0.5) * 0.1) * 100) / 100;
          const clampOdds = (o: number) => Math.max(1.05, Math.min(15.0, o));

          const idx = Math.floor(Math.random() * 3);
          const newOdds = [...event.odds] as [number, number, number];
          newOdds[idx] = clampOdds(nudgeOdds(newOdds[idx]));

          return { ...event, odds: newOdds };
        })
      );
    }, 8000);

    return () => clearInterval(oddsInterval);
  }, []);

  return (
    <section className="flex flex-col gap-3" id="virtual-sports-section">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-[#06B6D4]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">
            Virtual Sports
          </h2>
          <span className="text-[9px] font-bold text-[#22C55E] bg-[#22C55E]/10 px-1.5 py-0.5 rounded-full">
            LIVE
          </span>
        </div>
        <button className="flex items-center gap-0.5 text-xs font-semibold text-[#06B6D4] hover:text-[#22D3EE] transition-colors cursor-pointer">
          See All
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
        {events.map((event) => (
          <VirtualEventCard key={event.id} event={event} />
        ))}
      </motion.div>
    </section>
  );
}
