'use client';

import { Search, LogIn, Wallet, User, Bell, Plus, Gift, CalendarCheck, Zap, Trophy } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { useAchievementStore } from '@/store/useAchievementStore';
import { HEADER_HEIGHT, Z_INDEX } from '@/lib/constants';

// ─── Inline daily rewards check (replaces @/lib/localStorage import) ────────

function canClaimToday(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const key = 'nepxbet_daily_rewards';
    const raw = localStorage.getItem(key);
    if (!raw) return true;
    const data = JSON.parse(raw) as { lastClaimDate: string };
    const today = new Date().toISOString().split('T')[0];
    return data.lastClaimDate !== today;
  } catch {
    return true;
  }
}

export default function Header() {
  const { isAuthenticated, balance, role } = useUserStore();
  const { openLogin, openDepositModal, openAccountSheet, openSearch, openNotifications, openReferralModal, openDailyRewards, openAchievementCenter } = useUIStore();

  // Achievement points (only when authenticated)
  const achievementPoints = useAchievementStore((s) => s.points);
  const isAchievementHydrated = useAchievementStore((s) => s.isHydrated);

  // Check if daily reward can be claimed (for notification dot) — useMemo avoids lint warning about setState in effect
  const unclaimedReward = isAuthenticated ? canClaimToday() : false;

  return (
    <header
      className="header-gradient sticky top-0 z-50 w-full shrink-0 flex items-center px-3 sm:px-4 backdrop-blur-md"
      style={{ height: `${HEADER_HEIGHT}px`, paddingTop: 'env(safe-area-inset-top)' }}
    >
      {/* Gradient bottom shadow for depth */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[6px] pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(28,111,191,0.25) 0%, transparent 100%)',
        }}
      />
      {/* Left: Logo with animated glow + animated icon */}
      <div className="relative flex items-center gap-1 shrink-0">
        {/* Subtle animated glow behind logo */}
        <span
          className="absolute -inset-x-1.5 -inset-y-1 rounded-xl opacity-40 blur-md pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(28,111,191,0.5) 0%, transparent 70%)',
            animation: 'logoGlow 3s ease-in-out infinite',
          }}
        />
        {/* Animated logo icon */}
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' as const }}
          className="relative w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center"
        >
          <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-[#3B9EFF] drop-shadow-[0_0_6px_rgba(59,158,255,0.6)]" />
        </motion.div>
        <span className="relative text-base sm:text-lg font-extrabold tracking-tight text-white">
          NEPX
        </span>
        <span className="relative text-base sm:text-lg font-extrabold tracking-tight text-[#3B9EFF]">
          BET
        </span>
      </div>

      {/* Center: Search trigger — aggressively shrinks on mobile */}
      <button
        onClick={openSearch}
        className="relative flex-1 min-w-[36px] sm:min-w-[60px] max-w-[200px] sm:max-w-[260px] mx-1.5 sm:mx-3 flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 rounded-full"
        aria-label="Open search"
      >
        <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/40 pointer-events-none" />
        <span className="w-full h-8 sm:h-9 pl-7 sm:pl-9 pr-3 sm:pr-4 rounded-full bg-white/10 border border-white/20 text-sm text-white/40 flex items-center transition-all duration-200 hover:bg-white/15 hover:border-white/30 hover:shadow-[0_0_12px_rgba(255,255,255,0.08)]">
          <span className="hidden sm:inline">Search events...</span>
        </span>
      </button>

      {/* Right: Balance / Login — nowrap prevents wrapping */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {isAuthenticated ? (
          <>
            {/* Daily Rewards Button — hidden on very small screens */}
            <button
              onClick={openDailyRewards}
              className="relative hidden sm:flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/15 transition-colors duration-150 cursor-pointer btn-press"
              aria-label="Open daily rewards"
            >
              <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/80" />
              {unclaimedReward && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#1C6FBF]" />
              )}
            </button>
            {/* Referral Button — hidden on mobile to save space */}
            <button
              onClick={openReferralModal}
              className="relative hidden md:flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-full bg-[#3B9EFF]/15 hover:bg-[#3B9EFF]/25 transition-colors duration-150 cursor-pointer btn-press"
              aria-label="Open referral program"
            >
              <Gift className="w-3.5 h-3.5 md:w-4 md:h-4" style={{ color: '#3B9EFF' }} />
            </button>
            {/* Achievement Trophy Button */}
            {isAchievementHydrated && (
              <button
                onClick={openAchievementCenter}
                className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/15 transition-colors duration-150 cursor-pointer btn-press"
                aria-label="Open achievements"
              >
                <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFB800]" />
                {achievementPoints > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[14px] sm:min-w-[16px] h-3.5 sm:h-4 px-0.5 sm:px-1 rounded-full text-white text-[7px] sm:text-[8px] font-bold tabular-nums"
                    style={{
                      background: 'linear-gradient(135deg, #FFB800 0%, #FF8C00 100%)',
                      ring: '2px solid #1C6FBF',
                    }}
                  >
                    {achievementPoints > 99 ? '99+' : achievementPoints}
                  </span>
                )}
              </button>
            )}
            {/* Notification Bell with badge count */}
            <button
              onClick={openNotifications}
              className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/15 transition-colors duration-150 cursor-pointer btn-press"
              aria-label="Open notifications"
            >
              <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/80" />
              {/* Notification badge count */}
              <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[14px] sm:min-w-[16px] h-3.5 sm:h-4 px-0.5 sm:px-1 rounded-full bg-red-500 text-white text-[8px] sm:text-[9px] font-bold tabular-nums ring-2 ring-[#1C6FBF]">
                3
              </span>
            </button>
            {/* Wallet / Balance pill — compact on mobile */}
            <button
              onClick={openDepositModal}
              className="balance-glow-pulse flex items-center gap-1 h-7 sm:h-8 px-2 sm:px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/25 shadow-[0_0_6px_rgba(255,255,255,0.08)] transition-colors duration-150 btn-press min-w-0"
              aria-label="Deposit"
            >
              <Wallet className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white/80 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-white/80 tabular-nums truncate max-w-[52px] sm:max-w-none">
                ₹{(balance ?? 0).toLocaleString('en-IN')}
              </span>
            </button>
            {/* Request Top-Up button (PLAYER only) — always visible */}
            {role === 'PLAYER' && (
              <button
                onClick={() => useUIStore.getState().openTopUpRequest()}
                className="flex items-center justify-center w-7 h-7 rounded-full bg-[#3B9EFF]/20 text-[#3B9EFF] hover:bg-[#3B9EFF]/30 transition-colors duration-150 btn-press"
                aria-label="Request top-up"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
            {/* Avatar */}
            <button
              onClick={openAccountSheet}
              className="relative flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors duration-150 btn-press"
              aria-label="User profile"
            >
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
              {role === 'SUPERADMIN' && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-red-500 ring-1 ring-[#1C6FBF]" />
              )}
              {role === 'AGENT' && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#3B9EFF] ring-1 ring-[#1C6FBF]" />
              )}
            </button>
          </>
        ) : (
          <button
            onClick={openLogin}
            className="flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold transition-colors duration-150 btn-press"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login</span>
          </button>
        )}
      </div>
    </header>
  );
}
