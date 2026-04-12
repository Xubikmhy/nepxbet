'use client';

import { useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  TrendingUp,
  TrendingDown,
  Trash2,
  AlertTriangle,
  Wallet,
  Loader2,
  CheckCircle2,
  XCircle,
  HandCoins,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { apiFetch } from '@/lib/api';
import {
  QUICK_STAKE_AMOUNTS,
  MIN_STAKE,
  MAX_STAKE,
  Z_INDEX,
  BOTTOM_NAV_HEIGHT,
  SPRING_CONFIGS,
  ANIMATION_TIMING,
} from '@/lib/constants';
import type { BetSelection, BetType } from '@/types';

// ─── Animation Variants ──────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const drawerVariants = {
  hidden: { y: '100%' },
  visible: {
    y: 0,
    transition: {
      ...SPRING_CONFIGS.smooth,
      damping: 30,
      stiffness: 300,
    },
  },
  exit: {
    y: '100%',
    transition: {
      duration: ANIMATION_TIMING.betslipClose / 1000,
      ease: [0.32, 0.72, 0, 1] as const,
    },
  },
};

// ─── Helper: Format Currency ────────────────────────────────────────────────

function formatCurrency(value: number): string {
  if (value >= 100000) {
    return `₹${(value / 1000).toFixed(1)}K`;
  }
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatOdds(odds: number): string {
  return odds.toFixed(2);
}

// ─── Mini Betslip Bar (visible when drawer is closed) ───────────────────────

function MiniBetslipBar() {
  const openBetslip = useUIStore((s) => s.openBetslip);
  const selections = useBettingStore((s) => s.selections);
  const getTotalOdds = useBettingStore((s) => s.totalOdds);

  const count = selections.length;
  const totalOdds = getTotalOdds();

  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 80, opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="fixed left-3 right-3 z-[35]"
      style={{ bottom: BOTTOM_NAV_HEIGHT }}
    >
      <button
        onClick={openBetslip}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl shadow-xl btn-press"
        style={{ background: 'linear-gradient(135deg, #1C6FBF, #165AA7)' }}
      >
        <div className="flex items-center gap-3">
          <div className="bg-white/20 backdrop-blur-sm rounded-full w-8 h-8 flex items-center justify-center">
            <span className="text-white text-sm font-bold tabular-nums">{count}</span>
          </div>
          <div className="text-left">
            <p className="text-white text-sm font-semibold">
              {count} Selection{count !== 1 ? 's' : ''}
            </p>
            <p className="text-white/60 text-xs tabular-nums">
              Total odds: {totalOdds.toFixed(2)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-white text-xs font-medium">Open Bet Slip</span>
          <ChevronUp className="h-4 w-4 text-white/80" />
        </div>
      </button>
    </motion.div>
  );
}

// ─── Selection Card Component ───────────────────────────────────────────────

interface SelectionCardProps {
  selection: BetSelection;
  betType: BetType;
  stake: number;
  onStakeChange: (id: string, stake: number) => void;
  onQuickStake: (id: string, amount: number) => void;
  onRemove: (id: string) => void;
}

function SelectionCard({
  selection,
  betType,
  stake,
  onStakeChange,
  onQuickStake,
  onRemove,
}: SelectionCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleStakeInput = (value: string) => {
    const num = parseFloat(value.replace(/[^0-9.]/g, ''));
    if (!isNaN(num)) {
      onStakeChange(selection.id, Math.min(Math.max(0, num), MAX_STAKE));
    }
  };

  const handleBlur = () => {
    if (stake > 0 && stake < MIN_STAKE) {
      onStakeChange(selection.id, MIN_STAKE);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0, marginBottom: 0, overflow: 'hidden' }}
      transition={{ duration: ANIMATION_TIMING.fast / 1000 }}
      className={`rounded-lg border p-3 mb-2 transition-all duration-200 ${
        selection.suspended
          ? 'bg-[#0D1117] border-[#D29922]/30 opacity-60'
          : selection.oddsChanged
            ? 'bg-[#0D1117] border-[#1C6FBF]/30'
            : 'bg-[#0D1117] border-white/10 hover:border-white/20 hover:bg-[#111827]'
      }`}
    >
      {/* Row 1: Match info + Remove */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-[#94A3B8] truncate leading-tight">
            {selection.matchName}
          </p>
          <p className="text-xs text-[#64748B] truncate leading-tight mt-0.5">
            {selection.marketName}
          </p>
        </div>
        <button
          onClick={() => onRemove(selection.id)}
          className="flex-shrink-0 p-1 rounded-md text-[#64748B] hover:text-white hover:bg-white/10 transition-colors btn-press"
          aria-label={`Remove ${selection.outcomeName}`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Row 2: Outcome + Odds */}
      <div className="flex items-center justify-between mt-2">
        <span className="text-sm font-medium text-white truncate pr-2">
          {selection.outcomeName}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {selection.oddsChanged === 'up' && (
            <TrendingUp className="h-3 w-3 text-success" />
          )}
          {selection.oddsChanged === 'down' && (
            <TrendingDown className="h-3 w-3 text-danger" />
          )}
          <span
            className={`text-sm font-semibold tabular-nums px-2 py-0.5 rounded ${
              selection.oddsChanged === 'up'
                ? 'text-success bg-success/10'
                : selection.oddsChanged === 'down'
                  ? 'text-danger bg-danger/10'
                  : 'text-white bg-white/10'
            }`}
          >
            {formatOdds(selection.currentOdds)}
          </span>
        </div>
      </div>

      {/* Suspended Badge */}
      {selection.suspended && (
        <div className="mt-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-[#D29922]/15 text-warning">
            <AlertTriangle className="h-3 w-3" />
            Suspended
          </span>
        </div>
      )}

      {/* Stake Input (single mode only) - with AnimatePresence for transitions */}
      <AnimatePresence>
        {betType === 'single' && !selection.suspended && (
          <motion.div
            key={`stake-${selection.id}`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-2.5">
              {/* Stake Input - larger with better contrast */}
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#3B9EFF]">
                  ₹
                </span>
                <input
                  ref={inputRef}
                  type="number"
                  inputMode="decimal"
                  placeholder="Enter stake"
                  value={stake || ''}
                  onChange={(e) => handleStakeInput(e.target.value)}
                  onBlur={handleBlur}
                  min={MIN_STAKE}
                  max={MAX_STAKE}
                  className="w-full h-11 pl-8 pr-3.5 bg-[#0F172A] border border-white/10 rounded-lg text-base font-semibold text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF] focus:shadow-[0_0_0_2px_rgba(28,111,191,0.3)] transition-all tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              {/* Quick Stake Buttons */}
              <div className="flex gap-1.5">
                {QUICK_STAKE_AMOUNTS.map((amount) => (
                  <button
                    key={amount}
                    onClick={() => onQuickStake(selection.id, amount)}
                    className="flex-1 h-8 rounded-md text-xs font-semibold transition-all bg-[#1E293B] border border-white/10 text-[#94A3B8] hover:border-[#1C6FBF] hover:text-[#1C6FBF] active:scale-[0.95] btn-press"
                  >
                    {amount >= 1000 ? `${amount / 1000}K` : amount}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── BetslipDrawer Component ────────────────────────────────────────────────

export default function BetslipDrawer() {
  const isBetslipOpen = useUIStore((s) => s.isBetslipOpen);
  const closeBetslip = useUIStore((s) => s.closeBetslip);
  const openDepositModal = useUIStore((s) => s.openDepositModal);
  const addToast = useUIStore((s) => s.addToast);

  const selections = useBettingStore((s) => s.selections);
  const betType = useBettingStore((s) => s.betType);
  const stakes = useBettingStore((s) => s.stakes);
  const globalStake = useBettingStore((s) => s.globalStake);
  const isPlacingBet = useBettingStore((s) => s.isPlacingBet);
  const lastBetResult = useBettingStore((s) => s.lastBetResult);
  const removeSelection = useBettingStore((s) => s.removeSelection);
  const clearSlip = useBettingStore((s) => s.clearSlip);
  const placeBet = useBettingStore((s) => s.placeBet);
  const setStake = useBettingStore((s) => s.setStake);
  const setGlobalStake = useBettingStore((s) => s.setGlobalStake);
  const toggleBetType = useBettingStore((s) => s.toggleBetType);
  const getTotalOdds = useBettingStore((s) => s.totalOdds);
  const getPotentialWin = useBettingStore((s) => s.potentialWin);
  const getTotalStake = useBettingStore((s) => s.totalStake);
  const getIsValid = useBettingStore((s) => s.isValid);
  const clearBetResult = useBettingStore((s) => s.clearBetResult);

  const balance = useUserStore((s) => s.balance);
  const userId = useUserStore((s) => s.userId);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const refreshTransactions = useUserStore((s) => s.refreshTransactions);

  // Pending bets for cash out
  const betHistory = useBettingStore((s) => s.betHistory);
  const loadBets = useBettingStore((s) => s.loadBets);
  const pendingBets = betHistory.filter((b) => b.status === 'pending');

  // Computed values
  const selectionCount = selections.length;
  const totalOdds = getTotalOdds();
  const potentialWin = getPotentialWin();
  const totalStake = getTotalStake();
  const isValid = getIsValid();
  const hasSuspended = selections.some((s) => s.suspended);
  const insufficientBalance = totalStake > balance && totalStake > 0;

  // ─── Quick Bet Toast: detect new selections when drawer is closed ────
  const prevSelectionIdsRef = useRef<string[]>([]);
  const isInitialMountRef = useRef(true);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      prevSelectionIdsRef.current = selections.map((s) => s.id);
      return;
    }

    const currentIds = selections.map((s) => s.id);
    const prevIds = prevSelectionIdsRef.current;

    if (!isBetslipOpen) {
      const newIds = currentIds.filter((id) => !prevIds.includes(id));
      if (newIds.length > 0) {
        const newSelection = selections.find((s) => s.id === newIds[0]);
        if (newSelection) {
          useUIStore.getState().addToast({
            type: 'info',
            title: 'Added to betslip',
            message: newSelection.matchName,
          });
        }
      }
    }

    prevSelectionIdsRef.current = currentIds;
  }, [selections, isBetslipOpen]);

  // Lock body scroll when open
  useEffect(() => {
    if (isBetslipOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isBetslipOpen]);

  // Auto-clear bet result after 3 seconds
  useEffect(() => {
    if (lastBetResult) {
      const timer = setTimeout(() => {
        clearBetResult();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [lastBetResult, clearBetResult]);

  const handleQuickStake = useCallback(
    (selectionId: string, amount: number) => {
      setStake(selectionId, amount);
    },
    [setStake]
  );

  const handleGlobalQuickStake = useCallback(
    (amount: number) => {
      setGlobalStake(amount);
    },
    [setGlobalStake]
  );

  const handleGlobalStakeInput = useCallback(
    (value: string) => {
      const num = parseFloat(value.replace(/[^0-9.]/g, ''));
      if (!isNaN(num)) {
        setGlobalStake(Math.min(Math.max(0, num), MAX_STAKE));
      }
    },
    [setGlobalStake]
  );

  const handleGlobalStakeBlur = useCallback(() => {
    if (globalStake > 0 && globalStake < MIN_STAKE) {
      setGlobalStake(MIN_STAKE);
    }
  }, [globalStake, setGlobalStake]);

  const handlePlaceBet = useCallback(async () => {
    if (!isValid || insufficientBalance) return;
    await placeBet();

    const result = useBettingStore.getState().lastBetResult;
    if (result?.success) {
      addToast({ type: 'success', title: 'Bet Placed!', message: result.message });
    }
  }, [isValid, insufficientBalance, placeBet, addToast]);

  const handleDeposit = useCallback(() => {
    closeBetslip();
    openDepositModal();
  }, [closeBetslip, openDepositModal]);

  const handleClearAll = useCallback(() => {
    clearSlip();
    addToast({ type: 'info', title: 'Bet Slip Cleared' });
  }, [clearSlip, addToast]);

  const handleBetTypeToggle = useCallback(
    (type: BetType) => {
      if (type === betType) return;
      toggleBetType(type);
    },
    [betType, toggleBetType]
  );

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        closeBetslip();
      }
    },
    [closeBetslip]
  );

  const handleCashOut = useCallback(
    async (betId: string, betPotentialWin: number) => {
      if (!userId) return;
      const factor = 0.70 + Math.random() * 0.25;

      try {
        const { data, error } = await apiFetch<{
          success: boolean;
          cashoutAmount: number;
          newBalance: number;
        }>(`/api/bets/${betId}/cashout`, {
          method: 'POST',
          body: JSON.stringify({ multiplier: factor }),
        });

        if (error || !data?.success) {
          addToast({ type: 'error', title: 'Cash Out Failed', message: error || 'Try again later' });
          return;
        }

        updateBalance(data.newBalance);
        refreshTransactions();
        loadBets();

        addToast({
          type: 'success',
          title: 'Cash Out Successful!',
          message: `₹${data.cashoutAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })} credited`,
        });
      } catch {
        addToast({ type: 'error', title: 'Cash Out Failed', message: 'Try again later' });
      }
    },
    [userId, updateBalance, refreshTransactions, loadBets, addToast]
  );

  return (
    <>
      {/* ─── Mini Betslip Bar (visible when drawer is closed) ──── */}
      <AnimatePresence>
        {!isBetslipOpen && selectionCount > 0 && <MiniBetslipBar />}
      </AnimatePresence>

      {/* ─── Main Drawer ──────────────────────────────────────── */}
      <AnimatePresence>
        {isBetslipOpen && (
          <div
            className="fixed inset-0"
            style={{ zIndex: Z_INDEX.betslip }}
          >
            {/* Backdrop */}
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: ANIMATION_TIMING.betslipOpen / 1000 }}
              className="absolute inset-0 bg-black/60"
              onClick={handleBackdropClick}
              aria-hidden="true"
            />

            {/* Drawer */}
            <motion.div
              variants={drawerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute bottom-0 left-0 right-0 flex flex-col bg-[#1E293B] rounded-t-2xl"
              style={{ maxHeight: '85vh' }}
              role="dialog"
              aria-modal="true"
              aria-label="Bet Slip"
            >
              {/* Drag Handle — prominent gradient */}
              <div className="flex justify-center pt-2 pb-0.5 flex-shrink-0">
                <div
                  className="w-10 h-1 rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, transparent 0%, rgba(28,111,191,0.4) 30%, rgba(59,158,255,0.5) 50%, rgba(28,111,191,0.4) 70%, transparent 100%)',
                  }}
                />
              </div>

              {/* Swipe down hint */}
              <p className="text-center text-[10px] text-[#64748B] pb-1.5 flex-shrink-0 flex items-center justify-center gap-0.5">
                <ChevronDown className="h-3 w-3" />
                Swipe down to close
              </p>

              {/* ─── Header ──────────────────────────────────────── */}
              <div className="flex items-center justify-between px-4 py-2 flex-shrink-0 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-white">
                    Bet Slip
                  </h2>
                  {selectionCount > 0 && (
                    <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-[#1C6FBF] text-white text-[11px] font-bold tabular-nums">
                      {selectionCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {selectionCount > 0 && (
                    <button
                      onClick={handleClearAll}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#64748B] hover:text-[#FF4444] hover:bg-[#FF4444]/10 transition-colors btn-press"
                      aria-label="Clear all selections"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Clear</span>
                    </button>
                  )}
                  <button
                    onClick={closeBetslip}
                    className="flex items-center justify-center w-8 h-8 rounded-md text-[#64748B] hover:text-white hover:bg-white/10 transition-colors btn-press"
                    aria-label="Close bet slip"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* ─── Body (scrollable) ───────────────────────────── */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3">
                {/* Cash Out Section for Pending Bets */}
                {isAuthenticated && pendingBets.length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center gap-2 mb-2">
                      <HandCoins className="h-4 w-4 text-[#3B9EFF]" />
                      <p className="text-xs font-semibold text-[#3B9EFF] uppercase tracking-wide">Cash Out</p>
                      <span className="text-[10px] text-[#64748B]">({pendingBets.length})</span>
                    </div>
                    {pendingBets.slice(0, 3).map((bet) => {
                      const cashOutFactor = 0.70 + Math.random() * 0.25;
                      const cashOutAmt = Math.round(bet.potentialWin * cashOutFactor * 100) / 100;
                      return (
                        <div
                          key={bet.id}
                          className="flex items-center justify-between p-2.5 mb-1.5 rounded-lg"
                          style={{ background: '#0D1117', border: '1px solid rgba(59,158,255,0.15)' }}
                        >
                          <div className="flex-1 min-w-0 mr-3">
                            <p className="text-xs text-white truncate">
                              {bet.selections[0]?.matchName || 'Bet'}
                              {bet.selections.length > 1 && ` +${bet.selections.length - 1}`}
                            </p>
                            <p className="text-[10px] text-[#64748B] mt-0.5">
                              Odds {Number(bet.totalOdds).toFixed(2)} · Stake ₹{Number(bet.totalStake).toLocaleString('en-IN')}
                            </p>
                          </div>
                          <button
                            onClick={() => handleCashOut(bet.id, bet.potentialWin)}
                            className="flex-shrink-0 h-8 px-3 rounded-lg text-xs font-bold flex items-center gap-1 transition-all btn-press cursor-pointer"
                            style={{
                              background: 'linear-gradient(135deg, #3B9EFF, #2B7FD4)',
                              color: '#0D1117',
                            }}
                          >
                            ₹{cashOutAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </button>
                        </div>
                      );
                    })}
                    {pendingBets.length > 3 && (
                      <p className="text-[10px] text-[#64748B] text-center">
                        +{pendingBets.length - 3} more pending bets available in My Bets
                      </p>
                    )}
                    <div className="h-px bg-white/10 mt-3" />
                  </div>
                )}

                {selectionCount === 0 && !(isAuthenticated && pendingBets.length > 0) ? (
                  /* Empty State */
                  <div className="flex flex-col items-center justify-center px-6 py-12 min-h-[200px]">
                    <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
                      <Wallet className="h-7 w-7 text-[#64748B]" />
                    </div>
                    <p className="text-sm font-medium text-[#94A3B8] text-center">
                      Click on odds to add selections
                    </p>
                    <p className="text-xs text-[#64748B] text-center mt-1">
                      Add selections from any match to build your bet
                    </p>
                  </div>
                ) : (
                  <>
                  {/* Bet Type Toggle */}
                  <div className="flex rounded-lg bg-[#0D1117] p-1 mb-3">
                    {(['single', 'accumulator'] as BetType[]).map((type) => (
                      <button
                        key={type}
                        onClick={() => handleBetTypeToggle(type)}
                        className={`flex-1 h-9 rounded-md text-xs font-semibold uppercase tracking-wide transition-all duration-200 btn-press ${
                          betType === type
                            ? 'text-white shadow-md'
                            : 'text-[#64748B] hover:text-[#94A3B8]'
                        }`}
                        style={
                          betType === type
                            ? { background: 'linear-gradient(135deg, #1C6FBF, #165AA7)' }
                            : undefined
                        }
                      >
                        {type === 'single' ? 'Single' : 'Accumulator'}
                      </button>
                    ))}
                  </div>

                  {/* Suspended Warning */}
                  {hasSuspended && (
                    <div className="flex items-center gap-2 px-3 py-2 mb-3 rounded-lg bg-[#D29922]/10 border border-[#D29922]/20">
                      <AlertTriangle className="h-4 w-4 text-[#D29922] flex-shrink-0" />
                      <p className="text-xs text-[#D29922]">
                        Some selections are suspended. Remove them to place your bet.
                      </p>
                    </div>
                  )}

                  {/* Selections List */}
                  <div>
                    <AnimatePresence mode="popLayout">
                      {selections.map((selection) => (
                        <SelectionCard
                          key={selection.id}
                          selection={selection}
                          betType={betType}
                          stake={stakes[selection.id] ?? 0}
                          onStakeChange={setStake}
                          onQuickStake={handleQuickStake}
                          onRemove={removeSelection}
                        />
                      ))}
                    </AnimatePresence>
                  </div>

                  {/* Accumulator Section - with AnimatePresence for transitions */}
                  <AnimatePresence>
                    {betType === 'accumulator' && selectionCount > 1 && (
                      <motion.div
                        key="accumulator-section"
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="rounded-lg border border-white/10 bg-[#0D1117] p-3 space-y-2.5">
                          {/* Combined Odds */}
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-[#94A3B8]">Combined Odds</span>
                            <span className="text-sm font-semibold text-[#1C6FBF] tabular-nums">
                              {formatOdds(totalOdds)}
                            </span>
                          </div>

                          {/* Stake Input - larger with better contrast */}
                          <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#3B9EFF]">
                              ₹
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="Enter stake"
                              value={globalStake || ''}
                              onChange={(e) => handleGlobalStakeInput(e.target.value)}
                              onBlur={handleGlobalStakeBlur}
                              min={MIN_STAKE}
                              max={MAX_STAKE}
                              className="w-full h-11 pl-8 pr-3.5 bg-[#0F172A] border border-white/10 rounded-lg text-base font-semibold text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF] focus:shadow-[0_0_0_2px_rgba(28,111,191,0.3)] transition-all tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>

                          {/* Quick Stake Buttons */}
                          <div className="flex gap-1.5">
                            {QUICK_STAKE_AMOUNTS.map((amount) => (
                              <button
                                key={amount}
                                onClick={() => handleGlobalQuickStake(amount)}
                                className="flex-1 h-8 rounded-md text-xs font-semibold transition-all bg-[#1E293B] border border-white/10 text-[#94A3B8] hover:border-[#1C6FBF] hover:text-[#1C6FBF] active:scale-[0.95] btn-press"
                              >
                                {amount >= 1000 ? `${amount / 1000}K` : amount}
                              </button>
                            ))}
                          </div>

                          {/* Selection Count Info */}
                          <p className="text-[11px] text-[#64748B] text-center">
                            {selectionCount} selections &middot; Combined odds {formatOdds(totalOdds)}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Min/Max stake hint */}
                  <p className="text-[10px] text-[#64748B] text-center mt-2">
                    Min: ₹{MIN_STAKE} &middot; Max: ₹{MAX_STAKE.toLocaleString('en-IN')}
                  </p>

                  {/* Spacer for footer */}
                  <div className="h-4" />
                  </>
                )}
              </div>

              {/* ─── Summary Footer (sticky bottom) ──────────────── */}
              {selectionCount > 0 && (
                <div className="flex-shrink-0 border-t border-white/10 bg-[#1E293B] safe-bottom">
                  {/* Bet Result Toast */}
                  <AnimatePresence>
                    {lastBetResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.2 }}
                        className={`mx-4 mt-2 flex items-center gap-2 px-3 py-2 rounded-lg ${
                          lastBetResult.success
                            ? 'bg-success/10 border border-success/20'
                            : 'bg-danger/10 border border-danger/20'
                        }`}
                      >
                        {lastBetResult.success ? (
                          <CheckCircle2 className="h-4 w-4 text-success flex-shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-danger flex-shrink-0" />
                        )}
                        <span
                          className={`text-xs font-medium ${
                            lastBetResult.success ? 'text-success' : 'text-danger'
                          }`}
                        >
                          {lastBetResult.message}
                        </span>
                        <button
                          onClick={clearBetResult}
                          className="ml-auto text-[#64748B] hover:text-white btn-press"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Summary Rows */}
                  <div className="px-4 pt-3 pb-2 space-y-1.5">
                    {/* Total Stake */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#94A3B8]">Total Stake</span>
                      <span className="text-sm font-semibold text-white tabular-nums">
                        {formatCurrency(totalStake)}
                      </span>
                    </div>

                    {/* Potential Win */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#94A3B8]">Potential Win</span>
                      <span className="text-sm font-bold text-success tabular-nums">
                        {formatCurrency(potentialWin)}
                      </span>
                    </div>
                  </div>

                  {/* Insufficient Balance Warning */}
                  <AnimatePresence>
                    {insufficientBalance && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mx-4 mb-2"
                      >
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#D29922]/10 border border-[#D29922]/20">
                          <div className="flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 text-[#D29922] flex-shrink-0" />
                            <span className="text-xs font-medium text-[#D29922]">
                              Insufficient balance
                            </span>
                          </div>
                          <button
                            onClick={handleDeposit}
                            className="px-3 py-1 rounded-md bg-[#1C6FBF] text-white text-xs font-semibold hover:bg-[#165AA7] transition-colors btn-press"
                          >
                            Deposit
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Place Bet Button - Gradient with pulse animation */}
                  <div className="px-4 pb-4 pt-1">
                    <button
                      onClick={handlePlaceBet}
                      disabled={!isValid || isPlacingBet || insufficientBalance || hasSuspended}
                      className={`w-full h-12 rounded-xl text-sm font-bold uppercase tracking-wide flex items-center justify-center gap-2 text-white shadow-lg transition-all active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none disabled:active:scale-100 disabled:shadow-none btn-press ${
                        isValid && !insufficientBalance && !hasSuspended && !isPlacingBet
                          ? 'place-bet-pulse'
                          : ''
                      }`}
                      style={{ background: 'linear-gradient(135deg, #1C6FBF, #165AA7)' }}
                    >
                      {isPlacingBet ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Placing Bet...
                        </>
                      ) : (
                        <>
                          {isValid ? 'Place Bet' : 'Add Stake'}
                          {!isValid && selectionCount > 0 && totalStake === 0 && (
                            <span className="text-[10px] font-normal normal-case opacity-70">
                              — min ₹{MIN_STAKE}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
