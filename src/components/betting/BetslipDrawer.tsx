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
} from 'lucide-react';
import { useBettingStore } from '@/store/useBettingStore';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { updateBet, addTransaction } from '@/lib/localStorage';
import { QUICK_STAKE_AMOUNTS, MIN_STAKE, MAX_STAKE, Z_INDEX } from '@/lib/constants';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';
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
      type: 'spring',
      ...SPRING_CONFIGS.smooth,
      damping: 30,
      stiffness: 300,
    },
  },
  exit: {
    y: '100%',
    transition: {
      duration: ANIMATION_TIMING.betslipClose / 1000,
      ease: [0.32, 0.72, 0, 1],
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
      className={`rounded-lg border p-3 mb-2 ${
        selection.suspended
          ? 'bg-[#0D1117] border-[#D29922]/30 opacity-60'
          : 'bg-[#0D1117] border-[#21262D]'
      }`}
    >
      {/* Row 1: Match info + Remove */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-text-secondary truncate leading-tight">
            {selection.matchName}
          </p>
          <p className="text-xs text-text-muted truncate leading-tight mt-0.5">
            {selection.marketName}
          </p>
        </div>
        <button
          onClick={() => onRemove(selection.id)}
          className="flex-shrink-0 p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-[#21262D] transition-colors"
          aria-label={`Remove ${selection.outcomeName}`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Row 2: Outcome + Odds */}
      <div className="flex items-center justify-between mt-2">
        <span className="text-sm font-medium text-text-primary truncate pr-2">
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
                  : 'text-text-primary bg-[#21262D]'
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

      {/* Stake Input (single mode only) */}
      {betType === 'single' && !selection.suspended && (
        <div className="mt-2.5 space-y-2">
          {/* Stake Input */}
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted font-medium">
              ₹
            </span>
            <input
              ref={inputRef}
              type="number"
              inputMode="decimal"
              placeholder="Stake"
              value={stake || ''}
              onChange={(e) => handleStakeInput(e.target.value)}
              onBlur={handleBlur}
              min={MIN_STAKE}
              max={MAX_STAKE}
              className="w-full h-9 pl-6 pr-3 bg-[#161B22] border border-[#30363D] rounded-md text-sm font-medium text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-colors tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          {/* Quick Stake Buttons */}
          <div className="flex gap-1">
            {QUICK_STAKE_AMOUNTS.map((amount) => (
              <button
                key={amount}
                onClick={() => onQuickStake(selection.id, amount)}
                className="flex-1 h-7 rounded text-[11px] font-medium transition-colors bg-[#161B22] border border-[#30363D] text-text-secondary hover:border-brand-primary hover:text-brand-primary active:scale-[0.96]"
              >
                {amount >= 1000 ? `${amount / 1000}K` : amount}
              </button>
            ))}
          </div>
        </div>
      )}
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
    async (betId: string, potentialWin: number) => {
      if (!userId) return;
      const factor = 0.70 + Math.random() * 0.25;
      const amount = Math.round(potentialWin * factor * 100) / 100;

      updateBet(betId, { status: 'cash_out' });
      const newBalance = balance + amount;
      updateBalance(newBalance);

      addTransaction({
        userId,
        type: 'win',
        amount,
        balanceAfter: newBalance,
        description: `Cash Out: ₹${amount.toLocaleString('en-IN')}`,
      });

      refreshTransactions();
      loadBets();

      addToast({
        type: 'success',
        title: 'Cash Out Successful!',
        message: `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })} credited`,
      });
    },
    [userId, balance, updateBalance, refreshTransactions, loadBets, addToast]
  );

  return (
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
            className="absolute bottom-0 left-0 right-0 flex flex-col bg-[#161B22] rounded-t-2xl"
            style={{ maxHeight: '85vh' }}
            role="dialog"
            aria-modal="true"
            aria-label="Bet Slip"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-2 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-[#30363D]" />
            </div>

            {/* ─── Header ──────────────────────────────────────── */}
            <div className="flex items-center justify-between px-4 py-2 flex-shrink-0 border-b border-[#21262D]">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-text-primary">
                  Bet Slip
                </h2>
                {selectionCount > 0 && (
                  <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-brand-primary text-white text-[11px] font-bold tabular-nums">
                    {selectionCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {selectionCount > 0 && (
                  <button
                    onClick={handleClearAll}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-text-muted hover:text-danger hover:bg-danger/10 transition-colors"
                    aria-label="Clear all selections"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Clear</span>
                  </button>
                )}
                <button
                  onClick={closeBetslip}
                  className="flex items-center justify-center w-8 h-8 rounded-md text-text-muted hover:text-text-primary hover:bg-[#21262D] transition-colors"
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
                    <HandCoins className="h-4 w-4 text-[#FFB800]" />
                    <p className="text-xs font-semibold text-[#FFB800] uppercase tracking-wide">Cash Out</p>
                    <span className="text-[10px] text-[#6E7681]">({pendingBets.length})</span>
                  </div>
                  {pendingBets.slice(0, 3).map((bet) => {
                    const cashOutFactor = 0.70 + Math.random() * 0.25;
                    const cashOutAmt = Math.round(bet.potentialWin * cashOutFactor * 100) / 100;
                    return (
                      <div
                        key={bet.id}
                        className="flex items-center justify-between p-2.5 mb-1.5 rounded-lg"
                        style={{ background: '#0D1117', border: '1px solid rgba(255,184,0,0.15)' }}
                      >
                        <div className="flex-1 min-w-0 mr-3">
                          <p className="text-xs text-text-primary truncate">
                            {bet.selections[0]?.matchName || 'Bet'}
                            {bet.selections.length > 1 && ` +${bet.selections.length - 1}`}
                          </p>
                          <p className="text-[10px] text-[#6E7681] mt-0.5">
                            Odds {bet.totalOdds.toFixed(2)} · Stake ₹{bet.totalStake.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <button
                          onClick={() => handleCashOut(bet.id, bet.potentialWin)}
                          className="flex-shrink-0 h-8 px-3 rounded-lg text-xs font-bold flex items-center gap-1 transition-all active:scale-[0.96] cursor-pointer"
                          style={{
                            background: 'linear-gradient(135deg, #FFB800, #FF8C00)',
                            color: '#0D1117',
                          }}
                        >
                          ₹{cashOutAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </button>
                      </div>
                    );
                  })}
                  {pendingBets.length > 3 && (
                    <p className="text-[10px] text-[#6E7681] text-center">
                      +{pendingBets.length - 3} more pending bets available in My Bets
                    </p>
                  )}
                  <div className="h-px bg-[#21262D] mt-3" />
                </div>
              )}

              {selectionCount === 0 && !(isAuthenticated && pendingBets.length > 0) ? (
                /* Empty State */
                <div className="flex flex-col items-center justify-center px-6 py-12 min-h-[200px]">
                  <div className="w-16 h-16 rounded-full bg-[#21262D] flex items-center justify-center mb-4">
                    <Wallet className="h-7 w-7 text-text-muted" />
                  </div>
                  <p className="text-sm font-medium text-text-secondary text-center">
                    Click on odds to add selections
                  </p>
                  <p className="text-xs text-text-muted text-center mt-1">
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
                      className={`flex-1 h-8 rounded-md text-xs font-semibold uppercase tracking-wide transition-all ${
                        betType === type
                          ? 'bg-brand-primary text-white shadow-sm'
                          : 'text-text-muted hover:text-text-secondary'
                      }`}
                    >
                      {type === 'single' ? 'Single' : 'Accumulator'}
                    </button>
                  ))}
                </div>

                {/* Suspended Warning */}
                {hasSuspended && (
                  <div className="flex items-center gap-2 px-3 py-2 mb-3 rounded-lg bg-warning/10 border border-warning/20">
                    <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0" />
                    <p className="text-xs text-warning">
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

                {/* Accumulator Section */}
                {betType === 'accumulator' && selectionCount > 1 && (
                  <div className="mt-2 rounded-lg border border-[#21262D] bg-[#0D1117] p-3 space-y-2.5">
                    {/* Combined Odds */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-text-secondary">Combined Odds</span>
                      <span className="text-sm font-semibold text-brand-primary tabular-nums">
                        {formatOdds(totalOdds)}
                      </span>
                    </div>

                    {/* Stake Input */}
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted font-medium">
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
                        className="w-full h-10 pl-6 pr-3 bg-[#161B22] border border-[#30363D] rounded-md text-sm font-medium text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-colors tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>

                    {/* Quick Stake Buttons */}
                    <div className="flex gap-1">
                      {QUICK_STAKE_AMOUNTS.map((amount) => (
                        <button
                          key={amount}
                          onClick={() => handleGlobalQuickStake(amount)}
                          className="flex-1 h-8 rounded text-xs font-medium transition-colors bg-[#161B22] border border-[#30363D] text-text-secondary hover:border-brand-primary hover:text-brand-primary active:scale-[0.96]"
                        >
                          {amount >= 1000 ? `${amount / 1000}K` : amount}
                        </button>
                      ))}
                    </div>

                    {/* Selection Count Info */}
                    <p className="text-[11px] text-text-muted text-center">
                      {selectionCount} selections &middot; Combined odds {formatOdds(totalOdds)}
                    </p>
                  </div>
                )}

                {/* Min/Max stake hint */}
                <p className="text-[10px] text-text-muted text-center mt-2">
                  Min: ₹{MIN_STAKE} &middot; Max: ₹{MAX_STAKE.toLocaleString('en-IN')}
                </p>

                {/* Spacer for footer */}
                <div className="h-4" />
                </>
              )}
            </div>

            {/* ─── Summary Footer (sticky bottom) ──────────────── */}
            {selectionCount > 0 && (
              <div className="flex-shrink-0 border-t border-[#21262D] bg-[#161B22] safe-bottom">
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
                        className="ml-auto text-text-muted hover:text-text-primary"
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
                    <span className="text-xs text-text-secondary">Total Stake</span>
                    <span className="text-sm font-semibold text-text-primary tabular-nums">
                      {formatCurrency(totalStake)}
                    </span>
                  </div>

                  {/* Potential Win */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-secondary">Potential Win</span>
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
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-warning/10 border border-warning/20">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-warning flex-shrink-0" />
                          <span className="text-xs font-medium text-warning">
                            Insufficient balance
                          </span>
                        </div>
                        <button
                          onClick={handleDeposit}
                          className="px-3 py-1 rounded-md bg-brand-primary text-white text-xs font-semibold hover:bg-brand-primary/90 transition-colors active:scale-[0.97]"
                        >
                          Deposit
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Place Bet Button */}
                <div className="px-4 pb-4 pt-1">
                  <button
                    onClick={handlePlaceBet}
                    disabled={!isValid || isPlacingBet || insufficientBalance || hasSuspended}
                    className="w-full h-12 rounded-xl text-sm font-bold uppercase tracking-wide transition-all active:scale-[0.98] flex items-center justify-center gap-2 bg-brand-primary text-white hover:bg-brand-primary/90 disabled:opacity-40 disabled:pointer-events-none disabled:active:scale-100 shadow-lg shadow-brand-primary/20"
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
  );
}
