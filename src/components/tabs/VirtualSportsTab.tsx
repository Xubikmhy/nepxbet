'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Monitor, Play, Clock, Trophy, Zap } from 'lucide-react';
import { SPRING_CONFIGS } from '@/lib/constants';
import { useBettingStore } from '@/store/useBettingStore';
import type { BetSelection } from '@/types';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface VirtualLeague {
  id: string;
  name: string;
  sport: string;
  icon: string;
  isLive: boolean;
  nextEventSeconds: number;
  homeTeam: string;
  awayTeam: string;
  score: string;
  odds: { label: string; value: number }[];
}

interface VirtualUpcomingEvent {
  id: string;
  homeTeam: string;
  awayTeam: string;
  sport: string;
  icon: string;
  startCountdown: number;
  odds: { label: string; value: number }[];
}

interface VirtualResult {
  id: string;
  homeTeam: string;
  awayTeam: string;
  icon: string;
  score: string;
  winningOdds: { label: string; value: number } | null;
}

// ─── Initial Data ──────────────────────────────────────────────────────────────

function createInitialLeagues(): VirtualLeague[] {
  return [
    { id: 'vl-1', name: 'Virtual Premier League', sport: 'Football', icon: '⚽', isLive: true, nextEventSeconds: 180, homeTeam: 'Virtual Arsenal', awayTeam: 'Virtual Chelsea', score: '2 - 1', odds: [{ label: '1', value: 1.85 }, { label: 'X', value: 3.40 }, { label: '2', value: 4.20 }] },
    { id: 'vl-2', name: 'Virtual IPL Cricket', sport: 'Cricket', icon: '🏏', isLive: true, nextEventSeconds: 120, homeTeam: 'Cyber Kings XI', awayTeam: 'Virtual Royals', score: '156/4 - 142/8', odds: [{ label: 'KXI', value: 1.65 }, { label: 'VRL', value: 2.20 }, { label: 'TIE', value: 12.00 }] },
    { id: 'vl-3', name: 'Virtual La Liga', sport: 'Football', icon: '⚽', isLive: true, nextEventSeconds: 240, homeTeam: 'Virtual Madrid', awayTeam: 'Virtual Barca', score: '1 - 1', odds: [{ label: '1', value: 2.10 }, { label: 'X', value: 3.15 }, { label: '2', value: 3.50 }] },
    { id: 'vl-4', name: 'Virtual NBA', sport: 'Basketball', icon: '🏀', isLive: true, nextEventSeconds: 90, homeTeam: 'Virtual Lakers', awayTeam: 'Virtual Celtics', score: '78 - 72', odds: [{ label: 'LAL', value: 1.90 }, { label: 'BOS', value: 1.90 }, { label: 'TIE', value: 15.00 }] },
    { id: 'vl-5', name: 'Virtual Serie A', sport: 'Football', icon: '⚽', isLive: true, nextEventSeconds: 150, homeTeam: 'Virtual Inter', awayTeam: 'Virtual Napoli', score: '0 - 0', odds: [{ label: '1', value: 2.30 }, { label: 'X', value: 3.00 }, { label: '2', value: 3.10 }] },
    { id: 'vl-6', name: 'Virtual Tennis Open', sport: 'Tennis', icon: '🎾', isLive: true, nextEventSeconds: 200, homeTeam: 'Virtual Djokovic', awayTeam: 'Virtual Alcaraz', score: '6 - 4', odds: [{ label: 'P1', value: 1.70 }, { label: 'P2', value: 2.15 }, { label: 'OVR', value: 3.80 }] },
  ];
}

function createInitialUpcoming(): VirtualUpcomingEvent[] {
  return [
    { id: 'vu-1', homeTeam: 'Virtual Liverpool', awayTeam: 'Virtual City', sport: 'Football', icon: '⚽', startCountdown: 300, odds: [{ label: '1', value: 2.00 }, { label: 'X', value: 3.30 }, { label: '2', value: 3.60 }] },
    { id: 'vu-2', homeTeam: 'Virtual India', awayTeam: 'Virtual Australia', sport: 'Cricket', icon: '🏏', startCountdown: 420, odds: [{ label: 'IND', value: 1.80 }, { label: 'AUS', value: 2.00 }, { label: 'TIE', value: 10.00 }] },
    { id: 'vu-3', homeTeam: 'Virtual Warriors', awayTeam: 'Virtual Bulls', sport: 'Basketball', icon: '🏀', startCountdown: 180, odds: [{ label: 'GSW', value: 1.55 }, { label: 'CHI', value: 2.50 }, { label: 'TIE', value: 15.00 }] },
    { id: 'vu-4', homeTeam: 'Virtual PSG', awayTeam: 'Virtual Bayern', sport: 'Football', icon: '⚽', startCountdown: 540, odds: [{ label: '1', value: 2.40 }, { label: 'X', value: 3.20 }, { label: '2', value: 2.90 }] },
    { id: 'vu-5', homeTeam: 'Virtual Federer', awayTeam: 'Virtual Nadal', sport: 'Tennis', icon: '🎾', startCountdown: 600, odds: [{ label: 'P1', value: 2.10 }, { label: 'P2', value: 1.75 }, { label: 'OVR', value: 4.00 }] },
    { id: 'vu-6', homeTeam: 'Virtual Dortmund', awayTeam: 'Virtual Leverkusen', sport: 'Football', icon: '⚽', startCountdown: 360, odds: [{ label: '1', value: 1.95 }, { label: 'X', value: 3.40 }, { label: '2', value: 3.80 }] },
  ];
}

function createInitialResults(): VirtualResult[] {
  return [
    { id: 'vr-1', homeTeam: 'Virtual Arsenal', awayTeam: 'Virtual Liverpool', icon: '⚽', score: '3 - 2', winningOdds: { label: '1', value: 2.10 } },
    { id: 'vr-2', homeTeam: 'Virtual Mumbai', awayTeam: 'Virtual Delhi', icon: '🏏', score: '178/6 - 165/10', winningOdds: { label: 'MUM', value: 1.60 } },
    { id: 'vr-3', homeTeam: 'Virtual Real', awayTeam: 'Virtual Atleti', icon: '⚽', score: '1 - 0', winningOdds: { label: '1', value: 1.80 } },
    { id: 'vr-4', homeTeam: 'Virtual Heat', awayTeam: 'Virtual Bucks', icon: '🏀', score: '112 - 98', winningOdds: { label: 'MIA', value: 1.75 } },
    { id: 'vr-5', homeTeam: 'Virtual Napoli', awayTeam: 'Virtual Roma', icon: '⚽', score: '2 - 2', winningOdds: { label: 'X', value: 3.30 } },
    { id: 'vr-6', homeTeam: 'Virtual Sinner', awayTeam: 'Virtual Medvedev', icon: '🎾', score: '6 - 3, 6 - 4', winningOdds: { label: 'P1', value: 1.55 } },
    { id: 'vr-7', homeTeam: 'Virtual Chelsea', awayTeam: 'Virtual Utd', icon: '⚽', score: '0 - 1', winningOdds: { label: '2', value: 2.50 } },
    { id: 'vr-8', homeTeam: 'Virtual RCB', awayTeam: 'Virtual CSK', icon: '🏏', score: '145/10 - 148/3', winningOdds: { label: 'CSK', value: 1.70 } },
  ];
}

// ─── Animation Variants ────────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...SPRING_CONFIGS.gentle },
  },
};

// ─── Countdown Hook ────────────────────────────────────────────────────────────

function useCountdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  return now;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatTimeLeft(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatCountdownShort(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  }
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

// ─── Live League Card ──────────────────────────────────────────────────────────

function LiveLeagueCard({ league, tick }: { league: VirtualLeague; tick: number }) {
  const addSelection = useBettingStore((s) => s.addSelection);
  const selections = useBettingStore((s) => s.selections);

  const remaining = Math.max(0, league.nextEventSeconds - (tick % (league.nextEventSeconds + 30)));

  const handleOddsClick = useCallback(
    (odds: { label: string; value: number }) => {
      const selId = `virtual-${league.id}-${odds.label}`;
      if (selections.some((s) => s.id === selId)) return;
      const selection: BetSelection = {
        id: selId,
        matchId: league.id,
        matchName: `${league.homeTeam} vs ${league.awayTeam}`,
        marketName: league.name,
        outcomeName: odds.label,
        oddsAtSelection: odds.value,
        currentOdds: odds.value,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: false,
      };
      addSelection(selection);
    },
    [league, selections, addSelection],
  );

  return (
    <motion.div
      variants={cardVariants}
      className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden"
    >
      {/* Live indicator bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-sm">{league.icon}</span>
          <div>
            <p className="text-xs font-bold text-white">{league.name}</p>
            <p className="text-[10px] text-[#64748B]">{league.sport}</p>
          </div>
        </div>
        <motion.div
          animate={{ opacity: [1, 0.4, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          className="flex items-center gap-1.5 bg-[#EF4444]/15 px-2 py-0.5 rounded-full"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
          <span className="text-[9px] font-bold text-[#EF4444] uppercase tracking-wider">LIVE</span>
        </motion.div>
      </div>

      {/* Match info */}
      <div className="px-3 py-2">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-[#94A3B8] truncate max-w-[40%]">{league.homeTeam}</span>
          <span className="text-sm font-black text-white tabular-nums">{league.score}</span>
          <span className="text-xs font-medium text-[#94A3B8] truncate max-w-[40%] text-right">{league.awayTeam}</span>
        </div>

        {/* Countdown */}
        <div className="flex items-center gap-1 mb-2">
          <Clock className="w-3 h-3 text-[#64748B]" />
          <span className="text-[10px] text-[#64748B]">Next event in</span>
          <span className="text-[10px] font-bold text-[#22C55E] tabular-nums">{formatTimeLeft(remaining)}</span>
        </div>

        {/* Odds */}
        <div className="flex gap-1.5">
          {league.odds.map((o) => {
            const isSelected = selections.some((s) => s.id === `virtual-${league.id}-${o.label}`);
            return (
              <button
                key={o.label}
                onClick={() => handleOddsClick(o)}
                className={`flex-1 flex flex-col items-center justify-center rounded-lg py-2 transition-all duration-150 active:scale-95 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#1C6FBF] border-[#1C6FBF]'
                    : 'bg-[#0F172A] border-white/5 hover:border-white/15'
                }`}
              >
                <span className={`text-[9px] font-semibold ${isSelected ? 'text-white/80' : 'text-[#64748B]'}`}>{o.label}</span>
                <span className={`text-[11px] font-bold tabular-nums ${isSelected ? 'text-white' : 'text-white'}`}>{o.value.toFixed(2)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Upcoming Event Card ───────────────────────────────────────────────────────

function UpcomingEventCard({ event, tick }: { event: VirtualUpcomingEvent; tick: number }) {
  const addSelection = useBettingStore((s) => s.addSelection);
  const selections = useBettingStore((s) => s.selections);

  const remaining = Math.max(0, event.startCountdown - tick);

  const handleOddsClick = useCallback(
    (odds: { label: string; value: number }) => {
      const selId = `virtual-${event.id}-${odds.label}`;
      if (selections.some((s) => s.id === selId)) return;
      const selection: BetSelection = {
        id: selId,
        matchId: event.id,
        matchName: `${event.homeTeam} vs ${event.awayTeam}`,
        marketName: 'Upcoming',
        outcomeName: odds.label,
        oddsAtSelection: odds.value,
        currentOdds: odds.value,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: false,
      };
      addSelection(selection);
    },
    [event, selections, addSelection],
  );

  return (
    <motion.div
      variants={cardVariants}
      className="bg-[#1E293B] rounded-xl border border-white/5 p-3"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sm">{event.icon}</span>
          <div>
            <p className="text-xs font-medium text-[#94A3B8] truncate max-w-[120px]">{event.homeTeam}</p>
            <p className="text-[10px] text-[#64748B]">vs</p>
            <p className="text-xs font-medium text-[#94A3B8] truncate max-w-[120px]">{event.awayTeam}</p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#64748B]" />
            <span className="text-[10px] font-semibold text-[#1C6FBF] tabular-nums">{formatCountdownShort(remaining)}</span>
          </div>
          <span className="text-[9px] text-[#64748B]">{event.sport}</span>
        </div>
      </div>
      <div className="flex gap-1.5">
        {event.odds.map((o) => {
          const isSelected = selections.some((s) => s.id === `virtual-${event.id}-${o.label}`);
          return (
            <button
              key={o.label}
              onClick={() => handleOddsClick(o)}
              className={`flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 transition-all duration-150 active:scale-95 cursor-pointer border ${
                isSelected
                  ? 'bg-[#1C6FBF] border-[#1C6FBF]'
                  : 'bg-[#0F172A] border-white/5 hover:border-white/15'
              }`}
            >
              <span className={`text-[9px] font-semibold ${isSelected ? 'text-white/80' : 'text-[#64748B]'}`}>{o.label}</span>
              <span className={`text-[11px] font-bold tabular-nums ${isSelected ? 'text-white' : 'text-white'}`}>{o.value.toFixed(2)}</span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}

// ─── Result Item ───────────────────────────────────────────────────────────────

function ResultItem({ result }: { result: VirtualResult }) {
  return (
    <motion.div
      variants={cardVariants}
      className="flex items-center gap-3 px-3 py-2.5 bg-[#1E293B] rounded-lg border border-white/5"
    >
      <span className="text-sm flex-shrink-0">{result.icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-white truncate">
          {result.homeTeam} vs {result.awayTeam}
        </p>
        <p className="text-sm font-black text-[#94A3B8] tabular-nums">{result.score}</p>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <span className="text-[8px] font-bold text-[#64748B] uppercase tracking-wider bg-[#0F172A] px-1.5 py-0.5 rounded">Finished</span>
        {result.winningOdds && (
          <span className="text-[10px] font-bold text-[#22C55E] tabular-nums">
            {result.winningOdds.label} @ {result.winningOdds.value.toFixed(2)}
          </span>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function VirtualSportsTab() {
  const [leagues] = useState<VirtualLeague[]>(createInitialLeagues);
  const [upcoming] = useState<VirtualUpcomingEvent[]>(createInitialUpcoming);
  const [results] = useState<VirtualResult[]>(createInitialResults);
  const tick = useCountdown();

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Section Header */}
      <div className="flex items-center gap-2 px-1">
        <Monitor className="w-5 h-5 text-[#1C6FBF]" />
        <h2 className="text-base font-bold text-white">Virtual Sports</h2>
        <div className="flex items-center gap-1 ml-auto">
          <Zap className="w-3.5 h-3.5 text-[#FFB800]" />
          <span className="text-[10px] font-semibold text-[#FFB800]">24/7</span>
        </div>
      </div>

      {/* ── LIVE VIRTUAL LEAGUES ── */}
      <section>
        <div className="flex items-center gap-2 mb-3 px-1">
          <div className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">Live Virtual Leagues</h3>
        </div>
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {leagues.map((league) => (
            <LiveLeagueCard key={league.id} league={league} tick={Math.floor(tick / 1000)} />
          ))}
        </motion.div>
      </section>

      {/* ── UPCOMING VIRTUAL EVENTS ── */}
      <section>
        <div className="flex items-center gap-2 mb-3 px-1">
          <Clock className="w-4 h-4 text-[#1C6FBF]" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">Upcoming Virtual Events</h3>
        </div>
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {upcoming.map((event) => (
            <UpcomingEventCard key={event.id} event={event} tick={Math.floor(tick / 1000)} />
          ))}
        </motion.div>
      </section>

      {/* ── LAST RESULTS ── */}
      <section>
        <div className="flex items-center gap-2 mb-3 px-1">
          <Trophy className="w-4 h-4 text-[#64748B]" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">Last Results</h3>
        </div>
        <motion.div
          className="flex flex-col gap-2"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {results.map((result) => (
            <ResultItem key={result.id} result={result} />
          ))}
        </motion.div>
      </section>
    </div>
  );
}
