'use client';

import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { allMatches } from '@/lib/mockData';
import type { Match } from '@/types';
import OddsButton from '@/components/betting/OddsButton';
import { useUIStore } from '@/store/useUIStore';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';

// ─── Sport-specific emojis ─────────────────────────────────────────────────────

const SPORT_EMOJIS: Record<string, string> = {
  football: '⚽',
  cricket: '🏏',
  basketball: '🏀',
  tennis: '🎾',
};

// ─── Compact Live Match Card ─────────────────────────────────────────────────

function CompactMatchCard({ match }: { match: Match }) {
  const primaryMarket = match.markets[0];
  const outcomes = primaryMarket?.outcomes.slice(0, 3) ?? [];
  const matchName = `${match.homeTeam.shortName} vs ${match.awayTeam.shortName}`;
  const marketName = primaryMarket?.displayName ?? 'Match Odds';
  const sportEmoji = SPORT_EMOJIS[match.sportId] ?? '⚽';

  // Use score as a composite key to re-trigger animations on score change
  const scoreKey = `${match.score.home}-${match.score.away}`;

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      transition={SPRING_CONFIGS.default}
    >
      <div className="relative min-w-[260px] sm:min-w-[300px] bg-[#1E293B] rounded-xl p-3 flex-shrink-0 snap-start border border-white/5 hover:border-white/10 transition-colors duration-150 overflow-hidden">
        {/* Shimmer overlay — key triggers re-animation on score change */}
        <motion.div
          key={`shimmer-${scoreKey}`}
          initial={{ x: '-100%' }}
          animate={{ x: '200%' }}
          transition={{ duration: ANIMATION_TIMING.oddsFlash / 1000, ease: 'linear' as const }}
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent pointer-events-none z-10"
          aria-hidden="true"
        />

        {/* Header: League + Sport Emoji + Live minute badge */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] text-[#64748B] truncate max-w-[70%] flex items-center gap-1">
            <span>{sportEmoji}</span>
            {match.leagueName}
          </span>
          {/* Prominent pulsing live minute badge */}
          <div className="live-minute-pill flex items-center gap-1">
            <span className="live-dot" />
            <span className="text-[10px] font-bold text-[#FF4444] tabular-nums">
              {match.liveData?.minute}&apos;
            </span>
          </div>
        </div>

        {/* Teams + Score with green gradient background */}
        <div className="flex items-center justify-between gap-2 mb-3 rounded-lg bg-gradient-to-br from-[#3FB950]/10 via-[#22C55E]/5 to-transparent p-2 -mx-1">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1 mb-1">
              {/* Better team name typography — larger, bolder */}
              <span className="text-[13px] font-bold text-white truncate">
                {match.homeTeam.shortName}
              </span>
              <div className="relative">
                {/* key on motion.span forces re-animation on score change */}
                <motion.span
                  key={`home-${scoreKey}`}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: ANIMATION_TIMING.scorePop / 1000, ease: 'easeOut' as const }}
                  className="text-base font-extrabold text-white tabular-nums inline-block min-w-[20px] text-center"
                >
                  {match.score.home}
                </motion.span>
                {/* Green pulsing ring on score change */}
                <motion.span
                  key={`home-ring-${scoreKey}`}
                  initial={{ scale: 0.8, opacity: 0.9 }}
                  animate={{ scale: 2, opacity: 0 }}
                  transition={{ duration: ANIMATION_TIMING.scorePop / 1000, ease: 'easeOut' as const }}
                  className="absolute -inset-1 rounded-full border-2 border-[#22C55E] pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[13px] font-bold text-white truncate">
                {match.awayTeam.shortName}
              </span>
              <div className="relative">
                <motion.span
                  key={`away-${scoreKey}`}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: ANIMATION_TIMING.scorePop / 1000, ease: 'easeOut' as const }}
                  className="text-base font-extrabold text-white tabular-nums inline-block min-w-[20px] text-center"
                >
                  {match.score.away}
                </motion.span>
                <motion.span
                  key={`away-ring-${scoreKey}`}
                  initial={{ scale: 0.8, opacity: 0.9 }}
                  animate={{ scale: 2, opacity: 0 }}
                  transition={{ duration: ANIMATION_TIMING.scorePop / 1000, ease: 'easeOut' as const }}
                  className="absolute -inset-1 rounded-full border-2 border-[#22C55E] pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Period indicator */}
        {match.liveData && (
          <p className="text-[10px] text-[#64748B] mb-2">
            {match.liveData.period}
            {match.liveData.isStoppage ? ' +{match.liveData.minute}' : ''}
          </p>
        )}

        {/* Odds row with better spacing */}
        <div className="flex gap-1.5">
          {outcomes.map((outcome) => (
            <div key={outcome.id} className="flex-1">
              <OddsButton
                outcome={outcome}
                matchId={match.id}
                matchName={matchName}
                marketName={marketName}
                compact
              />
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Section Component ───────────────────────────────────────────────────────

export default function LiveMatchesSection() {
  const liveMatches = allMatches.filter((m) => m.status === 'live');
  const setActiveTab = useUIStore((s) => s.setActiveTab);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_TIMING.slow / 1000, delay: ANIMATION_TIMING.normal / 1000 }}
      className="relative"
    >
      {/* Subtle red glow/shimmer at the top when live matches exist */}
      {liveMatches.length > 0 && (
        <div
          className="absolute -top-3 left-0 right-0 h-6 pointer-events-none"
          aria-hidden="true"
          style={{
            background: 'linear-gradient(180deg, rgba(255,68,68,0.12) 0%, rgba(255,68,68,0.04) 40%, transparent 100%)',
            borderRadius: '0 0 50% 50%',
          }}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="live-dot live-indicator" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              LIVE NOW
            </h2>
          </div>
          {/* LIVE count badge */}
          <span className="flex items-center justify-center min-w-[22px] h-[22px] rounded-full bg-[#FF4444] text-[10px] font-bold text-white leading-none px-1.5 live-glow">
            {liveMatches.length}
          </span>
        </div>
        <button
          onClick={() => setActiveTab('live')}
          className="flex items-center gap-0.5 text-xs text-[#94A3B8] hover:text-[#1C6FBF] transition-colors duration-150 cursor-pointer"
        >
          See All
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Match Cards Row */}
      {liveMatches.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
          {liveMatches.map((match, i) => (
            <motion.div
              key={match.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                ...SPRING_CONFIGS.gentle,
                delay: i * 0.06,
              }}
            >
              <CompactMatchCard match={match} />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 bg-[#1E293B] rounded-xl border border-white/5">
          <span className="text-xs text-[#64748B]">No live matches right now</span>
          <span className="text-[10px] text-[#64748B] mt-1">Check back later</span>
        </div>
      )}
    </motion.section>
  );
}
