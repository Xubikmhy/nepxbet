'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Receipt, LogIn, RefreshCw, Clock, TrendingUp, TrendingDown } from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import type { StoredBet } from '@/lib/localStorage';

// ─── Status Config ──────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  pending: { label: 'Pending', bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  won: { label: 'Won', bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  lost: { label: 'Lost', bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
  cash_out: { label: 'Cash Out', bg: 'bg-[#FFB800]/20', text: 'text-[#FFB800]', border: 'border-[#FFB800]/30' },
} as const;

// ─── Bet Card Component ─────────────────────────────────────────────────────

function BetCard({ bet, index }: { bet: StoredBet; index: number }) {
  const status = STATUS_CONFIG[bet.status] || STATUS_CONFIG.pending;

  const formattedDate = new Date(bet.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.05 }}
      className="bg-[#1E293B] rounded-xl border border-white/5 p-4"
    >
      {/* Top Row: Type + Date + Status */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#1B6EF3] bg-[#1B6EF3]/10 px-2 py-0.5 rounded">
            {bet.betType === 'accumulator' ? 'ACCUMULATOR' : 'SINGLE'}
          </span>
          <span className="text-[10px] text-[#64748B] flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formattedDate}
          </span>
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${status.bg} ${status.text} ${status.border} border`}>
          {status.label}
        </span>
      </div>

      {/* Selections List */}
      <div className="flex flex-col gap-2 mb-3">
        {bet.selections.map((sel, i) => (
          <div key={i} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{sel.matchName}</p>
              <p className="text-[10px] text-[#94A3B8]">
                {sel.outcomeName} · {sel.marketName}
              </p>
            </div>
            <span className="text-xs font-bold text-[#FFB800] ml-2 tabular-nums shrink-0">
              {sel.odds.toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom Row: Stake + Potential Win */}
      <div className="flex items-center justify-between pt-2 border-t border-white/5">
        <div>
          <p className="text-[10px] text-[#64748B]">Stake</p>
          <p className="text-sm font-bold text-white tabular-nums">₹{bet.totalStake.toLocaleString('en-IN')}</p>
        </div>
        {bet.betType === 'accumulator' && (
          <div className="text-center">
            <p className="text-[10px] text-[#64748B]">Total Odds</p>
            <p className="text-sm font-bold text-[#94A3B8] tabular-nums">{bet.totalOdds.toFixed(2)}</p>
          </div>
        )}
        <div className="text-right">
          <p className="text-[10px] text-[#64748B]">Potential Win</p>
          <p className="text-sm font-bold text-green-400 tabular-nums">₹{bet.potentialWin.toLocaleString('en-IN')}</p>
        </div>
      </div>
    </motion.div>
  );
}

// ─── My Bets Tab Component ──────────────────────────────────────────────────

export default function MyBetsTab() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const betHistory = useBettingStore((s) => s.betHistory);
  const loadBets = useBettingStore((s) => s.loadBets);
  const openLogin = useUIStore((s) => s.openLogin);

  useEffect(() => {
    loadBets();
  }, [loadBets]);

  // ── Not Authenticated ──
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-[#1B6EF3]" />
          <h2 className="text-lg font-bold text-white">My Bets</h2>
        </div>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1E293B] flex items-center justify-center mb-4">
            <LogIn className="w-7 h-7 text-[#64748B]" />
          </div>
          <p className="text-sm text-[#94A3B8] mb-4">Sign in to view your bets</p>
          <button
            onClick={openLogin}
            className="bg-[#1B6EF3] text-white text-sm font-semibold px-6 py-2.5 rounded-full
                       hover:bg-[#1560D4] transition-colors cursor-pointer"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  // ── Authenticated ──
  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-[#1B6EF3]" />
          <h2 className="text-lg font-bold text-white">My Bets</h2>
          {betHistory.length > 0 && (
            <span className="text-xs font-bold text-[#1B6EF3] bg-[#1B6EF3]/10 px-2 py-0.5 rounded-full">
              {betHistory.length}
            </span>
          )}
        </div>
        <button
          onClick={loadBets}
          className="flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* No Bets */}
      {betHistory.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1E293B] flex items-center justify-center mb-4">
            <Receipt className="w-7 h-7 text-[#64748B]" />
          </div>
          <p className="text-sm text-[#94A3B8]">No bets placed yet</p>
          <p className="text-xs text-[#64748B] mt-1">Start betting to see your history here</p>
        </div>
      )}

      {/* Bet Cards */}
      <div className="flex flex-col gap-3">
        {betHistory.map((bet, i) => (
          <BetCard key={bet.id} bet={bet} index={i} />
        ))}
      </div>
    </div>
  );
}
