'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, TrendingUp, Flame, ChevronDown, ChevronUp } from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface LeaderboardEntry {
  rank: number;
  username: string;
  profit: number;
  winRate: number;
  avatar: string;
  streak: number;
}

type TabKey = 'winners' | 'bets' | 'streaks';

// ─── Mock Data (20 entries) ──────────────────────────────────────────────────

const LEADERBOARD_WINNERS: LeaderboardEntry[] = [
  { rank: 1, username: 'BetKing_99', profit: 245600, winRate: 78, avatar: '👑', streak: 12 },
  { rank: 2, username: 'LuckyStreak', profit: 198400, winRate: 72, avatar: '🔥', streak: 8 },
  { rank: 3, username: 'CrashMaster', profit: 156800, winRate: 81, avatar: '🚀', streak: 15 },
  { rank: 4, username: 'HighRoller_X', profit: 134200, winRate: 69, avatar: '💎', streak: 6 },
  { rank: 5, username: 'BetQueen_01', profit: 118900, winRate: 74, avatar: '🌟', streak: 10 },
  { rank: 6, username: 'OddsWizard', profit: 98700, winRate: 66, avatar: '🎯', streak: 7 },
  { rank: 7, username: 'SpinKing_IN', profit: 87400, winRate: 71, avatar: '🎰', streak: 9 },
  { rank: 8, username: 'AcePunter', profit: 76300, winRate: 63, avatar: '♠️', streak: 5 },
  { rank: 9, username: 'GoldenBet', profit: 65100, winRate: 68, avatar: '⭐', streak: 4 },
  { rank: 10, username: 'ProfitPro', profit: 54200, winRate: 75, avatar: '📈', streak: 11 },
  { rank: 11, username: 'CricketFan_7', profit: 48900, winRate: 62, avatar: '🏏', streak: 3 },
  { rank: 12, username: 'LuckyDice', profit: 42100, winRate: 70, avatar: '🎲', streak: 6 },
  { rank: 13, username: 'BetMax_24', profit: 36800, winRate: 64, avatar: '💪', streak: 4 },
  { rank: 14, username: 'SharpShooter', profit: 31500, winRate: 67, avatar: '🎱', streak: 5 },
  { rank: 15, username: 'ValueKing', profit: 27200, winRate: 73, avatar: '👑', streak: 7 },
  { rank: 16, username: 'NightOwl_Bet', profit: 23400, winRate: 60, avatar: '🦉', streak: 3 },
  { rank: 17, username: 'SlamDunk', profit: 19800, winRate: 65, avatar: '🏀', streak: 4 },
  { rank: 18, username: 'CasinoRaja', profit: 16500, winRate: 58, avatar: '🎰', streak: 2 },
  { rank: 19, username: 'Underdog_99', profit: 13200, winRate: 71, avatar: '🐕', streak: 5 },
  { rank: 20, username: 'NewbieWinner', profit: 9800, winRate: 77, avatar: '🌟', streak: 3 },
];

const LEADERBOARD_BETS: LeaderboardEntry[] = [
  { rank: 1, username: 'WhaleBet_01', profit: 2500000, winRate: 45, avatar: '🐋', streak: 3 },
  { rank: 2, username: 'AllInKing', profit: 1850000, winRate: 38, avatar: '🃏', streak: 2 },
  { rank: 3, username: 'HighStakes_X', profit: 1420000, winRate: 42, avatar: '💰', streak: 4 },
  { rank: 4, username: 'MegaPunter', profit: 1180000, winRate: 50, avatar: '💎', streak: 1 },
  { rank: 5, username: 'BigBaller', profit: 950000, winRate: 44, avatar: '🏆', streak: 3 },
  { rank: 6, username: 'RiskTaker', profit: 780000, winRate: 40, avatar: '🎯', streak: 2 },
  { rank: 7, username: 'ProGambler', profit: 650000, winRate: 48, avatar: '♠️', streak: 5 },
  { rank: 8, username: 'JackpotJoe', profit: 520000, winRate: 36, avatar: '🎰', streak: 1 },
  { rank: 9, username: 'BetBoss_IN', profit: 440000, winRate: 43, avatar: '👑', streak: 2 },
  { rank: 10, username: 'DarkHorse', profit: 370000, winRate: 46, avatar: '🐴', streak: 3 },
  { rank: 11, username: 'CashKing_7', profit: 310000, winRate: 39, avatar: '💵', streak: 1 },
  { rank: 12, username: 'MaxBet_99', profit: 265000, winRate: 41, avatar: '🚀', streak: 2 },
  { rank: 13, username: 'BigWinner_3', profit: 220000, winRate: 47, avatar: '🌟', streak: 4 },
  { rank: 14, username: 'BoldBetter', profit: 180000, winRate: 37, avatar: '🔥', streak: 1 },
  { rank: 15, username: 'TitanBet', profit: 150000, winRate: 44, avatar: '⚡', streak: 2 },
  { rank: 16, username: 'StackPro', profit: 125000, winRate: 42, avatar: '📊', streak: 1 },
  { rank: 17, username: 'GoldRush_X', profit: 100000, winRate: 38, avatar: '🪙', streak: 3 },
  { rank: 18, username: 'RiskMaster', profit: 82000, winRate: 35, avatar: '🎭', streak: 1 },
  { rank: 19, username: 'AceHigh_24', profit: 65000, winRate: 40, avatar: '🂡', streak: 2 },
  { rank: 20, username: 'GiantBet', profit: 50000, winRate: 43, avatar: '🏔️', streak: 1 },
];

const LEADERBOARD_STREAKS: LeaderboardEntry[] = [
  { rank: 1, username: 'Unstoppable_1', profit: 89000, winRate: 82, avatar: '⚡', streak: 28 },
  { rank: 2, username: 'WinMachine', profit: 76000, winRate: 79, avatar: '🤖', streak: 22 },
  { rank: 3, username: 'LuckyRun_X', profit: 64500, winRate: 85, avatar: '🌈', streak: 19 },
  { rank: 4, username: 'OnFire_24', profit: 52000, winRate: 76, avatar: '🔥', streak: 16 },
  { rank: 5, username: 'HotStreak_7', profit: 48800, winRate: 74, avatar: '🎯', streak: 14 },
  { rank: 6, username: 'WinnerCircle', profit: 41200, winRate: 71, avatar: '✨', streak: 12 },
  { rank: 7, username: 'StreakKing', profit: 35600, winRate: 68, avatar: '👑', streak: 11 },
  { rank: 8, username: 'GoldenRun_9', profit: 29800, winRate: 73, avatar: '🌟', streak: 10 },
  { rank: 9, username: 'BetStreaker', profit: 25400, winRate: 70, avatar: '💪', streak: 9 },
  { rank: 10, username: 'WinWave', profit: 21600, winRate: 77, avatar: '🌊', streak: 8 },
  { rank: 11, username: 'StreakGod', profit: 18200, winRate: 75, avatar: '🏅', streak: 7 },
  { rank: 12, username: 'LuckyCharm', profit: 15800, winRate: 72, avatar: '🍀', streak: 7 },
  { rank: 13, username: 'BetCraze', profit: 13500, winRate: 69, avatar: '🎲', streak: 6 },
  { rank: 14, username: 'HotHand_88', profit: 11200, winRate: 66, avatar: '✋', streak: 6 },
  { rank: 15, username: 'Fortune_5', profit: 9800, winRate: 78, avatar: '🔮', streak: 5 },
  { rank: 16, username: 'WinStreak_3', profit: 8500, winRate: 71, avatar: '📈', streak: 5 },
  { rank: 17, username: 'LuckyStrike', profit: 7200, winRate: 68, avatar: '💥', streak: 5 },
  { rank: 18, username: 'RollingDice', profit: 6100, winRate: 65, avatar: '🎰', streak: 4 },
  { rank: 19, username: 'StreakPilot', profit: 5000, winRate: 73, avatar: '✈️', streak: 4 },
  { rank: 20, username: 'RisingStar_1', profit: 4200, winRate: 80, avatar: '⭐', streak: 4 },
];

const TABS: { key: TabKey; label: string; icon: typeof Trophy; data: LeaderboardEntry[] }[] = [
  { key: 'winners', label: 'Top Winners', icon: Trophy, data: LEADERBOARD_WINNERS },
  { key: 'bets', label: 'Biggest Bets', icon: TrendingUp, data: LEADERBOARD_BETS },
  { key: 'streaks', label: 'Lucky Streaks', icon: Flame, data: LEADERBOARD_STREAKS },
];

const CURRENT_USER_RANK = 42; // Mock rank for "You Are #42" indicator
const AVATAR_COLORS = ['#1C6FBF', '#22C55E', '#3B9EFF', '#A855F7', '#F97316', '#EC4899', '#14B8A6', '#EF4444'];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatProfit(amount: number): string {
  return `+₹${amount.toLocaleString('en-IN')}`;
}

function getMedalEmoji(rank: number): string {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return '';
}

function getInitials(username: string): string {
  return username.charAt(0).toUpperCase();
}

function getAvatarColor(rank: number): string {
  return AVATAR_COLORS[(rank - 1) % AVATAR_COLORS.length];
}

// ─── Tab Pills ───────────────────────────────────────────────────────────────

function TabPills({
  activeTab,
  onTabChange,
}: {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
}) {
  return (
    <div className="flex gap-1 p-1 bg-[#0F172A] rounded-xl">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.key;
        const Icon = tab.icon;
        return (
          <motion.button
            key={tab.key}
            whileTap={{ scale: 0.96 }}
            onClick={() => onTabChange(tab.key)}
            className={`
              relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold
              transition-colors duration-200 cursor-pointer whitespace-nowrap
              ${isActive ? 'text-white' : 'text-[#64748B] hover:text-[#94A3B8]'}
            `}
          >
            {isActive && (
              <motion.div
                layoutId="leaderboard-tab-pill"
                className="absolute inset-0 bg-[#1E293B] rounded-lg border border-white/5"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

// ─── Podium Card (Top 3) ────────────────────────────────────────────────────

function PodiumCard({ entry, delay }: { entry: LeaderboardEntry; delay: number }) {
  const isGold = entry.rank === 1;
  const isSilver = entry.rank === 2;
  const isBronze = entry.rank === 3;

  const borderColor = isGold
    ? 'from-[#FFB800] to-[#FF8C00]'
    : isSilver
      ? 'from-[#C0C0C0] to-[#A0A0A0]'
      : 'from-[#CD7F32] to-[#A0622E]';

  const glowColor = isGold
    ? 'shadow-[0_0_20px_rgba(255,184,0,0.2)]'
    : isSilver
      ? 'shadow-[0_0_15px_rgba(192,192,192,0.15)]'
      : 'shadow-[0_0_15px_rgba(205,127,50,0.15)]';

  const medalSize = isGold ? 'text-2xl' : isSilver ? 'text-xl' : 'text-lg';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.4, ease: 'easeOut' }}
      className={`
        relative flex flex-col items-center p-4 rounded-xl
        bg-gradient-to-b ${borderColor} bg-clip-padding
      `}
    >
      {/* Animated gradient border wrapper */}
      <div className={`
        absolute inset-0 rounded-xl p-[1.5px]
        bg-gradient-to-b ${borderColor}
        ${isGold ? 'animate-pulse' : ''}
      `} />

      {/* Shimmer effect for gold */}
      {isGold && (
        <div className="absolute inset-0 rounded-xl overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_3s_ease-in-out_infinite]" />
        </div>
      )}

      <div className={`relative w-full bg-[#1E293B] rounded-[10px] p-4 ${glowColor}`}>
        {/* Rank Medal */}
        <div className="flex justify-center mb-2">
          <span className={`${medalSize} drop-shadow-md`}>
            {getMedalEmoji(entry.rank)}
          </span>
        </div>

        {/* Avatar */}
        <div className="relative flex justify-center mb-2">
          <div
            className={`
              w-12 h-12 rounded-full flex items-center justify-center
              text-lg font-bold text-white shadow-lg
              ${isGold ? 'ring-2 ring-[#FFB800]/50' : ''}
              ${isSilver ? 'ring-2 ring-[#C0C0C0]/40' : ''}
              ${isBronze ? 'ring-2 ring-[#CD7F32]/40' : ''}
            `}
            style={{ backgroundColor: getAvatarColor(entry.rank) }}
          >
            {entry.avatar}
          </div>
          {/* Decorative badge for #1 */}
          {isGold && (
            <motion.span
              animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
              className="absolute -top-1 -right-1 text-sm"
            >
              👑
            </motion.span>
          )}
        </div>

        {/* Username */}
        <p className="text-xs font-bold text-white text-center truncate mb-1">
          {entry.username}
        </p>

        {/* Profit */}
        <p className={`text-sm font-bold tabular-nums text-center ${
          isGold ? 'text-[#FFB800]' : 'text-[#22C55E]'
        }`}>
          {formatProfit(entry.profit)}
        </p>

        {/* Win Rate Badge */}
        <div className={`
          mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums text-center
          ${isGold ? 'bg-[#FFB800]/15 text-[#FFB800]' : 'bg-white/5 text-[#94A3B8]'}
        `}>
          {entry.winRate}% WR
        </div>

        {/* Streak indicator for streaks tab */}
        {entry.streak > 0 && (
          <div className="mt-1 flex items-center justify-center gap-1">
            <span className="text-[10px]">🔥</span>
            <span className="text-[10px] font-semibold text-[#FFB800] tabular-nums">
              {entry.streak}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Ranking Row (4-20) ─────────────────────────────────────────────────────

function RankingRow({
  entry,
  index,
  showList,
}: {
  entry: LeaderboardEntry;
  index: number;
  showList: boolean;
}) {
  const medal = getMedalEmoji(entry.rank);

  return (
    <AnimatePresence>
      {showList && (
        <motion.div
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.03, duration: 0.3, ease: 'easeOut' }}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#1E293B] border border-white/5 hover:bg-[#253040] transition-colors duration-150"
        >
          {/* Rank */}
          <div className="w-7 shrink-0 flex items-center justify-center">
            {medal ? (
              <span className="text-sm">{medal}</span>
            ) : (
              <span className="text-xs font-bold text-[#64748B] tabular-nums">
                {entry.rank}
              </span>
            )}
          </div>

          {/* Avatar */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0"
            style={{ backgroundColor: getAvatarColor(entry.rank) }}
          >
            {entry.avatar}
          </div>

          {/* Username */}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {entry.username}
            </p>
          </div>

          {/* Win Rate */}
          <div className="shrink-0 px-1.5 py-0.5 rounded bg-white/5">
            <span className="text-[10px] font-semibold text-[#94A3B8] tabular-nums">
              {entry.winRate}%
            </span>
          </div>

          {/* Profit */}
          <div className="shrink-0 text-right min-w-[80px]">
            <span className="text-xs font-bold text-[#22C55E] tabular-nums">
              {formatProfit(entry.profit)}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Your Position Indicator ────────────────────────────────────────────────

function YourPositionIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.3 }}
      className="flex items-center gap-3 px-3 py-3 rounded-xl bg-[#1C6FBF]/10 border border-[#1C6FBF]/20 mt-2"
    >
      <div className="w-7 h-7 rounded-full bg-[#1C6FBF]/20 flex items-center justify-center shrink-0">
        <span className="text-[10px] font-bold text-[#1C6FBF] tabular-nums">
          {CURRENT_USER_RANK}
        </span>
      </div>
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 bg-[#1C6FBF]/30 text-white font-bold"
      >
        Y
      </div>
      <p className="text-xs font-semibold text-[#1C6FBF] flex-1">
        You Are #{CURRENT_USER_RANK}
      </p>
      <span className="text-[10px] font-medium text-[#1C6FBF]/60 tabular-nums">
        Keep going!
      </span>
    </motion.div>
  );
}

// ─── Main Section Component ──────────────────────────────────────────────────

export default function TopWinnersSection() {
  const [activeTab, setActiveTab] = useState<TabKey>('winners');
  const [showFullList, setShowFullList] = useState(false);

  const currentData = useMemo(
    () => TABS.find((t) => t.key === activeTab)?.data ?? LEADERBOARD_WINNERS,
    [activeTab],
  );

  const podiumEntries = useMemo(() => currentData.slice(0, 3), [currentData]);
  const listEntries = useMemo(() => currentData.slice(3), [currentData]);
  const visibleListEntries = showFullList ? listEntries : listEntries.slice(0, 5);
  const hasMore = listEntries.length > 5;

  const profitLabel = activeTab === 'winners'
    ? 'Profit'
    : activeTab === 'bets'
      ? 'Biggest Bet'
      : 'Profit';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Trophy className="w-4 h-4 text-[#FFB800]" />
        <h2 className="text-sm font-bold text-white">Leaderboard</h2>
      </div>

      {/* Tab Pills */}
      <div className="mb-4">
        <TabPills activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      {/* Top 3 Podium */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`podium-${activeTab}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-3 gap-2 mb-4"
        >
          {/* Reorder: Silver(2), Gold(1), Bronze(3) for podium layout */}
          {podiumEntries.length === 3 && (
            <>
              <PodiumCard entry={podiumEntries[1]} delay={0.2} />
              <PodiumCard entry={podiumEntries[0]} delay={0.1} />
              <PodiumCard entry={podiumEntries[2]} delay={0.3} />
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* List Header */}
      <div className="flex items-center justify-between px-3 mb-2">
        <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider">
          Rankings
        </span>
        <span className="text-[10px] font-medium text-[#64748B]">
          {profitLabel}
        </span>
      </div>

      {/* Scrollable Rankings List */}
      <div className="flex flex-col gap-1.5">
        <AnimatePresence mode="wait">
          <motion.div
            key={`list-${activeTab}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex flex-col gap-1.5"
          >
            {visibleListEntries.map((entry, i) => (
              <RankingRow
                key={`${activeTab}-${entry.rank}`}
                entry={entry}
                index={i}
                showList={true}
              />
            ))}
          </motion.div>
        </AnimatePresence>

        {/* Show More / Less Button */}
        {hasMore && (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowFullList((prev) => !prev)}
            className="flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#1C6FBF] hover:text-[#3B9EFF] transition-colors cursor-pointer"
          >
            {showFullList ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Show {listEntries.length - 5} More
              </>
            )}
          </motion.button>
        )}

        {/* You Are #XX Indicator */}
        <YourPositionIndicator />
      </div>
    </motion.section>
  );
}
