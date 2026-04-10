'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  Building2,
  Smartphone,
  Loader2,
  ArrowUpCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Check,
  Copy,
} from 'lucide-react';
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

const stateVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 60 : -60,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { duration: ANIMATION_TIMING.normal / 1000, ease: 'easeOut' },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -60 : 60,
    opacity: 0,
    transition: { duration: 0.15, ease: 'easeIn' },
  }),
};

const successVariants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: 'spring', ...SPRING_CONFIGS.bouncy },
  },
};

// ─── Constants ───────────────────────────────────────────────────────────────

const MIN_WITHDRAW = 100;
const MAX_WITHDRAW = 500000;
const QUICK_AMOUNTS = [100, 500, 1000, 5000, 10000];

const PAYMENT_METHODS = [
  { id: 'bank', label: 'Bank Transfer', icon: Building2, description: '1-3 business days' },
  { id: 'upi', label: 'UPI', icon: Smartphone, description: 'Instant - 24 hours' },
] as const;

type Step = 1 | 2 | 'processing' | 'success';

const STEP_LABELS: Record<number, string> = {
  1: 'Amount',
  2: 'Confirm',
};

const MOCK_BANK_ACCOUNT = {
  accountHolder: 'Nepxbet Gaming Pvt Ltd',
  accountNumber: '50100123456789',
  bankName: 'HDFC Bank',
  ifscCode: 'HDFC0001234',
  upiId: 'nepxbet@hdfcbank',
};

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

// ─── Copy Field Sub-component ────────────────────────────────────────────────

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const addToast = useUIStore((s) => s.addToast);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      addToast({
        type: 'success',
        title: 'Copied!',
        message: `${label} copied to clipboard`,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast({ type: 'error', title: 'Failed to copy' });
    }
  }, [value, label, addToast]);

  return (
    <div
      className="flex items-center justify-between gap-3 p-3 rounded-lg"
      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-[#64748B] mb-0.5">{label}</p>
        <p className="text-sm font-medium text-white truncate tabular-nums">{value}</p>
      </div>
      <button
        onClick={handleCopy}
        className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all active:scale-[0.97]"
        style={{
          background: copied ? 'rgba(22,163,74,0.15)' : 'rgba(28,111,191,0.15)',
        }}
        aria-label={`Copy ${label}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[#16A34A]" />
        ) : (
          <Copy className="h-3.5 w-3.5 text-[#1C6FBF]" />
        )}
      </button>
    </div>
  );
}

// ─── WithdrawModal Component ────────────────────────────────────────────────

export default function WithdrawModal() {
  const isWithdrawModalOpen = useUIStore((s) => s.isWithdrawModalOpen);
  const closeWithdrawModal = useUIStore((s) => s.closeWithdrawModal);
  const addToast = useUIStore((s) => s.addToast);
  const balance = useUserStore((s) => s.balance);
  const withdraw = useUserStore((s) => s.withdraw);
  const recentTransactions = useUserStore((s) => s.recentTransactions);

  const [step, setStep] = useState<Step>(1);
  const [direction, setDirection] = useState(1);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('bank');
  const [isLoading, setIsLoading] = useState(false);

  const activeAmount = selectedAmount ?? (customAmount ? parseFloat(customAmount) : 0);
  const isAmountValid = activeAmount >= MIN_WITHDRAW && activeAmount <= balance && activeAmount <= MAX_WITHDRAW;
  const maxWithdraw = Math.min(balance, MAX_WITHDRAW);

  // Track previous open state to reset form on open
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (isWithdrawModalOpen && !prevOpenRef.current) {
      setStep(1); // eslint-disable-line react-hooks/set-state-in-effect
      setSelectedAmount(null);
      setCustomAmount('');
      setPaymentMethod('bank');
      setIsLoading(false);
      prevOpenRef.current = true;
    }
    if (!isWithdrawModalOpen) {
      prevOpenRef.current = false;
    }
  }, [isWithdrawModalOpen]);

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

  const goForward = useCallback(() => {
    setDirection(1);
    setStep(2);
  }, []);

  const goBack = useCallback(() => {
    setDirection(-1);
    setStep(1);
  }, []);

  const handleConfirm = useCallback(async () => {
    setIsLoading(true);
    setStep('processing');

    // Simulate processing delay
    await new Promise((r) => setTimeout(r, 1500));

    const success = withdraw(activeAmount);

    if (success) {
      setStep('success');
      addToast({
        type: 'success',
        title: 'Withdrawal Initiated!',
        message: `${formatCurrency(activeAmount)} withdrawal is being processed`,
      });
    } else {
      setStep(1);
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

  const selectedMethodData = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
  const selectedMethodLabel = selectedMethodData?.label ?? 'Bank Transfer';

  // Current numeric step for progress indicator
  const currentNumericStep = typeof step === 'number' ? step : 0;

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
            style={{ maxWidth: '28rem', background: '#0F172A' }}
            role="dialog"
            aria-modal="true"
            aria-label="Withdraw Funds"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pb-2 flex-shrink-0">
              <div className="flex items-center gap-3">
                {step === 2 && !isLoading ? (
                  <button
                    onClick={goBack}
                    className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors active:scale-[0.97]"
                    aria-label="Go back"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="w-8" />
                )}
                <h2 className="text-lg font-bold text-white">
                  {step === 'success' ? 'Withdrawal Confirmed' : 'Withdraw Funds'}
                </h2>
              </div>
              {step !== 'processing' && (
                <button
                  onClick={closeWithdrawModal}
                  className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors active:scale-[0.97]"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Step Indicator */}
            {(step === 1 || step === 2) && (
              <div className="flex items-center gap-2 px-5 pb-3 flex-shrink-0">
                {[1, 2].map((s) => (
                  <div key={s} className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all"
                      style={{
                        background: s <= currentNumericStep ? '#1C6FBF' : '#1E293B',
                        color: s <= currentNumericStep ? '#FFFFFF' : '#64748B',
                        border: s <= currentNumericStep ? '1px solid #1C6FBF' : '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      {s < currentNumericStep ? <Check className="h-3 w-3" /> : s}
                    </div>
                    {s < 2 && (
                      <div
                        className="w-8 h-0.5 rounded-full transition-all"
                        style={{ background: s < currentNumericStep ? '#1C6FBF' : 'rgba(255,255,255,0.1)' }}
                      />
                    )}
                  </div>
                ))}
                <span className="ml-1 text-[10px] font-medium text-[#1C6FBF]">
                  {STEP_LABELS[currentNumericStep]}
                </span>
              </div>
            )}

            {/* Content */}
            <div className="overflow-y-auto overscroll-contain px-5 pb-8 pt-2 max-h-[85vh] flex-1">
              <AnimatePresence mode="wait" custom={direction}>
                {/* ─── Step 1: Form ──────────────────────────────── */}
                {step === 1 && (
                  <motion.div
                    key="form"
                    custom={direction}
                    variants={stateVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {/* Current Balance */}
                    <div
                      className="rounded-xl p-4 flex items-center gap-3"
                      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: 'rgba(28,111,191,0.15)' }}
                      >
                        <Wallet className="h-5 w-5" style={{ color: '#1C6FBF' } as React.CSSProperties} />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-[#94A3B8]">Available Balance</p>
                        <p className="text-xl font-bold text-white tabular-nums">{formatCurrency(balance)}</p>
                      </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div className="mt-5">
                      <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Withdrawal Method</p>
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
                                background: isActive ? 'rgba(28,111,191,0.1)' : '#1E293B',
                                border: isActive ? '1px solid #1C6FBF' : '1px solid rgba(255,255,255,0.05)',
                              }}
                            >
                              <Icon className="h-4 w-4" style={{ color: isActive ? '#1C6FBF' : '#64748B' } as React.CSSProperties} />
                              <span
                                className="text-[11px] font-medium"
                                style={{ color: isActive ? '#FFFFFF' : '#94A3B8' }}
                              >
                                {method.label}
                              </span>
                              <span className="text-[9px]" style={{ color: isActive ? '#1C6FBF' : '#64748B' }}>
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
                        <p className="text-xs font-medium text-[#94A3B8]">Amount</p>
                        <button
                          onClick={handleWithdrawAll}
                          className="text-[10px] font-semibold text-[#1C6FBF] hover:underline cursor-pointer"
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
                              background: selectedAmount === amount ? '#1C6FBF' : '#1E293B',
                              color: selectedAmount === amount ? '#FFFFFF' : '#94A3B8',
                              border: selectedAmount === amount ? '1px solid #1C6FBF' : '1px solid rgba(255,255,255,0.1)',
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
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#64748B] font-medium">
                          ₹
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={customAmount || (selectedAmount ? selectedAmount.toString() : '')}
                          onChange={(e) => handleCustomAmountChange(e.target.value)}
                          onFocus={(e) => {
                            setSelectedAmount(null);
                            e.target.style.borderColor = '#1C6FBF';
                            e.target.style.boxShadow = '0 0 0 3px rgba(28,111,191,0.3)';
                          }}
                          onBlur={(e) => {
                            e.target.style.borderColor = 'rgba(255,255,255,0.1)';
                            e.target.style.boxShadow = 'none';
                          }}
                          placeholder="Enter amount"
                          min={MIN_WITHDRAW}
                          max={maxWithdraw}
                          className="w-full h-11 pl-8 pr-3 rounded-lg text-sm text-white placeholder-[#64748B] transition-all outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          style={{
                            background: '#1E293B',
                            border: '1px solid rgba(255,255,255,0.1)',
                          }}
                        />
                      </div>
                      {/* Validation messages */}
                      {activeAmount > 0 && activeAmount < MIN_WITHDRAW && (
                        <p className="text-[11px] text-[#FF4444] mt-1.5">
                          Minimum withdrawal is ₹{MIN_WITHDRAW.toLocaleString('en-IN')}
                        </p>
                      )}
                      {activeAmount > MAX_WITHDRAW && (
                        <p className="text-[11px] text-[#FF4444] mt-1.5">
                          Maximum withdrawal is ₹{MAX_WITHDRAW.toLocaleString('en-IN')} per transaction
                        </p>
                      )}
                      {activeAmount > balance && activeAmount <= MAX_WITHDRAW && (
                        <p className="text-[11px] text-[#FF4444] mt-1.5">
                          Amount exceeds your balance
                        </p>
                      )}
                      {activeAmount > 0 && activeAmount >= MIN_WITHDRAW && activeAmount <= maxWithdraw && (
                        <p className="text-[11px] text-[#64748B] mt-1.5">
                          You&apos;ll receive: <span className="text-white font-medium">{formatCurrency(activeAmount)}</span>
                        </p>
                      )}
                    </div>

                    {/* Min/Max hints */}
                    <div className="flex items-center justify-between mt-3 px-1">
                      <p className="text-[10px] text-[#64748B]">
                        Min: <span className="text-[#94A3B8] font-medium">₹{MIN_WITHDRAW.toLocaleString('en-IN')}</span>
                      </p>
                      <p className="text-[10px] text-[#64748B]">
                        Max: <span className="text-[#94A3B8] font-medium">₹{MAX_WITHDRAW.toLocaleString('en-IN')}</span>
                      </p>
                    </div>

                    {/* Withdraw Button */}
                    <button
                      onClick={goForward}
                      disabled={!isAmountValid}
                      className="w-full h-12 mt-4 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
                      style={{ background: '#1C6FBF' }}
                    >
                      Withdraw {formatCurrency(activeAmount)}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    {/* Recent Withdrawals */}
                    {recentWithdrawals.length > 0 && (
                      <div className="mt-6">
                        <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Recent Withdrawals</p>
                        <div className="space-y-2">
                          {recentWithdrawals.map((tx: Transaction) => (
                            <div
                              key={tx.id}
                              className="flex items-center gap-3 p-3 rounded-lg"
                              style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                            >
                              <div
                                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                                style={{ background: 'rgba(28,111,191,0.1)' }}
                              >
                                <ArrowUpCircle className="h-4 w-4 text-[#1C6FBF]" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">{tx.description}</p>
                                <p className="text-[11px] text-[#64748B]">{formatTimeAgo(tx.timestamp)}</p>
                              </div>
                              <span className="text-sm font-semibold text-[#1C6FBF] tabular-nums">
                                -{formatCurrency(tx.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Processing hint */}
                    <p className="text-[10px] text-[#64748B] text-center mt-4">
                      Processing time varies by method. No fees on withdrawals.
                    </p>
                  </motion.div>
                )}

                {/* ─── Step 2: Confirm ────────────────────────────── */}
                {step === 2 && (
                  <motion.div
                    key="confirm"
                    custom={direction}
                    variants={stateVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    <p className="text-xs text-[#94A3B8]">Please review the details below</p>

                    {/* Summary Card */}
                    <div
                      className="mt-4 rounded-xl p-4 space-y-3"
                      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#94A3B8]">Amount</span>
                        <span className="text-lg font-bold text-[#FFB800] tabular-nums">{formatCurrency(activeAmount)}</span>
                      </div>
                      <div className="h-px bg-white/5" />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#94A3B8]">Method</span>
                        <span className="text-sm font-medium text-white">{selectedMethodLabel}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#94A3B8]">Processing Time</span>
                        <span className="text-sm font-medium text-[#94A3B8]">
                          {paymentMethod === 'upi' ? 'Instant - 24 hours' : '1-3 business days'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#94A3B8]">Fee</span>
                        <span className="text-sm font-medium text-green-400">Free</span>
                      </div>
                    </div>

                    {/* Destination Bank Details */}
                    {paymentMethod === 'bank' && (
                      <div className="mt-5">
                        <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Funds will be sent to</p>
                        <div className="space-y-2">
                          <CopyField label="Bank" value={MOCK_BANK_ACCOUNT.bankName} />
                          <CopyField label="Account Number" value={MOCK_BANK_ACCOUNT.accountNumber} />
                          <CopyField label="IFSC Code" value={MOCK_BANK_ACCOUNT.ifscCode} />
                        </div>
                      </div>
                    )}

                    {/* Destination UPI Details */}
                    {paymentMethod === 'upi' && (
                      <div className="mt-5">
                        <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Funds will be sent to</p>
                        <div className="space-y-2">
                          <CopyField label="UPI ID" value={MOCK_BANK_ACCOUNT.upiId} />
                        </div>
                      </div>
                    )}

                    {/* Info note */}
                    <div
                      className="mt-4 flex items-start gap-2 p-3 rounded-lg"
                      style={{ background: 'rgba(28,111,191,0.08)', border: '1px solid rgba(28,111,191,0.15)' }}
                    >
                      <ShieldCheck className="h-4 w-4 text-[#1C6FBF] flex-shrink-0 mt-0.5" />
                      <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                        Your withdrawal request will be processed securely. The amount will be deducted from your balance immediately.
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={goBack}
                        className="flex-1 h-12 rounded-xl text-sm font-semibold text-[#94A3B8] transition-all active:scale-[0.97]"
                        style={{
                          background: '#1E293B',
                          border: '1px solid rgba(255,255,255,0.1)',
                        }}
                      >
                        Go Back
                      </button>
                      <button
                        onClick={handleConfirm}
                        className="flex-1 h-12 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        style={{ background: '#1C6FBF' }}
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
                    <div
                      className="w-16 h-16 rounded-full flex items-center justify-center mb-6"
                      style={{ background: 'rgba(28,111,191,0.15)' }}
                    >
                      <Loader2 className="h-8 w-8 text-[#1C6FBF] animate-spin" />
                    </div>
                    <h3 className="text-lg font-bold text-white">Processing Withdrawal</h3>
                    <p className="text-sm text-[#94A3B8] mt-2">Please wait while we process your request...</p>
                  </motion.div>
                )}

                {/* ─── Step: Success ────────────────────────────── */}
                {step === 'success' && (
                  <motion.div
                    key="success"
                    variants={successVariants}
                    initial="hidden"
                    animate="visible"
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
                    <p className="text-2xl font-bold text-[#FFB800] tabular-nums mt-2">{formatCurrency(activeAmount)}</p>
                    <p className="text-sm text-[#94A3B8] mt-1 text-center">
                      via {selectedMethodLabel}
                    </p>

                    {/* ETA */}
                    <div
                      className="mt-5 w-full rounded-xl p-4 flex items-center gap-3"
                      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: 'rgba(28,111,191,0.15)' }}
                      >
                        <AlertTriangle className="h-5 w-5 text-[#FFB800]" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">Estimated Arrival</p>
                        <p className="text-xs text-[#94A3B8]">
                          {paymentMethod === 'upi' ? 'Within 24 hours' : '1-3 business days'}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handleDone}
                      className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98]"
                      style={{ background: '#1C6FBF' }}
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
