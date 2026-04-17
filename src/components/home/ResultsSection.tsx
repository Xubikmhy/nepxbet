'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle,
  ChevronRight,
  ChevronDown,
  Trophy,
} from 'lucide-react';
import { SPRING_CONFIGS } from '@/lib/constants';
import { countryCodeToFlag } from '@/lib/countryUtils';

// ─── Types ─────────────────────────────────────────────────────────────────────

type SportFilter = 'All' | 'Football' | 'Cricket' | 'Basketball' | 'Tennis';
type MatchStatus = 'FT' | 'AET' | 'PEN' | 'OT';

interface FinishedMatch {
  id: string;
  sport: SportFilter;
  league: string;
  countryCode: string;
  homeTeam: string;
  awayTeam: string;
  homeCode: string;
  awayCode: string;
  homeColor: string;
  awayColor: string;
  homeScore: number | string;
  awayScore: number | string;
  htScore?: string;
  status: MatchStatus;
  statusLabel: string;
  winner: 'home' | 'away' | 'draw';
  odds1: number;
  oddsX: number;
  odds2: number;
  winOdds?: string;
}

// ─── Mock Data (14 finished matches) ──────────────────────────────────────────

const FINISHED_MATCHES: FinishedMatch[] = [
  // Football
  {
    id: 'r1', sport: 'Football', league: 'English Premier League', countryCode: 'GB',
    homeTeam: 'Manchester City', awayTeam: 'Chelsea',
    homeCode: 'MCI', awayCode: 'CHE',
    homeColor: '#6CABDD', awayColor: '#034694',
    homeScore: 2, awayScore: 1, htScore: '1 - 0',
    status: 'FT', statusLabel: 'Full Time', winner: 'home',
    odds1: 1.55, oddsX: 4.20, odds2: 5.80, winOdds: '1 @ 1.55',
  },
  {
    id: 'r2', sport: 'Football', league: 'La Liga', countryCode: 'ES',
    homeTeam: 'Real Madrid', awayTeam: 'Barcelona',
    homeCode: 'RMA', awayCode: 'BAR',
    homeColor: '#FEBE10', awayColor: '#A50044',
    homeScore: 0, awayScore: 0, htScore: '0 - 0',
    status: 'FT', statusLabel: 'Full Time', winner: 'draw',
    odds1: 2.10, oddsX: 3.50, odds2: 3.40, winOdds: 'X @ 3.50',
  },
  {
    id: 'r3', sport: 'Football', league: 'UEFA Champions League', countryCode: 'EU',
    homeTeam: 'Bayern Munich', awayTeam: 'PSG',
    homeCode: 'BAY', awayCode: 'PSG',
    homeColor: '#DC052D', awayColor: '#004170',
    homeScore: 3, awayScore: 2, htScore: '2 - 1',
    status: 'AET', statusLabel: 'After Extra Time', winner: 'home',
    odds1: 1.75, oddsX: 3.80, odds2: 4.50, winOdds: '1 @ 1.75',
  },
  {
    id: 'r4', sport: 'Football', league: 'Serie A', countryCode: 'IT',
    homeTeam: 'Inter Milan', awayTeam: 'AC Milan',
    homeCode: 'INT', awayCode: 'ACM',
    homeColor: '#009DDC', awayColor: '#FB090B',
    homeScore: 1, awayScore: 1, htScore: '0 - 0',
    status: 'FT', statusLabel: 'Full Time', winner: 'draw',
    odds1: 1.70, oddsX: 3.80, odds2: 4.90, winOdds: 'X @ 3.80',
  },
  {
    id: 'r5', sport: 'Football', league: 'Bundesliga', countryCode: 'DE',
    homeTeam: 'Dortmund', awayTeam: 'Leverkusen',
    homeCode: 'BVB', awayCode: 'LEV',
    homeColor: '#FDE100', awayColor: '#E32221',
    homeScore: 2, awayScore: 3, htScore: '1 - 2',
    status: 'FT', statusLabel: 'Full Time', winner: 'away',
    odds1: 3.20, oddsX: 3.60, odds2: 2.15, winOdds: '2 @ 2.15',
  },
  {
    id: 'r6', sport: 'Football', league: 'FA Cup', countryCode: 'GB',
    homeTeam: 'Liverpool', awayTeam: 'Man United',
    homeCode: 'LIV', awayCode: 'MUN',
    homeColor: '#C8102E', awayColor: '#DA291C',
    homeScore: 3, awayScore: 3, htScore: '2 - 1',
    status: 'PEN', statusLabel: 'Penalties', winner: 'home',
    odds1: 1.65, oddsX: 4.00, odds2: 5.20, winOdds: '1 @ 1.65',
  },
  // Cricket
  {
    id: 'r7', sport: 'Cricket', league: 'ICC T20 World Cup', countryCode: 'INT',
    homeTeam: 'India', awayTeam: 'Australia',
    homeCode: 'IND', awayCode: 'AUS',
    homeColor: '#0066B3', awayColor: '#FFD700',
    homeScore: '178/4', awayScore: '165/10',
    status: 'FT', statusLabel: 'Match Over', winner: 'home',
    odds1: 1.65, oddsX: 0, odds2: 2.20, winOdds: 'IND @ 1.65',
  },
  {
    id: 'r8', sport: 'Cricket', league: 'Indian Premier League', countryCode: 'IN',
    homeTeam: 'CSK', awayTeam: 'RCB',
    homeCode: 'CSK', awayCode: 'RCB',
    homeColor: '#FCCA06', awayColor: '#EC1C24',
    homeScore: '156/8', awayScore: '178/3',
    status: 'FT', statusLabel: 'Match Over', winner: 'away',
    odds1: 1.70, oddsX: 0, odds2: 2.10, winOdds: 'RCB @ 2.10',
  },
  {
    id: 'r9', sport: 'Cricket', league: 'The Ashes', countryCode: 'GB',
    homeTeam: 'England', awayTeam: 'Pakistan',
    homeCode: 'ENG', awayCode: 'PAK',
    homeColor: '#0047AB', awayColor: '#01411C',
    homeScore: '285/7', awayScore: '240',
    status: 'FT', statusLabel: 'Match Over', winner: 'home',
    odds1: 1.45, oddsX: 0, odds2: 2.70, winOdds: 'ENG @ 1.45',
  },
  // Basketball
  {
    id: 'r10', sport: 'Basketball', league: 'NBA', countryCode: 'US',
    homeTeam: 'LA Lakers', awayTeam: 'Boston Celtics',
    homeCode: 'LAL', awayCode: 'BOS',
    homeColor: '#552583', awayColor: '#007A33',
    homeScore: 98, awayScore: 105,
    status: 'FT', statusLabel: 'Full Time', winner: 'away',
    odds1: 2.45, oddsX: 0, odds2: 1.55, winOdds: 'BOS @ 1.55',
  },
  {
    id: 'r11', sport: 'Basketball', league: 'NBA', countryCode: 'US',
    homeTeam: 'Golden State', awayTeam: 'Miami Heat',
    homeCode: 'GSW', awayCode: 'MIA',
    homeColor: '#1D428A', awayColor: '#98002E',
    homeScore: 112, awayScore: 108,
    status: 'OT', statusLabel: 'Overtime', winner: 'home',
    odds1: 1.90, oddsX: 0, odds2: 1.90, winOdds: 'GSW @ 1.90',
  },
  // Tennis
  {
    id: 'r12', sport: 'Tennis', league: 'Wimbledon', countryCode: 'GB',
    homeTeam: 'Djokovic', awayTeam: 'Alcaraz',
    homeCode: 'DJO', awayCode: 'ALC',
    homeColor: '#1C6FBF', awayColor: '#E8452B',
    homeScore: '6-4, 7-5', awayScore: '6-3',
    status: 'FT', statusLabel: 'Match Over', winner: 'home',
    odds1: 1.55, oddsX: 0, odds2: 2.40, winOdds: 'Djokovic @ 1.55',
  },
  {
    id: 'r13', sport: 'Tennis', league: 'ATP Masters', countryCode: 'INT',
    homeTeam: 'Sinner', awayTeam: 'Medvedev',
    homeCode: 'SIN', awayCode: 'MED',
    homeColor: '#007A3D', awayColor: '#FF6600',
    homeScore: '6-3, 3-6, 6-2', awayScore: '4-6, 6-4, 1-6',
    status: 'FT', statusLabel: 'Match Over', winner: 'home',
    odds1: 2.15, oddsX: 0, odds2: 1.70, winOdds: 'Sinner @ 2.15',
  },
  {
    id: 'r14', sport: 'Football', league: 'Ligue 1', countryCode: 'FR',
    homeTeam: 'PSG', awayTeam: 'Lyon',
    homeCode: 'PSG', awayCode: 'LYO',
    homeColor: '#004170', awayColor: '#1D3557',
    homeScore: 4, awayScore: 1, htScore: '2 - 0',
    status: 'FT', statusLabel: 'Full Time', winner: 'home',
    odds1: 1.25, oddsX: 5.50, odds2: 10.00, winOdds: '1 @ 1.25',
  },
];

// ─── Sport filters ─────────────────────────────────────────────────────────────

const SPORT_FILTERS: { label: SportFilter; icon: string }[] = [
  { label: 'All', icon: '🏆' },
  { label: 'Football', icon: '⚽' },
  { label: 'Cricket', icon: '🏏' },
  { label: 'Basketball', icon: '🏀' },
  { label: 'Tennis', icon: '🎾' },
];

// ─── Animation variants ────────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...SPRING_CONFIGS.gentle },
  },
};

// ─── Status badge helper ───────────────────────────────────────────────────────

function StatusBadge({ status, label }: { status: MatchStatus; label: string }) {
  const colorMap: Record<MatchStatus, { bg: string; text: string; border: string }> = {
    FT: { bg: 'bg-[#22C55E]/15', text: 'text-[#22C55E]', border: 'border-[#22C55E]/25' },
    AET: { bg: 'bg-[#3B9EFF]/15', text: 'text-[#3B9EFF]', border: 'border-[#3B9EFF]/25' },
    PEN: { bg: 'bg-[#FFB800]/15', text: 'text-[#FFB800]', border: 'border-[#FFB800]/25' },
    OT: { bg: 'bg-[#A78BFA]/15', text: 'text-[#A78BFA]', border: 'border-[#A78BFA]/25' },
  };
  const c = colorMap[status];
  return (
    <span className={`${c.bg} ${c.text} ${c.border} border text-[9px] font-bold px-2 py-0.5 rounded-full tracking-wider`}>
      {status}
    </span>
  );
}

// ─── Team Badge ────────────────────────────────────────────────────────────────

function TeamBadge({ code, color, isWinner }: { code: string; color: string; isWinner: boolean }) {
  return (
    <div className="flex items-center gap-2 min-w-0 flex-1">
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[9px] font-black text-white shadow-sm"
        style={{ backgroundColor: color }}
      >
        {code.slice(0, 3)}
      </div>
      <span className={`text-xs font-medium truncate ${isWinner ? 'text-white' : 'text-[#94A3B8]'}`}>
        {code}
      </span>
    </div>
  );
}

// ─── Result Match Card ─────────────────────────────────────────────────────────

function ResultMatchCard({ match, index }: { match: FinishedMatch; index: number }) {
  const isHomeWin = match.winner === 'home';
  const isAwayWin = match.winner === 'away';
  const isDraw = match.winner === 'draw';
  const isCricket = match.sport === 'Cricket';
  const isTennis = match.sport === 'Tennis';
  const hasHTScore = !!match.htScore && !isCricket && !isTennis;

  return (
    <motion.div
      variants={cardVariants}
      className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden relative"
    >
      {/* Left gradient accent based on winner */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-[3px] ${
          isHomeWin
            ? 'bg-gradient-to-b from-[#22C55E] via-[#22C55E]/60 to-transparent'
            : isAwayWin
              ? 'bg-gradient-to-b from-[#3B9EFF] via-[#3B9EFF]/60 to-transparent'
              : 'bg-gradient-to-b from-[#FFB800] via-[#FFB800]/60 to-transparent'
        }`}
      />

      {/* League + Status Row */}
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs">{countryCodeToFlag(match.countryCode)}</span>
          <span className="text-[10px] text-[#94A3B8] truncate max-w-[55%]">{match.league}</span>
        </div>
        <StatusBadge status={match.status} label={match.statusLabel} />
      </div>

      {/* Teams + Score */}
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <TeamBadge
          code={match.homeCode}
          color={match.homeColor}
          isWinner={isHomeWin}
        />

        {/* Score */}
        <div className="flex flex-col items-center shrink-0">
          <span className="text-base font-black text-white tabular-nums tracking-wide">
            {match.homeScore} - {match.awayScore}
          </span>
          {hasHTScore && (
            <span className="text-[9px] text-[#64748B] tabular-nums mt-0.5">
              HT: {match.htScore}
            </span>
          )}
        </div>

        <TeamBadge
          code={match.awayCode}
          color={match.awayColor}
          isWinner={isAwayWin}
        />
      </div>

      {/* Odds Result Bar */}
      <div className="flex items-center gap-1.5 px-3 pb-2.5">
        {!isCricket && !isTennis ? (
          <>
            <button
              className={`flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 border cursor-default ${
                isHomeWin
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/30'
                  : 'bg-[#0F172A] border-white/5'
              }`}
            >
              <span className="text-[8px] font-semibold text-[#64748B]">1</span>
              <span className={`text-[10px] font-bold tabular-nums ${isHomeWin ? 'text-[#22C55E]' : 'text-[#94A3B8]'}`}>
                {match.odds1.toFixed(2)}
              </span>
            </button>
            <button
              className={`flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 border cursor-default ${
                isDraw
                  ? 'bg-[#FFB800]/15 border-[#FFB800]/30'
                  : 'bg-[#0F172A] border-white/5'
              }`}
            >
              <span className="text-[8px] font-semibold text-[#64748B]">X</span>
              <span className={`text-[10px] font-bold tabular-nums ${isDraw ? 'text-[#FFB800]' : 'text-[#94A3B8]'}`}>
                {match.oddsX.toFixed(2)}
              </span>
            </button>
            <button
              className={`flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 border cursor-default ${
                isAwayWin
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/30'
                  : 'bg-[#0F172A] border-white/5'
              }`}
            >
              <span className="text-[8px] font-semibold text-[#64748B]">2</span>
              <span className={`text-[10px] font-bold tabular-nums ${isAwayWin ? 'text-[#22C55E]' : 'text-[#94A3B8]'}`}>
                {match.odds2.toFixed(2)}
              </span>
            </button>
          </>
        ) : (
          <>
            <button
              className={`flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 border cursor-default ${
                isHomeWin
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/30'
                  : 'bg-[#0F172A] border-white/5'
              }`}
            >
              <span className="text-[8px] font-semibold text-[#64748B]">{match.homeCode}</span>
              <span className={`text-[10px] font-bold tabular-nums ${isHomeWin ? 'text-[#22C55E]' : 'text-[#94A3B8]'}`}>
                {match.odds1.toFixed(2)}
              </span>
            </button>
            <button
              className={`flex-1 flex flex-col items-center justify-center rounded-lg py-1.5 border cursor-default ${
                isAwayWin
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/30'
                  : 'bg-[#0F172A] border-white/5'
              }`}
            >
              <span className="text-[8px] font-semibold text-[#64748B]">{match.awayCode}</span>
              <span className={`text-[10px] font-bold tabular-nums ${isAwayWin ? 'text-[#22C55E]' : 'text-[#94A3B8]'}`}>
                {match.odds2.toFixed(2)}
              </span>
            </button>
          </>
        )}
      </div>

      {/* Winning odds indicator */}
      {match.winOdds && (
        <div className="mx-3 mb-2.5 flex items-center justify-center">
          <span className="text-[9px] font-bold text-[#22C55E] bg-[#22C55E]/8 px-2.5 py-1 rounded-full tabular-nums">
            🏆 Winning: {match.winOdds}
          </span>
        </div>
      )}
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ResultsSection() {
  const [activeFilter, setActiveFilter] = useState<SportFilter>('All');
  const [visibleCount, setVisibleCount] = useState(6);
  const [isExpanded, setIsExpanded] = useState(false);

  const filteredMatches = useMemo(() => {
    if (activeFilter === 'All') return FINISHED_MATCHES;
    return FINISHED_MATCHES.filter((m) => m.sport === activeFilter);
  }, [activeFilter]);

  const visibleMatches = useMemo(() => {
    return filteredMatches.slice(0, isExpanded ? filteredMatches.length : visibleCount);
  }, [filteredMatches, isExpanded, visibleCount]);

  const hasMore = visibleMatches.length < filteredMatches.length;

  const handleLoadMore = () => {
    if (hasMore) {
      setIsExpanded(true);
    } else {
      setIsExpanded(false);
      setVisibleCount(6);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-[#22C55E]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">Results</h2>
          <span className="text-[10px] font-bold text-[#94A3B8] bg-white/5 px-2 py-0.5 rounded-full tabular-nums">
            {filteredMatches.length}
          </span>
        </div>
        <button className="flex items-center gap-0.5 text-xs text-[#94A3B8] hover:text-white transition-colors cursor-pointer">
          See All
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Sport Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {SPORT_FILTERS.map((filter) => {
          const isActive = activeFilter === filter.label;
          return (
            <motion.button
              key={filter.label}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setActiveFilter(filter.label);
                setIsExpanded(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer border ${
                isActive
                  ? 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/25 shadow-[0_2px_8px_-2px_rgba(34,197,94,0.3)]'
                  : 'bg-[#1E293B] text-[#94A3B8] hover:bg-[#253040] hover:text-white border-white/5'
              }`}
            >
              <span className="text-xs">{filter.icon}</span>
              {filter.label}
              {filter.label !== 'All' && (
                <span className={`text-[10px] font-bold tabular-nums rounded-full px-1.5 py-px ${
                  isActive ? 'bg-[#22C55E]/20' : 'bg-white/5'
                }`}>
                  {FINISHED_MATCHES.filter((m) => m.sport === filter.label).length}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Match Cards */}
      {visibleMatches.length > 0 ? (
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          key={activeFilter + isExpanded}
        >
          <AnimatePresence mode="popLayout">
            {visibleMatches.map((match, i) => (
              <ResultMatchCard key={match.id} match={match} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-10"
        >
          <Trophy className="w-6 h-6 text-[#64748B] mb-2" />
          <span className="text-xs text-[#94A3B8]">No results for this sport</span>
        </motion.div>
      )}

      {/* Load More / Show Less Button */}
      {filteredMatches.length > 6 && (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleLoadMore}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1E293B] border border-white/5 text-xs font-semibold text-[#94A3B8] hover:text-white hover:bg-[#253040] transition-all duration-200 cursor-pointer"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
          />
          {isExpanded ? 'Show Less' : `Load More (${filteredMatches.length - visibleCount} more)`}
        </motion.button>
      )}
    </section>
  );
}
