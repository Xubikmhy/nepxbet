'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  Building2,
  Smartphone,
  Loader2,
  QrCode,
  Copy,
  Check,
  ArrowLeft,
  Upload,
  CheckCircle2,
  Image as ImageIcon,
  Zap,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';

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

const stateVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 60 : -60,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { duration: ANIMATION_TIMING.normal / 1000, ease: 'easeOut' as const },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -60 : 60,
    opacity: 0,
    transition: { duration: 0.15, ease: 'easeIn' as const },
  }),
};

const successVariants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { ...SPRING_CONFIGS.bouncy },
  },
};

// ─── Constants ───────────────────────────────────────────────────────────────

type PaymentMethod = 'esewa' | 'khalti' | 'imepay' | 'bank_transfer';
type Step = 1 | 2 | 3;

const QUICK_AMOUNTS = [
  { value: 100, label: '₹100' },
  { value: 500, label: '₹500' },
  { value: 1000, label: '₹1K' },
  { value: 5000, label: '₹5K' },
  { value: 10000, label: '₹10K' },
  { value: 25000, label: '₹25K' },
];

const PAYMENT_METHODS: { id: PaymentMethod; label: string; description: string; icon: typeof Smartphone; color: string }[] = [
  { id: 'esewa', label: 'eSewa', description: 'Instant via eSewa wallet', icon: Smartphone, color: '#60BB46' },
  { id: 'khalti', label: 'Khalti', description: 'Digital wallet payment', icon: Smartphone, color: '#5C2D91' },
  { id: 'imepay', label: 'IME Pay', description: 'Mobile banking & wallet', icon: Smartphone, color: '#00A650' },
  { id: 'bank_transfer', label: 'Bank Transfer', description: 'Nabil, NIC Asia, SBI Nepal', icon: Building2, color: '#1C6FBF' },
];

const PAYMENT_DETAILS: Record<PaymentMethod, { qrLabel: string; fields: { label: string; value: string }[]; info?: string }> = {
  esewa: {
    qrLabel: 'Scan eSewa QR',
    fields: [
      { label: 'eSewa ID', value: '9801234567' },
      { label: 'Name', value: 'Nepxbet Gaming' },
    ],
    info: 'Open eSewa app and scan the QR code above to pay.',
  },
  khalti: {
    qrLabel: 'Scan Khalti QR',
    fields: [
      { label: 'Khalti ID', value: '9801234567' },
      { label: 'Name', value: 'Nepxbet Gaming' },
    ],
    info: 'Open Khalti app and scan the QR code above to pay.',
  },
  imepay: {
    qrLabel: 'Scan IME Pay QR',
    fields: [
      { label: 'IME Pay ID', value: '9801234567' },
      { label: 'Name', value: 'Nepxbet Gaming' },
    ],
    info: 'Open IME Pay app and scan the QR code above to pay.',
  },
  bank_transfer: {
    qrLabel: 'Bank Transfer',
    fields: [
      { label: 'Bank Name', value: 'Nabil Bank' },
      { label: 'Account Name', value: 'Nepxbet Gaming Pvt Ltd' },
      { label: 'Account Number', value: '0123456789012' },
      { label: 'Branch', value: 'Kathmandu, Durbar Marg' },
    ],
    info: 'Transfer the exact amount to the above account using your registered name as payment reference.',
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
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
      style={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.08)' }}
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

// ─── QR Placeholder Sub-component ─────────────────────────────────────────────

function QRPlaceholder({ methodId, label, color }: { methodId: PaymentMethod; label: string; color: string }) {
  return (
    <div
      className="w-full rounded-xl p-6 flex flex-col items-center justify-center gap-4"
      style={{
        background: '#1E293B',
        border: '2px dashed rgba(255,255,255,0.12)',
      }}
    >
      {methodId !== 'bank_transfer' ? (
        <div
          className="w-36 h-36 rounded-xl flex flex-col items-center justify-center gap-2"
          style={{ background: color }}
        >
          <QrCode className="h-16 w-16 text-white/90" />
          <span className="text-xs font-bold text-white tracking-wide">{label}</span>
        </div>
      ) : (
        <div
          className="w-36 h-36 rounded-xl flex flex-col items-center justify-center gap-2"
          style={{ background: color }}
        >
          <Building2 className="h-14 w-14 text-white/90" />
          <span className="text-[10px] font-bold text-white tracking-wide">BANK</span>
        </div>
      )}
      <p className="text-[11px] text-[#94A3B8] text-center leading-relaxed">
        {PAYMENT_DETAILS[methodId].info}
      </p>
    </div>
  );
}

// ─── DepositModal Component ─────────────────────────────────────────────────

export default function DepositModal() {
  const isDepositModalOpen = useUIStore((s) => s.isDepositModalOpen);
  const closeDepositModal = useUIStore((s) => s.closeDepositModal);
  const addToast = useUIStore((s) => s.addToast);
  const balance = useUserStore((s) => s.balance);

  // ─── Step & Form State ───────────────────────────────────────────────────
  const [step, setStep] = useState<Step>(1);
  const [direction, setDirection] = useState(1);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const activeAmount = selectedAmount ?? (customAmount ? parseFloat(customAmount) : 0);
  const canContinueStep1 = activeAmount > 0 && paymentMethod !== null;

  const prevOpenRef = useRef(false);

  // ─── Reset on open ───────────────────────────────────────────────────────
  useEffect(() => {
    if (isDepositModalOpen && !prevOpenRef.current) {
      setStep(1);
      setSelectedAmount(null);
      setCustomAmount('');
      setPaymentMethod(null);
      setReceipt(null);
      setPreview(null);
      setIsSubmitted(false);
      setIsLoading(false);
    }
    prevOpenRef.current = isDepositModalOpen;
  }, [isDepositModalOpen]);

  // ─── Cleanup preview URL on unmount ──────────────────────────────────────
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, []);

  // ─── Body scroll lock ────────────────────────────────────────────────────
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

  // ─── Handlers ────────────────────────────────────────────────────────────
  const goForward = useCallback(() => {
    setDirection(1);
    setStep((s) => Math.min(s + 1, 3) as Step);
  }, []);

  const goBack = useCallback(() => {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 1) as Step);
  }, []);

  const handleQuickAmount = useCallback((amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  }, []);

  const handleCustomAmountChange = useCallback((value: string) => {
    const num = parseFloat(value.replace(/[^0-9.]/g, ''));
    setSelectedAmount(null);
    setCustomAmount(value);
    if (!isNaN(num) && num > 0) {
      setSelectedAmount(num);
    }
  }, []);

  const handleUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReceipt(file);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(file));
    }
  }, [preview]);

  const handleRemoveReceipt = useCallback(() => {
    setReceipt(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  }, [preview]);

  const handleConfirmPayment = useCallback(async () => {
    if (!receipt || !paymentMethod) return;
    setIsLoading(true);
    try {
      // Step 1: Upload screenshot via API
      const formData = new FormData();
      formData.append('file', receipt);
      const uploadRes = await fetch('/api/upload/screenshot', {
        method: 'POST',
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || 'Upload failed');
      }

      // Step 2: Create topup request via API
      const topupRes = await fetch('/api/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: activeAmount,
          method: paymentMethod,
          proofDataUrl: uploadData.url,
        }),
      });
      const topupData = await topupRes.json();
      if (!topupRes.ok) {
        throw new Error(topupData.error || 'Failed to create deposit request');
      }

      setIsSubmitted(true);
      addToast({
        type: 'success',
        title: 'Deposit Submitted!',
        message: `${formatCurrency(activeAmount)} will be credited after verification`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Submission Failed',
        message: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [receipt, paymentMethod, activeAmount, addToast]);

  const handleClose = useCallback(() => {
    closeDepositModal();
    // Give animation time before resetting
    setTimeout(() => {
      if (preview) URL.revokeObjectURL(preview);
    }, 300);
  }, [closeDepositModal, preview]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) handleClose();
    },
    [handleClose]
  );

  // ─── Step Labels for Progress Indicator ──────────────────────────────────
  const stepLabels: Record<Step, string> = {
    1: 'Method',
    2: 'Details',
    3: 'Verify',
  };

  // ─── Render ──────────────────────────────────────────────────────────────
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
            style={{ maxWidth: '28rem', background: '#0F172A' }}
            role="dialog"
            aria-modal="true"
            aria-label="Deposit Funds"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pb-2 flex-shrink-0">
              <div className="flex items-center gap-3">
                {/* Back button (only step 2 & 3) */}
                {step > 1 && !isSubmitted ? (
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
                  {isSubmitted ? 'Deposit Complete' : 'Deposit Funds'}
                </h2>
              </div>
              <button
                onClick={handleClose}
                className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors active:scale-[0.97]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step Indicator */}
            {!isSubmitted && (
              <div className="flex items-center gap-2 px-5 pb-3 flex-shrink-0">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all"
                      style={{
                        background: s <= step ? '#1C6FBF' : '#1E293B',
                        color: s <= step ? '#FFFFFF' : '#64748B',
                        border: s <= step ? '1px solid #1C6FBF' : '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      {s < step ? <Check className="h-3 w-3" /> : s}
                    </div>
                    {s < 3 && (
                      <div
                        className="w-8 h-0.5 rounded-full transition-all"
                        style={{ background: s < step ? '#1C6FBF' : 'rgba(255,255,255,0.1)' }}
                      />
                    )}
                  </div>
                ))}
                {/* Step label */}
                <span className="ml-1 text-[10px] font-medium text-[#1C6FBF]">
                  {stepLabels[step]}
                </span>
              </div>
            )}

            {/* Content */}
            <div className="overflow-y-auto overscroll-contain px-5 pb-8 flex-1">
              <AnimatePresence mode="wait" custom={direction}>
                {/* ─── STATE 1: Selection ────────────────────────────────── */}
                {step === 1 && !isSubmitted && (
                  <motion.div
                    key="step1"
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
                        <Wallet className="h-5 w-5" style={{ color: '#1C6FBF' }} />
                      </div>
                      <div>
                        <p className="text-xs text-[#94A3B8]">Current Balance</p>
                        <p className="text-xl font-bold text-white tabular-nums">{formatCurrency(balance)}</p>
                      </div>
                    </div>

                    {/* Payment Method Selector — Grid of cards with icon, name, description */}
                    <div className="mt-5">
                      <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Payment Method</p>
                      <div className="grid grid-cols-2 gap-2">
                        {PAYMENT_METHODS.map((method) => {
                          const Icon = method.icon;
                          const isActive = paymentMethod === method.id;
                          return (
                            <button
                              key={method.id}
                              onClick={() => setPaymentMethod(method.id)}
                              className="relative flex flex-col items-start gap-1.5 p-3 rounded-xl transition-all active:scale-[0.97] text-left"
                              style={{
                                background: isActive ? 'rgba(28,111,191,0.1)' : '#1E293B',
                                border: isActive ? '1px solid #1C6FBF' : '1px solid rgba(255,255,255,0.05)',
                              }}
                            >
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-6 h-6 rounded flex items-center justify-center"
                                  style={{ background: `${method.color}20` }}
                                >
                                  <Icon
                                    className="h-3.5 w-3.5"
                                    style={{ color: method.color }}
                                  />
                                </div>
                                <span
                                  className="text-sm font-semibold"
                                  style={{ color: isActive ? '#FFFFFF' : '#94A3B8' }}
                                >
                                  {method.label}
                                </span>
                              </div>
                              <span
                                className="text-[10px] leading-tight"
                                style={{ color: isActive ? '#1C6FBF' : '#64748B' }}
                              >
                                {method.description}
                              </span>
                              {/* Active checkmark */}
                              {isActive && (
                                <div
                                  className="absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center"
                                  style={{ background: '#1C6FBF' }}
                                >
                                  <Check className="h-2.5 w-2.5 text-white" />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Amount Buttons */}
                    <div className="mt-5">
                      <p className="text-xs font-medium text-[#94A3B8] mb-2.5">Quick Amount</p>
                      <div className="flex flex-wrap gap-2">
                        {QUICK_AMOUNTS.map(({ value, label }) => (
                          <button
                            key={value}
                            onClick={() => handleQuickAmount(value)}
                            className="h-9 px-4 rounded-full text-sm font-semibold transition-all active:scale-[0.97]"
                            style={{
                              background: selectedAmount === value ? '#1C6FBF' : '#1E293B',
                              color: selectedAmount === value ? '#FFFFFF' : '#94A3B8',
                              border:
                                selectedAmount === value
                                  ? '1px solid #1C6FBF'
                                  : '1px solid rgba(255,255,255,0.1)',
                            }}
                          >
                            {label}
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
                          value={customAmount}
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
                            background: '#1E293B',
                            border: '1px solid rgba(255,255,255,0.1)',
                          }}
                        />
                      </div>
                    </div>

                    {/* Continue Button */}
                    <button
                      onClick={goForward}
                      disabled={!canContinueStep1}
                      className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
                      style={{ background: '#1C6FBF' }}
                    >
                      <Zap className="h-4 w-4 text-[#3B9EFF]" />
                      Continue to Payment
                    </button>

                    {/* Min deposit hint */}
                    <p className="text-[10px] text-[#64748B] text-center mt-4">
                      Minimum deposit: ₹100. Funds credited after verification.
                    </p>
                  </motion.div>
                )}

                {/* ─── STATE 2: Payment ──────────────────────────────────── */}
                {step === 2 && !isSubmitted && paymentMethod && (
                  <motion.div
                    key="step2"
                    custom={direction}
                    variants={stateVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {/* Selected method & amount summary */}
                    <div
                      className="rounded-xl p-4 flex items-center justify-between"
                      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div>
                        <p className="text-[11px] text-[#64748B]">Amount</p>
                        <p className="text-lg font-bold text-white tabular-nums">{formatCurrency(activeAmount)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-[#64748B]">Method</p>
                        <p className="text-sm font-medium text-[#3B9EFF]">
                          {PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label}
                        </p>
                      </div>
                    </div>

                    {/* ─── Payment Details (per method) ──────────────────── */}
                    <div className="mt-5">
                      {/* QR Code / Bank placeholder */}
                      <QRPlaceholder
                        methodId={paymentMethod}
                        label={PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label || ''}
                        color={PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.color || '#1C6FBF'}
                      />

                      {/* Copy Fields */}
                      <div className="mt-4 space-y-2">
                        {PAYMENT_DETAILS[paymentMethod].fields.map((field) => (
                          <CopyField key={field.label} label={field.label} value={field.value} />
                        ))}
                      </div>

                      {/* Info box */}
                      {PAYMENT_DETAILS[paymentMethod].info && (
                        <div
                          className="mt-3 p-3 rounded-lg"
                          style={{ background: 'rgba(59,158,255,0.08)', border: '1px solid rgba(59,158,255,0.15)' }}
                        >
                          <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                            <span className="font-semibold text-[#3B9EFF]">Important:</span> Send{' '}
                            <span className="font-semibold text-white">{formatCurrency(activeAmount)}</span> via{' '}
                            <span className="font-semibold text-white">{PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label}</span>.
                            {' '}{PAYMENT_DETAILS[paymentMethod].info}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={goBack}
                        className="flex-1 h-12 rounded-xl text-sm font-semibold text-[#94A3B8] transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.1)' }}
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </button>
                      <button
                        onClick={goForward}
                        className="flex-1 h-12 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        style={{ background: '#16A34A' }}
                      >
                        <Check className="h-4 w-4" />
                        I&apos;ve Sent the Payment
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ─── STATE 3: Verification ─────────────────────────────── */}
                {step === 3 && !isSubmitted && (
                  <motion.div
                    key="step3"
                    custom={direction}
                    variants={stateVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {/* Amount summary */}
                    <div
                      className="rounded-xl p-4 text-center"
                      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <p className="text-[11px] text-[#64748B]">Deposit Amount</p>
                      <p className="text-2xl font-bold text-[#3B9EFF] tabular-nums mt-0.5">
                        {formatCurrency(activeAmount)}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-1">
                        via {PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label}
                      </p>
                    </div>

                    {/* Upload Zone */}
                    <div className="mt-5">
                      <p className="text-xs font-medium text-[#94A3B8] mb-2.5">
                        Upload Payment Screenshot / Receipt
                      </p>

                      {!preview ? (
                        <label
                          className="flex flex-col items-center justify-center gap-3 w-full h-44 rounded-xl cursor-pointer transition-all hover:border-[#1C6FBF]/50"
                          style={{
                            background: '#1E293B',
                            border: '2px dashed rgba(255,255,255,0.15)',
                          }}
                        >
                          <div
                            className="w-12 h-12 rounded-full flex items-center justify-center"
                            style={{ background: 'rgba(28,111,191,0.15)' }}
                          >
                            <Upload className="h-5 w-5" style={{ color: '#1C6FBF' }} />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-medium text-[#94A3B8]">
                              Tap to upload screenshot
                            </p>
                            <p className="text-[11px] text-[#64748B] mt-1">
                              JPG, PNG or PDF &middot; Max 5MB
                            </p>
                          </div>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={handleUpload}
                            className="hidden"
                          />
                        </label>
                      ) : (
                        <div className="relative">
                          <div
                            className="w-full h-44 rounded-xl overflow-hidden flex items-center justify-center"
                            style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                          >
                            {receipt?.type.startsWith('image/') ? (
                              <img
                                src={preview}
                                alt="Payment receipt preview"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-2">
                                <ImageIcon className="h-8 w-8 text-[#64748B]" />
                                <span className="text-sm text-[#94A3B8]">{receipt?.name}</span>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={handleRemoveReceipt}
                            className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center bg-black/60 text-white/70 hover:text-white transition-colors active:scale-[0.97]"
                            aria-label="Remove receipt"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Confirm Button */}
                    <button
                      onClick={handleConfirmPayment}
                      disabled={receipt === null || isLoading}
                      className="w-full h-12 mt-6 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
                      style={{ background: '#16A34A' }}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Confirm Payment
                        </>
                      )}
                    </button>
                  </motion.div>
                )}

                {/* ─── SUCCESS STATE ──────────────────────────────────────── */}
                {isSubmitted && (
                  <motion.div
                    key="success"
                    variants={successVariants}
                    initial="hidden"
                    animate="visible"
                    className="flex flex-col items-center justify-center py-8 px-4"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ ...SPRING_CONFIGS.bouncy, delay: 0.1 }}
                    >
                      <div
                        className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
                        style={{ background: 'rgba(22,163,74,0.15)' }}
                      >
                        <CheckCircle2 className="h-10 w-10 text-[#16A34A]" />
                      </div>
                    </motion.div>

                    <h3 className="text-xl font-bold text-white mb-2">Transfer Pending</h3>
                    <p className="text-sm text-[#94A3B8] text-center leading-relaxed mb-1">
                      Your deposit of{' '}
                      <span className="font-semibold text-[#3B9EFF]">{formatCurrency(activeAmount)}</span> is being
                      verified.
                    </p>
                    <p className="text-sm text-[#94A3B8] text-center leading-relaxed mb-8">
                      This usually takes <span className="font-semibold text-[#16A34A]">5-10 minutes</span>.
                    </p>

                    <button
                      onClick={handleClose}
                      className="w-full h-12 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98]"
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
