'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gamepad2,
  Clock,
  Trophy,
  ChevronRight,
  Zap,
  Play,
  RotateCcw,
  Horse,
  Timer,
} from 'lucide-react';
import { SPRING_CONFIGS } from '@/lib/constants';
import { useBettingStore } from '@/store/useBettingStore';
import type { BetSelection } from '@/types';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface VFootballTeam {
  id: string;
  name: string;
  logo: string;
  color: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

interface VFootballMatch {
  id: string;
  homeId: string;
  awayId: string;
  homeScore: number;
  awayScore: number;
  minute: number;
  isLive: boolean;
  finished: boolean;
  odds1: number;
  oddsX: number;
  odds2: number;
}

interface VHorse {
  id: number;
  name: string;
  color: string;
  textColor: string;
  odds: number;
  form: ('W' | 'L' | '2' | '3' | 'U')[];
  position: number;
}

interface VCricketMatch {
  homeTeam: string;
  homeCode: string;
  awayTeam: string;
  awayCode: string;
  homeRuns: number;
  awayRuns: number;
  homeWickets: number;
  awayWickets: number;
  homeOvers: number;
  awayOvers: number;
  isLive: boolean;
  countdown: number;
  odds1: number;
  odds2: number;
}

interface VResult {
  id: string;
  icon: string;
  home: string;
  away: string;
  score: string;
  winner: string;
}

// ─── Initial Data ──────────────────────────────────────────────────────────────

function createTeams(): VFootballTeam[] {
  return [
    { id: 'vfc1', name: 'Cyber Lions', logo: '🦁', color: '#F59E0B', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'vfc2', name: 'Neon Sharks', logo: '🦈', color: '#3B82F6', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'vfc3', name: 'Thunder FC', logo: '⚡', color: '#8B5CF6', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'vfc4', name: 'Digital Wolves', logo: '🐺', color: '#EF4444', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'vfc5', name: 'Pixel Eagles', logo: '🦅', color: '#22C55E', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'vfc6', name: 'Fire Dragons', logo: '🐉', color: '#F97316', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'vfc7', name: 'Robo Bears', logo: '🐻', color: '#64748B', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'vfc8', name: 'Star Strikers', logo: '⭐', color: '#EC4899', played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
  ];
}

function createHorses(): VHorse[] {
  return [
    { id: 1, name: 'Thunder Bolt', color: '#EF4444', textColor: '#FFFFFF', odds: 3.50, form: ['W', '1', 'W', 'L', '2'], position: 0 },
    { id: 2, name: 'Golden Arrow', color: '#F59E0B', textColor: '#000000', odds: 2.80, form: ['2', 'W', 'W', '1', 'W'], position: 0 },
    { id: 3, name: 'Silver Shadow', color: '#94A3B8', textColor: '#000000', odds: 5.20, form: ['L', '3', 'L', '2', 'U'], position: 0 },
    { id: 4, name: 'Emerald Dream', color: '#22C55E', textColor: '#000000', odds: 4.10, form: ['W', '2', '1', 'W', '3'], position: 0 },
    { id: 5, name: 'Purple Reign', color: '#8B5CF6', textColor: '#FFFFFF', odds: 6.80, form: ['U', 'L', '2', 'L', '3'], position: 0 },
    { id: 6, name: 'Ocean Breeze', color: '#06B6D4', textColor: '#000000', odds: 3.90, form: ['1', 'W', 'L', 'W', '2'], position: 0 },
  ];
}

function createInitialResults(): VResult[] {
  return [
    { id: 'vr1', icon: '⚽', home: 'Cyber Lions', away: 'Neon Sharks', score: '2 - 1', winner: 'home' },
    { id: 'vr2', icon: '🏇', home: 'Thunder Bolt', away: 'Golden Arrow', score: '1st - Thunder Bolt', winner: 'home' },
    { id: 'vr3', icon: '🏏', home: 'Cyber Kings', away: 'Neo Royals', score: '178/6 - 165/8', winner: 'home' },
    { id: 'vr4', icon: '⚽', home: 'Thunder FC', away: 'Digital Wolves', score: '3 - 3 (PEN)', winner: 'away' },
    { id: 'vr5', icon: '🏇', home: 'Emerald Dream', away: 'Ocean Breeze', score: '1st - Emerald Dream', winner: 'home' },
    { id: 'vr6', icon: '⚽', home: 'Fire Dragons', away: 'Robo Bears', score: '1 - 0', winner: 'home' },
  ];
}

// ─── Animation variants ────────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...SPRING_CONFIGS.gentle },
  },
};

// ─── Utility ───────────────────────────────────────────────────────────────────

function formatCountdown(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatRaceCountdown(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${m}m ${s}s`;
}

function formColor(f: string): string {
  switch (f) {
    case 'W': case '1': return 'bg-[#22C55E]';
    case '2': return 'bg-[#94A3B8]';
    case '3': return 'bg-[#A78BFA]';
    case 'L': return 'bg-[#EF4444]';
    case 'U': return 'bg-[#64748B]';
    default: return 'bg-[#64748B]';
  }
}

// ─── Virtual Badge ─────────────────────────────────────────────────────────────

function VirtualBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
      style={{
        background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.2))',
        color: '#A78BFA',
        border: '1px solid rgba(139,92,246,0.3)',
      }}
    >
      VIRTUAL
    </span>
  );
}

// ─── Live Badge (animated) ────────────────────────────────────────────────────

function LiveBadge() {
  return (
    <motion.div
      animate={{ opacity: [1, 0.4, 1] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      className="flex items-center gap-1.5 bg-[#EF4444]/15 px-2 py-0.5 rounded-full"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
      <span className="text-[9px] font-bold text-[#EF4444] uppercase tracking-wider">LIVE</span>
    </motion.div>
  );
}

// ─── Football League Section ───────────────────────────────────────────────────

function FootballLeagueSection() {
  const [teams, setTeams] = useState<VFootballTeam[]>(createTeams);
  const [currentMatch, setCurrentMatch] = useState<VFootballMatch | null>(null);
  const [matchHistory, setMatchHistory] = useState<VResult[]>([]);
  const matchTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const newMatchTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const teamsRef = useRef(teams);
  const matchHistoryRef = useRef(matchHistory);
  const resultsRef = useRef<VResult[]>(createInitialResults());

  // Keep refs up to date
  useEffect(() => { teamsRef.current = teams; }, [teams]);
  useEffect(() => { matchHistoryRef.current = matchHistory; }, [matchHistory]);

  // Generate a random match between two teams that haven't just played
  const generateMatch = useCallback((teamList: VFootballTeam[]): VFootballMatch | null => {
    const shuffled = [...teamList].sort(() => Math.random() - 0.5);
    return {
      id: `vfm-${Date.now()}`,
      homeId: shuffled[0].id,
      awayId: shuffled[1].id,
      homeScore: 0,
      awayScore: 0,
      minute: 0,
      isLive: true,
      finished: false,
      odds1: +(1.5 + Math.random() * 1.5).toFixed(2),
      oddsX: +(3.0 + Math.random() * 0.8).toFixed(2),
      odds2: +(2.0 + Math.random() * 2.0).toFixed(2),
    };
  }, []);

  // Start a new match every 30 seconds
  useEffect(() => {
    const startNewMatch = () => {
      const match = generateMatch(teamsRef.current);
      if (match) setCurrentMatch(match);
    };

    startNewMatch(); // Initial match
    newMatchTimerRef.current = setInterval(startNewMatch, 30000);

    return () => {
      if (newMatchTimerRef.current) clearInterval(newMatchTimerRef.current);
    };
  }, [generateMatch]);

  // Simulate live match ticks
  useEffect(() => {
    matchTimerRef.current = setInterval(() => {
      setCurrentMatch((prev) => {
        if (!prev || prev.finished) return prev;

        const newMinute = prev.minute + 1;
        const newHome = Math.random() > 0.92 ? prev.homeScore + 1 : prev.homeScore;
        const newAway = Math.random() > 0.92 ? prev.awayScore + 1 : prev.awayScore;
        const isFinished = newMinute >= 90;

        if (isFinished) {
          // Update standings after match finishes
          setTeams((t) =>
            t.map((team) => {
              if (team.id !== prev.homeId && team.id !== prev.awayId) return team;
              const isHome = team.id === prev.homeId;
              const myGoals = isHome ? newHome : newAway;
              const oppGoals = isHome ? newAway : newHome;
              const won = myGoals > oppGoals;
              const drawn = myGoals === oppGoals;
              return {
                ...team,
                played: team.played + 1,
                won: team.won + (won ? 1 : 0),
                drawn: team.drawn + (drawn ? 1 : 0),
                lost: team.lost + (!won && !drawn ? 1 : 0),
                gf: team.gf + myGoals,
                ga: team.ga + oppGoals,
                pts: team.pts + (won ? 3 : drawn ? 1 : 0),
              };
            })
          );

          // Add to results
          const homeTeam = teamsRef.current.find((t) => t.id === prev.homeId);
          const awayTeam = teamsRef.current.find((t) => t.id === prev.awayId);
          if (homeTeam && awayTeam) {
            const winner = newHome > newAway ? 'home' : newAway > newHome ? 'away' : 'draw';
            const result: VResult = {
              id: `vr-fb-${Date.now()}`,
              icon: '⚽',
              home: homeTeam.name,
              away: awayTeam.name,
              score: `${newHome} - ${newAway}`,
              winner,
            };
            setMatchHistory((h) => [result, ...h].slice(0, 5));
          }

          return { ...prev, minute: 90, homeScore: newHome, awayScore: newAway, isLive: false, finished: true };
        }

        return { ...prev, minute: newMinute, homeScore: newHome, awayScore: newAway };
      });
    }, 1000);

    return () => {
      if (matchTimerRef.current) clearInterval(matchTimerRef.current);
    };
  }, []);

  const sortedTeams = useMemo(() =>
    [...teams].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf),
    [teams]
  );

  const getTeam = useCallback((id: string) => teams.find((t) => t.id === id), [teams]);

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">🏟️</span>
        <h3 className="text-sm font-bold text-white uppercase tracking-wide">Virtual Football League</h3>
        <LiveBadge />
      </div>

      {/* Current Match Card */}
      {currentMatch && (
        <div className="bg-[#1E293B] rounded-xl border-l-[3px] border-l-[#22C55E] border border-white/5 overflow-hidden mb-3">
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
            <div className="flex items-center gap-2">
              <span className="text-xs">⚽</span>
              <span className="text-[10px] text-[#64748B]">Matchday {Math.ceil((teams[0].played || 1) / 4) + 1}</span>
            </div>
            {currentMatch.isLive ? (
              <span className="text-[10px] font-bold text-[#22C55E] tabular-nums">{currentMatch.minute}&apos;</span>
            ) : (
              <span className="text-[10px] font-bold text-[#94A3B8]">FT</span>
            )}
          </div>

          <div className="flex items-center justify-between px-3 py-3">
            {(() => {
              const home = getTeam(currentMatch.homeId);
              const away = getTeam(currentMatch.awayId);
              return (
                <>
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-base">{home?.logo}</span>
                    <span className={`text-xs font-medium truncate ${currentMatch.finished && currentMatch.homeScore > currentMatch.awayScore ? 'text-white font-bold' : 'text-[#94A3B8]'}`}>
                      {home?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 px-3">
                    {currentMatch.isLive && (
                      <motion.span
                        className="text-sm font-black text-white tabular-nums"
                        animate={{ textShadow: ['0 0 4px rgba(34,197,94,0.3)', '0 0 12px rgba(34,197,94,0.6)', '0 0 4px rgba(34,197,94,0.3)'] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      >
                        {currentMatch.homeScore} - {currentMatch.awayScore}
                      </motion.span>
                    )}
                    {!currentMatch.isLive && (
                      <span className="text-sm font-black text-white tabular-nums">
                        {currentMatch.homeScore} - {currentMatch.awayScore}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
                    <span className={`text-xs font-medium truncate text-right ${currentMatch.finished && currentMatch.awayScore > currentMatch.homeScore ? 'text-white font-bold' : 'text-[#94A3B8]'}`}>
                      {away?.name}
                    </span>
                    <span className="text-base">{away?.logo}</span>
                  </div>
                </>
              );
            })()}
          </div>

          {/* Progress bar */}
          <div className="px-3 pb-2">
            <div className="h-1 bg-[#0F172A] rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #22C55E, #3B9EFF)' }}
                animate={{ width: `${Math.min((currentMatch.minute / 90) * 100, 100)}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          {/* Match odds */}
          <VirtualOddsRow
            matchId={currentMatch.id}
            matchName={`Virtual Football`}
            odds={[
              { label: '1', value: currentMatch.odds1 },
              { label: 'X', value: currentMatch.oddsX },
              { label: '2', value: currentMatch.odds2 },
            ]}
          />
        </div>
      )}

      {/* Standings Table */}
      <div className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden mb-3">
        <div className="px-3 py-2 border-b border-white/5">
          <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Standings</span>
        </div>
        <div className="max-h-72 overflow-y-auto no-scrollbar">
          <table className="w-full text-[10px]">
            <thead>
              <tr className="text-[#64748B]">
                <th className="py-1.5 px-2 text-left font-semibold w-6">#</th>
                <th className="py-1.5 px-1 text-left font-semibold">Team</th>
                <th className="py-1.5 px-1 text-center font-semibold tabular-nums">P</th>
                <th className="py-1.5 px-1 text-center font-semibold tabular-nums">W</th>
                <th className="py-1.5 px-1 text-center font-semibold tabular-nums">D</th>
                <th className="py-1.5 px-1 text-center font-semibold tabular-nums">L</th>
                <th className="py-1.5 px-1 text-center font-semibold tabular-nums">GD</th>
                <th className="py-1.5 px-2 text-right font-semibold tabular-nums">Pts</th>
              </tr>
            </thead>
            <tbody>
              {sortedTeams.map((team, idx) => (
                <tr key={team.id} className={`border-t border-white/5 ${idx < 3 ? 'bg-[#22C55E]/5' : ''}`}>
                  <td className="py-1.5 px-2 text-[#64748B] tabular-nums font-semibold">{idx + 1}</td>
                  <td className="py-1.5 px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs">{team.logo}</span>
                      <span className="text-[10px] font-medium text-white truncate max-w-[80px]">{team.name}</span>
                    </div>
                  </td>
                  <td className="py-1.5 px-1 text-center tabular-nums text-[#94A3B8]">{team.played}</td>
                  <td className="py-1.5 px-1 text-center tabular-nums text-[#22C55E] font-semibold">{team.won}</td>
                  <td className="py-1.5 px-1 text-center tabular-nums text-[#94A3B8]">{team.drawn}</td>
                  <td className="py-1.5 px-1 text-center tabular-nums text-[#EF4444]">{team.lost}</td>
                  <td className="py-1.5 px-1 text-center tabular-nums text-[#94A3B8]">{team.gf - team.ga > 0 ? '+' : ''}{team.gf - team.ga}</td>
                  <td className="py-1.5 px-2 text-right tabular-nums text-white font-bold">{team.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// ─── Virtual Odds Row ─────────────────────────────────────────────────────────

function VirtualOddsRow({
  matchId,
  matchName,
  odds,
}: {
  matchId: string;
  matchName: string;
  odds: { label: string; value: number }[];
}) {
  const addSelection = useBettingStore((s) => s.addSelection);
  const selections = useBettingStore((s) => s.selections);

  const handleClick = useCallback((label: string, value: number) => {
    const selId = `virtual-${matchId}-${label}`;
    if (selections.some((s) => s.id === selId)) return;
    const selection: BetSelection = {
      id: selId,
      matchId,
      matchName,
      marketName: 'Match Winner',
      outcomeName: label,
      oddsAtSelection: value,
      currentOdds: value,
      oddsChanged: null,
      timestamp: Date.now(),
      suspended: false,
    };
    addSelection(selection);
  }, [matchId, matchName, selections, addSelection]);

  return (
    <div className="flex gap-1.5 px-3 pb-2.5">
      {odds.map((o) => {
        const isSelected = selections.some((s) => s.id === `virtual-${matchId}-${o.label}`);
        return (
          <button
            key={o.label}
            onClick={() => handleClick(o.label, o.value)}
            className={`flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 transition-all duration-150 active:scale-95 cursor-pointer border ${
              isSelected
                ? 'bg-[#FFB800] border-[#FFB800]'
                : 'bg-[#0F172A] border-white/5 hover:border-white/15'
            }`}
          >
            <span className={`text-[9px] font-semibold ${isSelected ? 'text-black' : 'text-[#64748B]'}`}>{o.label}</span>
            <span className={`text-[11px] font-bold tabular-nums ${isSelected ? 'text-black' : 'text-white'}`}>{o.value.toFixed(2)}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Horse Racing Section ──────────────────────────────────────────────────────

function HorseRacingSection() {
  const [horses, setHorses] = useState<VHorse[]>(createHorses);
  const [countdown, setCountdown] = useState(180);
  const [isRacing, setIsRacing] = useState(false);
  const [selectedHorse, setSelectedHorse] = useState<number | null>(null);
  const [stake, setStake] = useState<number>(100);
  const [raceResults, setRaceResults] = useState<VResult[]>(resultsRef.current.filter((r) => r.icon === '🏇').slice(0, 3));
  const [raceNumber, setRaceNumber] = useState(247);
  const raceFrameRef = useRef<number>(0);

  // Countdown timer
  useEffect(() => {
    if (isRacing) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setIsRacing(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRacing]);

  // Race simulation
  useEffect(() => {
    if (!isRacing) return;

    const animate = () => {
      setHorses((prev) =>
        prev.map((horse) => {
          const speed = 0.4 + Math.random() * 0.8 + (Math.random() > 0.9 ? 1.5 : 0);
          const newPos = Math.min(horse.position + speed, 100);
          return { ...horse, position: newPos };
        })
      );

      raceFrameRef.current++;
      if (raceFrameRef.current > 120) {
        // End race
        setHorses((prev) => {
          const finished = [...prev].sort((a, b) => b.position - a.position);
          const winner = finished[0];
          const result: VResult = {
            id: `vr-hr-${Date.now()}`,
            icon: '🏇',
            home: winner.name,
            away: finished[1].name,
            score: `1st - ${winner.name}`,
            winner: 'home',
          };
          setRaceResults((r) => [result, ...r].slice(0, 4));

          // Reset horses for next race
          setIsRacing(false);
          setRaceNumber((n) => n + 1);
          setCountdown(180);
          raceFrameRef.current = 0;

          return prev.map((h) => ({ ...h, position: 0 }));
        });
        return;
      }

      requestAnimationFrame(animate);
    };

    const id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [isRacing]);

  const sortedHorses = useMemo(() => [...horses].sort((a, b) => b.position - a.position), [horses]);

  const potentialReturn = selectedHorse
    ? Math.round(stake * horses.find((h) => h.id === selectedHorse)?.odds || 0)
    : 0;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <Horse className="w-4 h-4 text-[#A78BFA]" />
        <h3 className="text-sm font-bold text-white uppercase tracking-wide">Virtual Horse Racing</h3>
        <VirtualBadge />
      </div>

      {/* Race Info */}
      <div className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden mb-3">
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="text-xs">🏇</span>
            <span className="text-[10px] font-bold text-white">Race #{raceNumber}</span>
            <span className="text-[9px] text-[#64748B]">6 Runners</span>
          </div>
          {isRacing ? (
            <div className="flex items-center gap-1.5 bg-[#EF4444]/15 px-2 py-0.5 rounded-full">
              <motion.span
                className="w-1.5 h-1.5 rounded-full bg-[#EF4444]"
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              />
              <span className="text-[9px] font-bold text-[#EF4444]">RACING</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Timer className="w-3 h-3 text-[#3B9EFF]" />
              <span className="text-sm font-black text-[#3B9EFF] tabular-nums">{formatRaceCountdown(countdown)}</span>
            </div>
          )}
        </div>

        {/* Countdown timer in large text */}
        {!isRacing && (
          <div className="flex items-center justify-center py-3">
            <span className="text-3xl font-black text-white tabular-nums tracking-wider">
              {formatCountdown(countdown)}
            </span>
          </div>
        )}

        {/* Race Track */}
        <div className="px-3 pb-2 space-y-1.5">
          {sortedHorses.map((horse) => (
            <div key={horse.id} className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-[#94A3B8] w-5 text-right tabular-nums">#{horse.id}</span>
              <div className="flex-1 relative h-5 bg-[#0F172A] rounded-full overflow-hidden">
                <motion.div
                  className="absolute left-0 top-0 h-full rounded-full flex items-center justify-end pr-2"
                  style={{ backgroundColor: horse.color, minWidth: '24px' }}
                  animate={{ width: `${Math.max(horse.position, 5)}%` }}
                  transition={{ duration: 0.1 }}
                >
                  <span className="text-[8px] font-black" style={{ color: horse.textColor }}>
                    {horse.position > 15 ? horse.name.split(' ')[0] : ''}
                  </span>
                </motion.div>
                {/* Finish line */}
                <div className="absolute right-0 top-0 bottom-0 w-px bg-[#FFB800]/50" />
              </div>
              <span className="text-[9px] font-semibold text-[#94A3B8] w-6 tabular-nums">
                {horse.position.toFixed(0)}%
              </span>
            </div>
          ))}
        </div>

        {/* Horse Selection & Betting */}
        {!isRacing && (
          <div className="px-3 pb-3 border-t border-white/5 pt-2">
            <div className="grid grid-cols-2 gap-1.5 mb-2">
              {horses.map((horse) => (
                <button
                  key={horse.id}
                  onClick={() => setSelectedHorse(horse.id)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border transition-all duration-150 cursor-pointer text-left ${
                    selectedHorse === horse.id
                      ? 'border-[#FFB800] bg-[#FFB800]/10'
                      : 'border-white/5 bg-[#0F172A] hover:border-white/15'
                  }`}
                >
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: horse.color }} />
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] font-semibold text-white truncate block">{horse.name}</span>
                    <span className="text-[10px] font-bold text-[#22C55E] tabular-nums">{horse.odds.toFixed(2)}</span>
                  </div>
                  <div className="flex gap-0.5">
                    {horse.form.map((f, i) => (
                      <span key={i} className={`w-2 h-2 rounded-full ${formColor(f)}`} />
                    ))}
                  </div>
                </button>
              ))}
            </div>

            {/* Stake Input */}
            {selectedHorse && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#94A3B8]">Stake:</span>
                  <div className="flex items-center gap-1">
                    {[100, 200, 500, 1000].map((s) => (
                      <button
                        key={s}
                        onClick={() => setStake(s)}
                        className={`px-2 py-0.5 rounded text-[9px] font-bold tabular-nums cursor-pointer transition-colors ${
                          stake === s
                            ? 'bg-[#FFB800] text-black'
                            : 'bg-[#0F172A] text-[#94A3B8] hover:text-white border border-white/5'
                        }`}
                      >
                        ₹{s >= 1000 ? `${s / 1000}K` : s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between bg-[#0F172A] rounded-lg px-2.5 py-1.5">
                  <span className="text-[10px] text-[#94A3B8]">Potential Return:</span>
                  <span className="text-sm font-black text-[#22C55E] tabular-nums">₹{potentialReturn.toLocaleString()}</span>
                </div>
                <button className="w-full py-2 rounded-lg bg-[#1C6FBF] text-white text-xs font-bold cursor-pointer active:scale-[0.98] transition-transform">
                  Place Bet ₹{stake}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Virtual Cricket Section ──────────────────────────────────────────────────

function VirtualCricketSection() {
  const [match, setMatch] = useState<VCricketMatch>({
    homeTeam: 'Cyber Kings XI',
    homeCode: 'KXI',
    awayTeam: 'Neo Royals',
    awayCode: 'NRL',
    homeRuns: 0,
    awayRuns: 0,
    homeWickets: 0,
    awayWickets: 0,
    homeOvers: 0,
    awayOvers: 0,
    isLive: false,
    countdown: 120,
    odds1: 1.75,
    odds2: 2.05,
  });
  const [results, setResults] = useState<VResult[]>([]);

  // Countdown timer
  useEffect(() => {
    if (match.isLive) return;
    const interval = setInterval(() => {
      setMatch((prev) => {
        if (prev.countdown <= 1) {
          return { ...prev, isLive: true, countdown: 0, homeRuns: 0, awayRuns: 0, homeWickets: 0, awayWickets: 0, homeOvers: 0, awayOvers: 0 };
        }
        return { ...prev, countdown: prev.countdown - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [match.isLive]);

  // Live score simulation
  useEffect(() => {
    if (!match.isLive) return;
    const interval = setInterval(() => {
      setMatch((prev) => {
        const isInFirstInnings = prev.awayRuns === 0 && prev.awayWickets === 0 && prev.awayOvers === 0;

        if (isInFirstInnings) {
          const runs = Math.floor(Math.random() * 8);
          const isWicket = Math.random() > 0.85;
          const newOvers = +(prev.homeOvers + 0.1).toFixed(1);
          return {
            ...prev,
            homeRuns: prev.homeRuns + runs,
            homeWickets: isWicket ? prev.homeWickets + 1 : prev.homeWickets,
            homeOvers: newOvers,
            isLive: newOvers < 20 && prev.homeWickets < 10,
            odds1: +(Math.max(1.05, prev.odds1 + (runs > 4 ? -0.03 : runs === 0 ? 0.02 : 0))).toFixed(2),
            odds2: +(Math.max(1.05, prev.odds2 + (runs > 4 ? 0.03 : runs === 0 ? -0.02 : 0))).toFixed(2),
          };
        } else {
          const runs = Math.floor(Math.random() * 8);
          const isWicket = Math.random() > 0.85;
          const newOvers = +(prev.awayOvers + 0.1).toFixed(1);
          const chaseOver = prev.awayRuns + runs > prev.homeRuns;
          const allOut = prev.awayWickets + (isWicket ? 1 : 0) >= 10;
          const oversDone = newOvers >= 20;
          const isFinished = chaseOver || allOut || oversDone;

          if (isFinished) {
            const winner = chaseOver ? 'away' : 'home';
            const result: VResult = {
              id: `vr-ck-${Date.now()}`,
              icon: '🏏',
              home: prev.homeTeam,
              away: prev.awayTeam,
              score: `${prev.homeRuns}/${prev.homeWickets} - ${prev.awayRuns}/${prev.awayWickets}`,
              winner,
            };
            setResults((r) => [result, ...r].slice(0, 3));

            return {
              ...prev,
              awayRuns: prev.awayRuns + runs,
              awayWickets: isWicket ? prev.awayWickets + 1 : prev.awayWickets,
              awayOvers: newOvers,
              isLive: false,
              countdown: 120,
            };
          }

          return {
            ...prev,
            awayRuns: prev.awayRuns + runs,
            awayWickets: isWicket ? prev.awayWickets + 1 : prev.awayWickets,
            awayOvers: newOvers,
            odds1: +(Math.max(1.05, prev.odds1 + (runs > 4 ? 0.02 : -0.01))).toFixed(2),
            odds2: +(Math.max(1.05, prev.odds2 + (runs > 4 ? -0.02 : 0.01))).toFixed(2),
          };
        }
      });
    }, 800);
    return () => clearInterval(interval);
  }, [match.isLive]);

  const isChasing = match.awayOvers > 0;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">🏏</span>
        <h3 className="text-sm font-bold text-white uppercase tracking-wide">Virtual Cricket</h3>
        {match.isLive ? <LiveBadge /> : <VirtualBadge />}
      </div>

      <div className="bg-[#1E293B] rounded-xl border-l-[3px] border-l-[#A78BFA] border border-white/5 overflow-hidden mb-3">
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
          <span className="text-[10px] text-[#64748B]">T20 Virtual Match</span>
          {match.isLive ? (
            <span className="text-[10px] font-bold text-[#22C55E]">
              {isChasing ? '2nd Innings' : '1st Innings'}
            </span>
          ) : (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-[#A78BFA]" />
              <span className="text-sm font-black text-[#A78BFA] tabular-nums">{formatCountdown(match.countdown)}</span>
            </div>
          )}
        </div>

        {/* Score Display */}
        <div className="px-3 py-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${isChasing ? 'text-[#94A3B8]' : 'text-white font-bold'}`}>{match.homeTeam}</span>
            <motion.span className="text-sm font-black text-white tabular-nums">
              {match.homeRuns}/{match.homeWickets}
              <span className="text-[10px] text-[#64748B] ml-1">({match.homeOvers})</span>
            </motion.span>
          </div>
          {match.isLive && isChasing && (
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white font-bold">{match.awayTeam}</span>
              <motion.span
                className="text-sm font-black text-[#22C55E] tabular-nums"
                animate={{ textShadow: ['0 0 4px rgba(34,197,94,0.3)', '0 0 12px rgba(34,197,94,0.6)', '0 0 4px rgba(34,197,94,0.3)'] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                {match.awayRuns}/{match.awayWickets}
                <span className="text-[10px] text-[#64748B] ml-1">({match.awayOvers})</span>
              </motion.span>
            </div>
          )}
          {!match.isLive && !isChasing && match.countdown > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">{match.awayTeam}</span>
              <span className="text-[10px] text-[#64748B] tabular-nums">Yet to bat</span>
            </div>
          )}

          {/* Run rate / Need */}
          {match.isLive && isChasing && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <span className="text-[9px] text-[#64748B]">
                Need: <span className="text-white font-bold tabular-nums">{Math.max(0, match.homeRuns - match.awayRuns + 1)}</span> off{' '}
                <span className="text-white font-bold tabular-nums">{Math.max(0, Math.ceil((20 - match.awayOvers) * 6))}</span>
              </span>
            </div>
          )}
        </div>

        <VirtualOddsRow
          matchId="vcricket"
          matchName={`Virtual Cricket: ${match.homeTeam} vs ${match.awayTeam}`}
          odds={[
            { label: match.homeCode, value: match.odds1 },
            { label: match.awayCode, value: match.odds2 },
          ]}
        />
      </div>
    </section>
  );
}

// ─── Results Section ──────────────────────────────────────────────────────────

function ResultsGrid() {
  const [results] = useState<VResult[]>(() => [
    ...createInitialResults(),
    { id: 'vr7', icon: '🏀', home: 'Cyber Hawks', away: 'Neo Bulls', score: '112 - 108 (OT)', winner: 'home' },
    { id: 'vr8', icon: '🏏', home: 'Virtual India', away: 'Virtual SA', score: '198/5 - 172', winner: 'home' },
  ]);

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <Trophy className="w-4 h-4 text-[#64748B]" />
        <h3 className="text-sm font-bold text-white uppercase tracking-wide">Recent Virtual Results</h3>
      </div>
      <div className="flex flex-col gap-1.5">
        {results.map((result) => (
          <motion.div
            key={result.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 px-3 py-2 bg-[#1E293B] rounded-lg border border-white/5"
          >
            <span className="text-sm shrink-0">{result.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-medium text-white truncate">
                {result.home} vs {result.away}
              </p>
              <p className="text-[11px] font-bold text-[#94A3B8] tabular-nums">{result.score}</p>
            </div>
            <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${
              result.winner === 'home'
                ? 'bg-[#22C55E]/15 text-[#22C55E]'
                : result.winner === 'away'
                  ? 'bg-[#3B9EFF]/15 text-[#3B9EFF]'
                  : 'bg-[#FFB800]/15 text-[#FFB800]'
            }`}>
              {result.winner === 'home' ? 'HOME' : result.winner === 'away' ? 'AWAY' : 'DRAW'}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function VirtualSportsTab() {
  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-[#A78BFA]" />
          <h2 className="text-base font-bold text-white">Virtual Sports</h2>
          <motion.div
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="flex items-center gap-1.5 bg-[#EF4444]/15 px-2 py-0.5 rounded-full"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
            <span className="text-[9px] font-bold text-[#EF4444] uppercase tracking-wider">LIVE</span>
          </motion.div>
        </div>
        <div className="flex items-center gap-1">
          <Zap className="w-3.5 h-3.5 text-[#FFB800]" />
          <span className="text-[10px] font-semibold text-[#FFB800]">24/7</span>
        </div>
      </div>

      {/* Quick Sport Buttons */}
      <motion.div
        className="grid grid-cols-3 gap-2"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {[
          { icon: '🏟️', label: 'Football', color: '#22C55E' },
          { icon: '🏇', label: 'Horse Racing', color: '#A78BFA' },
          { icon: '🏏', label: 'Cricket', color: '#3B9EFF' },
        ].map((item) => (
          <motion.button
            key={item.label}
            variants={cardVariants}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#1E293B] border border-white/5 cursor-pointer hover:bg-[#253040] transition-colors"
          >
            <span className="text-base">{item.icon}</span>
            <span className="text-[11px] font-semibold text-white">{item.label}</span>
          </motion.button>
        ))}
      </motion.div>

      {/* Virtual Football League */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <FootballLeagueSection />
      </motion.div>

      {/* Virtual Horse Racing */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <HorseRacingSection />
      </motion.div>

      {/* Virtual Cricket */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <VirtualCricketSection />
      </motion.div>

      {/* Recent Results */}
      <ResultsGrid />
    </div>
  );
}
