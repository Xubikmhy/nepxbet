'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Wallet, Building2, Smartphone, Loader2, ArrowUpCircle, ShieldCheck, ArrowRight, AlertTriangle } from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';
import type { Transaction } from '@/lib/localStorage';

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

const confirmVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15 } },
};

// ─── Constants ───────────────────────────────────────────────────────────────

const MIN_WITHDRAW = 100;
const QUICK_AMOUNTS = [100, 500, 1000, 5000, 10000];

const PAYMENT_METHODS = [
  { id: 'bank', label: 'Bank Transfer', icon: Building2, description: '1-3 business days' },
  { id: 'upi', label: 'UPI', icon: Smartphone, description: 'Instant - 24 hours' },
] as const;

type Step = 'form' | 'confirm' | 'processing' | 'success';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatTimeAgo(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diff = now - then;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ─── WithdrawModal Component ────────────────────────────────────────────────

export default function WithdrawModal() {
  const isWithdrawModalOpen = useUIStore((s) => s.isWithdrawModalOpen);
  const closeWithdrawModal = useUIStore((s) => s.closeWithdrawModal);
  const addToast = useUIStore((s) => s.addToast);
  const balance = useUserStore((s) => s.balance);
  const withdraw = useUserStore((s) => s.withdraw);
  const recentTransactions = useUserStore((s) => s.recentTransactions);

  const [step, setStep] = useState<Step>('form');
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank');
  const [isLoading, setIsLoading] = useState(false);

  const activeAmount = selectedAmount ?? (customAmount ? parseFloat(customAmount) : 0);
  const isAmountValid = activeAmount >= MIN_WITHDRAW && activeAmount <= balance;
  const maxWithdraw = balance;

  // Track previous open state to reset form on open
  const prevOpenRef = useRef(false);
  const [localStep, setLocalStep] = useState<string | null>(null);
  const [localAmount, setLocalAmount] = useState<number | null>(null);
  const [localCustom, setLocalCustom] = useState<string | null>(null);
  const [localMethod, setLocalMethod] = useState<string | null>(null);
  const [localLoading, setLocalLoading] = useState(false);

  useEffect(() => {
    if (isWithdrawModalOpen && !prevOpenRef.current) {
      prevOpenRef.current = isWithdrawModalOpen;
    }
  }, [isWithdrawModalOpen]);

  // Derived local state
  const step = localStep ?? 'form';
  const selectedAmount = localAmount;
  const customAmount = localCustom ?? '';
  const paymentMethod = localMethod ?? 'bank';
  const isLoading = localLoading ?? false;

  // Setters that update local state
  const handleSetStep = (s: string) => setLocalStep(s);
  const handleSetSelectedAmount = (a: number | null) => setLocalAmount(a);
  const handleSetCustomAmount = (c: string) => setLocalCustom(c);
  const handleSetPaymentMethod = (m: string) => setLocalMethod(m);
  const handleSetIsLoading = (l: boolean) => setLocalLoading(l);

  // Body scroll lock
  useEffect(() => {
    if (isWithdrawModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isWithdrawModalOpen]);

  const handleSubmit = useCallback(async () => {
    if (!isAmountValid) return;
    handleSetStep('confirm');
  }, [isAmountValid]);

  const handleConfirm = useCallback(async () => {
    handleSetIsLoading(true);
    handleSetStep('processing');

    // Simulate processing delay
    await new Promise((r) => setTimeout(r, 1500));

    const success = withdraw(activeAmount);

    if (success) {
      handleSetStep('success');
      addToast({
        type: 'success',
        title: 'Withdrawal Initiated!',
        message: `${formatCurrency(activeAmount)} withdrawal is being processed`,
      });
    } else {
      handleSetStep('form');
      setIsLoading(false);
      addToast({
        type: 'error',
        title: 'Withdrawal Failed',
        message: 'Insufficient balance. Please try a smaller amount.',
      });
    }
  }, [activeAmount, withdraw, addToast]);

  const handleDone = useCallback(() => {
    closeWithdrawModal();
  }, [closeWithdrawModal]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget && step !== 'processing') closeWithdrawModal();
    },
    [closeWithdrawModal, step]
  );

  const handleQuickAmount = useCallback((amount: number) => {
    if (amount > balance) return;
    setSelectedAmount(amount);
    setCustomAmount('');
  }, [balance]);

  const handleCustomAmountChange = useCallback((value: string) => {
    const num = parseFloat(value.replace(/[^0-9.]/g, ''));
    setSelectedAmount(null);
    setCustomAmount(value);
  }, []);

  const handleWithdrawAll = useCallback(() => {
    setSelectedAmount(balance);
    setCustomAmount('');
  }, [balance]);

  // Recent withdrawal transactions
  const recentWithdrawals = recentTransactions
    .filter((t: Transaction) => t.type === 'withdraw')
    .slice(0, 3);

  const selectedMethodLabel = PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label ?? 'Bank Transfer';

  return (
    <AnimatePresence>
      {isWithdrawModalOpen && (
        <div className="fixed inset-0" style={{ zIndex: Z_INDEX.modal }}>
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: ANIMATION_TIMING.betslipOpen / 1000 }}
            className="absolute inset-0 bg-black/70"
            onClick={handleBackdropClick}
            aria-hidden="true"
          />

          {/* Modal Card */}
          <motion.div
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-0 left-0 right-0 flex flex-col rounded-t-2xl mx-auto"
            style={{ maxWidth: '28rem', background: '#161B22' }}
            role="dialog"
            aria-modal="true"
            aria-label="Withdraw Funds"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Close button */}
            {step !== 'processing' && (
              <div className="flex justify-end px-4 pb-1 flex-shrink-0">
                <button
                  onClick={closeWithdrawModal}
                  className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Content */}
            <div className="overflow-y-auto overscroll-contain px-6 pb-8 pt-2 max-h-[85vh]">
              <AnimatePresence mode="wait">
                {/* ─── Step: Form ──────────────────────────────── */}
                {step === 'form' && (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    <h2 className="text-lg font-bold text-white">Withdraw Funds</h2>

                    {/* Current Balance */}
                    <div
                      className="mt-3 rounded-xl p-4 flex items-center gap-3"
                      style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,107,0,0.15)' }}>
                        <Wallet className="h-5 w-5" style={{ color: '#FF6B00' } as React.CSSProperties} />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-[#8B949E]">Available Balance</p>
                        <p className="text-xl font-bold text-white tabular-nums">{formatCurrency(balance)}</p>
                      </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div className="mt-5">
                      <p className="text-xs font-medium text-[#8B949E] mb-2.5">Withdrawal Method</p>
                      <div className="flex gap-2">
                        {PAYMENT_METHODS.map((method) => {
                          const Icon = method.icon;
                          const isActive = paymentMethod === method.id;
                          return (
                            <button
                              key={method.id}
                              onClick={() => setPaymentMethod(method.id)}
                              className="flex-1 h-auto py-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all active:scale-[0.97]"
                              style={{
                                background: isActive ? 'rgba(255,107,0,0.1)' : '#0D1117',
                                border: isActive ? '1px solid #FF6B00' : '1px solid rgba(255,255,255,0.1)',
                              }}
                            >
                              <Icon className="h-4 w-4" style={{ color: isActive ? '#FF6B00' : '#6E7681' } as React.CSSProperties} />
                              <span
                                className="text-[11px] font-medium"
                                style={{ color: isActive ? '#FFFFFF' : '#8B949E' }}
                              >
                                {method.label}
                              </span>
                              <span className="text-[9px]" style={{ color: isActive ? '#FF6B00' : '#6E7681' }}>
                                {method.description}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Amount Buttons */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between mb-2.5">
                        <p className="text-xs font-medium text-[#8B949E]">Amount</p>
                        <button
                          onClick={handleWithdrawAll}
                          className="text-[10px] font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                        >
                          Withdraw All
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {QUICK_AMOUNTS.filter((a) => a <= balance).map((amount) => (
                          <button
                            key={amount}
                            onClick={() => handleQuickAmount(amount)}
                            className="h-9 px-4 rounded-full text-sm font-semibold transition-all active:scale-[0.96]"
                            style={{
                              background: selectedAmount === amount ? '#FF6B00' : '#0D1117',
                              color: selectedAmount === amount ? '#FFFFFF' : '#8B949E',
                              border: selectedAmount === amount ? '1px solid #FF6B00' : '1px solid rgba(255,255,255,0.1)',
                            }}
                          >
                            ₹{amount.toLocaleString('en-IN')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Amount Input */}
                    <div className="mt-4">
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#6E7681] font-medium">
                          ₹
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={customAmount || (selectedAmount ? selectedAmount.toString() : '')}
                          onChange={(e) => handleCustomAmountChange(e.target.value)}
                          onFocus={(e) => {
                            setSelectedAmount(null);
                            e.target.style.borderColor = '#FF6B00';
                            e.target.style.boxShadow = '0 0 0 3px rgba(255,107,0,0.3)';
                          }}
                          onBlur={(e) => {
                            e.target.style.borderColor = 'rgba(255,255,255,0.1)';
                            e.target.style.boxShadow = 'none';
                          }}
                          placeholder="Enter amount"
                          min={MIN_WITHDRAW}
                          max={maxWithdraw}
                          className="w-full h-11 pl-8 pr-3 rounded-lg text-sm text-white placeholder-[#6E7681] transition-all outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          style={{
                            background: '#0D1117',
                            border: '1px solid rgba(255,255,255,0.1)',
                          }}
                        />
                      </div>
                      {/* Validation messages */}
                      {activeAmount > 0 && activeAmount < MIN_WITHDRAW && (
                        <p className="text-[11px] text-red-400 mt-1.5">Minimum withdrawal is ₹{MIN_WITHDRAW}</p>
                      )}
                      {activeAmount > maxWithdraw && (
                        <p className="text-[11px] text-red-400 mt-1.5">Amount exceeds your balance</p>
                      )}
                      {activeAmount > 0 && activeAmount <= maxWithdraw && (
                        <p className="text-[11px] text-[#6E7681] mt-1.5">
                          You'll receive: <span className="text-white font-medium">{formatCurrency(activeAmount)}</span>
                        </p>
                      )}
                    </div>

                    {/* Withdraw Button */}
                    <button
                      onClick={handleSubmit}
                      disabled={!isAmountValid}
                      className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
                      style={{ background: '#FF6B00' }}
                    >
                      Withdraw {formatCurrency(activeAmount)}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    {/* Recent Withdrawals */}
                    {recentWithdrawals.length > 0 && (
                      <div className="mt-6">
                        <p className="text-xs font-medium text-[#8B949E] mb-2.5">Recent Withdrawals</p>
                        <div className="space-y-2">
                          {recentWithdrawals.map((tx: Transaction) => (
                            <div
                              key={tx.id}
                              className="flex items-center gap-3 p-3 rounded-lg"
                              style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                            >
                              <div
                                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                                style={{ background: 'rgba(255,107,0,0.1)' }}
                              >
                                <ArrowUpCircle className="h-4 w-4 text-[#FF6B00]" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">{tx.description}</p>
                                <p className="text-[11px] text-[#6E7681]">{formatTimeAgo(tx.timestamp)}</p>
                              </div>
                              <span className="text-sm font-semibold text-[#FF6B00] tabular-nums">
                                -{formatCurrency(tx.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Min withdrawal hint */}
                    <p className="text-[10px] text-[#6E7681] text-center mt-4">
                      Minimum withdrawal: ₹{MIN_WITHDRAW}. Processing time varies by method.
                    </p>
                  </motion.div>
                )}

                {/* ─── Step: Confirm ────────────────────────────── */}
                {step === 'confirm' && (
                  <motion.div
                    key="confirm"
                    variants={confirmVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    <h2 className="text-lg font-bold text-white">Confirm Withdrawal</h2>
                    <p className="text-xs text-[#8B949E] mt-1">Please review the details below</p>

                    {/* Summary Card */}
                    <div
                      className="mt-5 rounded-xl p-4 space-y-3"
                      style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#8B949E]">Amount</span>
                        <span className="text-lg font-bold text-white tabular-nums">{formatCurrency(activeAmount)}</span>
                      </div>
                      <div className="h-px bg-white/5" />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#8B949E]">Method</span>
                        <span className="text-sm font-medium text-white">{selectedMethodLabel}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#8B949E]">Processing Time</span>
                        <span className="text-sm font-medium text-[#8B949E]">
                          {paymentMethod === 'upi' ? 'Instant - 24 hours' : '1-3 business days'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#8B949E]">Fee</span>
                        <span className="text-sm font-medium text-green-400">Free</span>
                      </div>
                    </div>

                    {/* Info note */}
                    <div className="mt-4 flex items-start gap-2 p-3 rounded-lg" style={{ background: 'rgba(255,107,0,0.08)', border: '1px solid rgba(255,107,0,0.15)' }}>
                      <ShieldCheck className="h-4 w-4 text-[#FF6B00] flex-shrink-0 mt-0.5" />
                      <p className="text-[11px] text-[#8B949E] leading-relaxed">
                        Your withdrawal request will be processed securely. The amount will be deducted from your balance immediately.
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={() => handleSetStep('form')}
                        className="flex-1 h-12 rounded-xl text-sm font-semibold transition-all active:scale-[0.97]"
                        style={{
                          background: '#0D1117',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: '#8B949E',
                        }}
                      >
                        Go Back
                      </button>
                      <button
                        onClick={handleConfirm}
                        className="flex-1 h-12 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        style={{ background: '#FF6B00' }}
                      >
                        Confirm
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ─── Step: Processing ─────────────────────────── */}
                {step === 'processing' && (
                  <motion.div
                    key="processing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="flex flex-col items-center justify-center py-16"
                  >
                    <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6" style={{ background: 'rgba(255,107,0,0.15)' }}>
                      <Loader2 className="h-8 w-8 text-[#FF6B00] animate-spin" />
                    </div>
                    <h3 className="text-lg font-bold text-white">Processing Withdrawal</h3>
                    <p className="text-sm text-[#8B949E] mt-2">Please wait while we process your request...</p>
                  </motion.div>
                )}

                {/* ─── Step: Success ────────────────────────────── */}
                {step === 'success' && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col items-center justify-center py-10"
                  >
                    {/* Success Icon */}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', ...SPRING_CONFIGS.bouncy, delay: 0.1 }}
                      className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
                      style={{ background: 'rgba(34,197,94,0.15)' }}
                    >
                      <ShieldCheck className="h-10 w-10 text-green-400" />
                    </motion.div>

                    <h3 className="text-lg font-bold text-white">Withdrawal Initiated!</h3>
                    <p className="text-2xl font-bold text-[#FF6B00] tabular-nums mt-2">{formatCurrency(activeAmount)}</p>
                    <p className="text-sm text-[#8B949E] mt-1 text-center">
                      via {selectedMethodLabel}
                    </p>

                    {/* ETA */}
                    <div
                      className="mt-5 w-full rounded-xl p-4 flex items-center gap-3"
                      style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(28,111,191,0.15)' }}>
                        <AlertTriangle className="h-5 w-5 text-[#1C6FBF]" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">Estimated Arrival</p>
                        <p className="text-xs text-[#8B949E]">
                          {paymentMethod === 'upi' ? 'Within 24 hours' : '1-3 business days'}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handleDone}
                      className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98]"
                      style={{ background: '#FF6B00' }}
                    >
                      Done
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
