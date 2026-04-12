'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, TrendingUp, ArrowRight, LogIn } from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';

// ─── Animation Variants ─────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
            ...SPRING_CONFIGS.gentle,
    },
  },
};

const promoVariants = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
            ...SPRING_CONFIGS.gentle,
    },
  },
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatINR(n: number): string {
  return '₹' + n.toLocaleString('en-IN');
}

// ─── Cash Out Card ──────────────────────────────────────────────────────────

function CashOutCard({
  betId,
  matchName,
  currentOdds,
  potentialReturn,
}: {
  betId: string;
  matchName: string;
  currentOdds: number;
  potentialReturn: number;
}) {
  const safeOdds = Number(currentOdds) || 1;
  const safeReturn = Number(potentialReturn) || 0;

  const handleCashOut = () => {
    // Mock cash out action
    useUIStore.getState().addToast({
      type: 'success',
      title: 'Cash Out Successful!',
      message: `₹${safeReturn.toLocaleString('en-IN')} credited to your balance`,
    });
  };

  return (
    <motion.div
      variants={cardVariants}
      className="rounded-xl p-3 border"
      style={{
        background: 'linear-gradient(135deg, rgba(34,197,94,0.06) 0%, rgba(34,197,94,0.02) 100%)',
        borderColor: 'rgba(34,197,94,0.15)',
      }}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Bet Info */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-white truncate">{matchName}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-[#94A3B8]">Current odds:</span>
            <span className="text-xs font-bold text-[#3B9EFF] tabular-nums">{safeOdds.toFixed(2)}</span>
          </div>
          <p className="text-[10px] text-[#64748B] mt-0.5">
            Potential: <span className="text-[#22C55E] font-semibold">{formatINR(safeReturn)}</span>
          </p>
        </div>

        {/* Cash Out Button */}
        <button
          onClick={handleCashOut}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0"
          style={{
            background: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
            color: '#fff',
            boxShadow: '0 2px 8px rgba(34,197,94,0.25)',
          }}
        >
          <Wallet className="w-3.5 h-3.5" />
          {formatINR(safeReturn)}
        </button>
      </div>
    </motion.div>
  );
}

// ─── CashOutSection Component ───────────────────────────────────────────────

export default function CashOutSection() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const betHistory = useBettingStore((s) => s.betHistory);
  const openLogin = useUIStore((s) => s.openLogin);

  // Filter pending bets eligible for cash out
  const pendingBets = useMemo(() => {
    return betHistory.filter((b) => b.status === 'pending');
  }, [betHistory]);

  // Not logged in — show promo CTA
  if (!isAuthenticated) {
    return (
      <motion.section
        variants={promoVariants}
        initial="hidden"
        animate="visible"
        className="rounded-xl p-4 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(28,111,191,0.1) 0%, rgba(59,158,255,0.05) 100%)',
          borderColor: 'rgba(28,111,191,0.15)',
          border: '1px solid rgba(28,111,191,0.15)',
        }}
      >
        {/* Decorative glow */}
        <div
          className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-[0.06]"
          style={{ background: '#22C55E', transform: 'translate(30%, -30%)' }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(34,197,94,0.12)' }}
          >
            <Wallet className="w-5 h-5 text-[#22C55E]" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-white">Cash Out Anytime</h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              Log in to manage your active bets and cash out early
            </p>
          </div>
          <button
            onClick={openLogin}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all active:scale-95 cursor-pointer shrink-0 bg-[#1C6FBF] hover:bg-[#165AA7] text-white"
          >
            <LogIn className="w-3.5 h-3.5" />
            Login
          </button>
        </div>
      </motion.section>
    );
  }

  // Logged in but no pending bets — show promo
  if (pendingBets.length === 0) {
    return (
      <motion.section
        variants={promoVariants}
        initial="hidden"
        animate="visible"
        className="rounded-xl p-4 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(34,197,94,0.06) 0%, rgba(34,197,94,0.01) 100%)',
          borderColor: 'rgba(34,197,94,0.12)',
          border: '1px solid rgba(34,197,94,0.12)',
        }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(34,197,94,0.1)' }}
          >
            <TrendingUp className="w-5 h-5 text-[#22C55E]" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-white">Cash Out Feature</h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              Place bets and cash out early before the match ends for a guaranteed return
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#22C55E] shrink-0" />
        </div>
      </motion.section>
    );
  }

  // Has pending bets — show them
  return (
    <section className="flex flex-col gap-3">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <Wallet className="w-4 h-4 text-[#22C55E]" />
        <h2 className="text-sm font-bold text-white uppercase tracking-wide">
          Cash Out
        </h2>
        <span
          className="text-[10px] font-bold text-[#22C55E] bg-[#22C55E]/10 border border-[#22C55E]/20 px-2 py-0.5 rounded-full tabular-nums"
        >
          {pendingBets.length} Active
        </span>
      </div>

      {/* Bet Cards */}
      <motion.div
        className="flex flex-col gap-2"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="popLayout">
          {pendingBets.slice(0, 3).map((bet) => {
            const firstSelection = bet.selections[0];
            const cashOutAmount = Math.round((Number(bet.potentialWin) || 0) * 0.65); // Mock: 65% of potential

            return (
              <CashOutCard
                key={bet.id}
                betId={bet.id}
                matchName={firstSelection?.matchName || 'Active Bet'}
                currentOdds={Number(bet.totalOdds) || 1}
                potentialReturn={cashOutAmount}
              />
            );
          })}
        </AnimatePresence>

        {pendingBets.length > 3 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-1"
          >
            <span className="text-[10px] text-[#64748B]">
              +{pendingBets.length - 3} more active bet{pendingBets.length - 3 > 1 ? 's' : ''}
            </span>
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}
