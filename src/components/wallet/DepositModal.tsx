'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Wallet, CreditCard, Building2, Smartphone, Loader2, ArrowDownCircle, ArrowUpCircle, QrCode } from 'lucide-react';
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

// ─── Constants ───────────────────────────────────────────────────────────────

const QUICK_AMOUNTS = [100, 500, 1000, 5000, 10000, 25000];

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'bank', label: 'Bank Transfer', icon: Building2 },
  { id: 'card', label: 'Card', icon: CreditCard },
] as const;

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

// ─── DepositModal Component ─────────────────────────────────────────────────

export default function DepositModal() {
  const isDepositModalOpen = useUIStore((s) => s.isDepositModalOpen);
  const closeDepositModal = useUIStore((s) => s.closeDepositModal);
  const addToast = useUIStore((s) => s.addToast);
  const balance = useUserStore((s) => s.balance);
  const deposit = useUserStore((s) => s.deposit);
  const recentTransactions = useUserStore((s) => s.recentTransactions);

  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [isLoading, setIsLoading] = useState(false);

  const activeAmount = selectedAmount ?? (customAmount ? parseFloat(customAmount) : 0);

  // Track previous open state to reset form on open
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (isDepositModalOpen && !prevOpenRef.current) {
      setSelectedAmount(null); // eslint-disable-line react-hooks/set-state-in-effect
      setCustomAmount('');
      setPaymentMethod('upi');
      setIsLoading(false);
    }
    prevOpenRef.current = isDepositModalOpen;
  }, [isDepositModalOpen]);

  // Body scroll lock
  useEffect(() => {
    if (isDepositModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isDepositModalOpen]);

  const handleSubmit = useCallback(async () => {
    if (activeAmount <= 0) return;
    setIsLoading(true);

    // Simulate processing delay
    await new Promise((r) => setTimeout(r, 1000));

    deposit(activeAmount);
    setIsLoading(false);
    closeDepositModal();
    addToast({
      type: 'success',
      title: 'Deposit Successful!',
      message: `${formatCurrency(activeAmount)} has been added to your account`,
    });
  }, [activeAmount, deposit, closeDepositModal, addToast]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeDepositModal();
    },
    [closeDepositModal]
  );

  const handleQuickAmount = useCallback((amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  }, []);

  const handleCustomAmountChange = useCallback((value: string) => {
    const num = parseFloat(value.replace(/[^0-9.]/g, ''));
    setSelectedAmount(null);
    setCustomAmount(value);
  }, []);

  // Last 3 deposit transactions
  const recentDeposits = recentTransactions
    .filter((t: Transaction) => t.type === 'deposit')
    .slice(0, 3);

  return (
    <AnimatePresence>
      {isDepositModalOpen && (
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
            style={{ maxWidth: '28rem', background: '#1E293B' }}
            role="dialog"
            aria-modal="true"
            aria-label="Deposit Funds"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Close button */}
            <div className="flex justify-end px-4 pb-1 flex-shrink-0">
              <button
                onClick={closeDepositModal}
                className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto overscroll-contain px-6 pb-8 pt-2 max-h-[85vh]">
              {/* Title */}
              <h2 className="text-lg font-bold text-white">Deposit Funds</h2>

              {/* Current Balance */}
              <div
                className="mt-3 rounded-xl p-4 flex items-center gap-3"
                style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(28,111,191,0.15)' }}>
                  <Wallet className="h-5 w-5" style={{ color: '#1C6FBF' }} />
                </div>
                <div>
                  <p className="text-xs text-[#94A3B8]">Current Balance</p>
                  <p className="text-xl font-bold text-white tabular-nums">{formatCurrency(balance)}</p>
                </div>
              </div>

              {/* Quick Amount Buttons */}
              <div className="mt-5">
                <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Quick Amount</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_AMOUNTS.map((amount) => (
                    <button
                      key={amount}
                      onClick={() => handleQuickAmount(amount)}
                      className="h-9 px-4 rounded-full text-sm font-semibold transition-all active:scale-[0.96]"
                      style={{
                        background: selectedAmount === amount ? '#1C6FBF' : '#0D1117',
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
                <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Custom Amount</p>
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
                    min={1}
                    className="w-full h-11 pl-8 pr-3 rounded-lg text-sm text-white placeholder-[#64748B] transition-all outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    style={{
                      background: '#0D1117',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="mt-5">
                <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Payment Method</p>
                <div className="flex gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const Icon = method.icon;
                    const isActive = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        className="flex-1 h-12 rounded-xl flex flex-col items-center justify-center gap-1 transition-all active:scale-[0.97]"
                        style={{
                          background: isActive ? 'rgba(28,111,191,0.1)' : '#0D1117',
                          border: isActive ? '1px solid #1C6FBF' : '1px solid rgba(255,255,255,0.1)',
                        }}
                      >
                        <Icon className="h-4 w-4" style={{ color: isActive ? '#1C6FBF' : '#64748B' }} />
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: isActive ? '#FFFFFF' : '#94A3B8' }}
                        >
                          {method.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* UPI QR Code Placeholder */}
              {paymentMethod === 'upi' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-5"
                >
                  <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Scan to Pay</p>
                  <div
                    className="w-full rounded-xl p-5 flex flex-col items-center justify-center gap-3"
                    style={{
                      background: '#0D1117',
                      border: '2px dashed rgba(28,111,191,0.3)',
                    }}
                  >
                    <div
                      className="w-32 h-32 rounded-lg flex flex-col items-center justify-center gap-2"
                      style={{ background: 'rgba(255,255,255,0.03)' }}
                    >
                      <QrCode className="h-14 w-14 text-[#1C6FBF] opacity-60" />
                      <span className="text-[11px] font-medium text-[#64748B]">QR Code</span>
                    </div>
                    <p className="text-[11px] text-[#94A3B8] text-center leading-relaxed">
                      Scan this QR code with any UPI app to pay<br />
                      <span className="text-[#64748B]">Google Pay · PhonePe · Paytm · BHIM</span>
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Deposit Button */}
              <button
                onClick={handleSubmit}
                disabled={activeAmount <= 0 || isLoading}
                className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
                style={{ background: '#16A34A' }}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  `Deposit ${formatCurrency(activeAmount)}`
                )}
              </button>

              {/* Recent Deposits */}
              {recentDeposits.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Recent Deposits</p>
                  <div className="space-y-2">
                    {recentDeposits.map((tx: Transaction) => (
                      <div
                        key={tx.id}
                        className="flex items-center gap-3 p-3 rounded-lg"
                        style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                      >
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: 'rgba(34,197,94,0.1)' }}
                        >
                          <ArrowDownCircle className="h-4 w-4 text-green-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{tx.description}</p>
                          <p className="text-[11px] text-[#64748B]">{formatTimeAgo(tx.timestamp)}</p>
                        </div>
                        <span className="text-sm font-semibold text-green-400 tabular-nums">
                          +{formatCurrency(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Min deposit hint */}
              <p className="text-[10px] text-[#64748B] text-center mt-4">
                Minimum deposit: ₹100. Funds credited instantly.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
