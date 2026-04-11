'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Camera,
  Upload,
  Wallet,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Trash2,
  Smartphone,
  Building2,
  ArrowRightLeft,
  Copy,
  Check,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { Z_INDEX } from '@/lib/constants';
import { createTopUpRequest } from '@/lib/localStorage';

// ─── Animation Variants ──────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const sheetVariants = {
  hidden: { y: '100%' },
  visible: {
    y: 0,
    transition: { type: 'spring' as const, damping: 30, stiffness: 300 },
  },
  exit: {
    y: '100%',
    transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] as const },
  },
};

// ─── Payment Methods ────────────────────────────────────────────────────────

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', icon: Smartphone, color: '#6366F1' },
  { id: 'bank', label: 'Bank Transfer', icon: Building2, color: '#22C55E' },
  { id: 'imps', label: 'IMPS', icon: ArrowRightLeft, color: '#F59E0B' },
] as const;

// ─── Quick Amounts ─────────────────────────────────────────────────────────

const QUICK_AMOUNTS = [100, 500, 1000, 5000, 10000];

// ─── Deterministic QR Pattern (5x5 grid) ─────────────────────────────────
// Fixed pattern so it doesn't change on re-renders (no Math.random)
const QR_PATTERN = [
  1, 1, 1, 0, 1,
  1, 0, 1, 1, 0,
  1, 1, 1, 0, 1,
  0, 1, 0, 1, 1,
  1, 0, 1, 1, 1,
];

// ─── Copy Button Sub-component ────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="flex items-center justify-center w-6 h-6 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
      aria-label="Copy to clipboard"
    >
      {copied ? (
        <Check className="w-3 h-3 text-emerald-400" />
      ) : (
        <Copy className="w-3 h-3 text-[#64748B]" />
      )}
    </button>
  );
}

// ─── Bank Details Row Sub-component ───────────────────────────────────────

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center px-3 py-2 bg-[#0D1117] rounded-lg gap-2">
      <span className="text-[10px] text-[#64748B] flex-shrink-0">{label}</span>
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-xs font-medium text-white truncate">{value}</span>
        <CopyButton text={value} />
      </div>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function TopUpRequestModal() {
  const isOpen = useUIStore((s) => s.isTopUpRequestOpen);
  const close = useUIStore((s) => s.closeTopUpRequest);
  const addToast = useUIStore((s) => s.addToast);

  const userId = useUserStore((s) => s.userId);
  const username = useUserStore((s) => s.username);
  const balance = useUserStore((s) => s.balance);
  const parentId = useUserStore((s) => s.parentId);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [amount, setAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [screenshotName, setScreenshotName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Reset form on close
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setAmount('');
        setSelectedMethod('');
        setScreenshotDataUrl('');
        setScreenshotName('');
        setIsSubmitting(false);
        setIsSubmitted(false);
      }, 250);
    }
  }, [isOpen]);

  // Handle screenshot file selection
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      addToast({ type: 'error', title: 'Invalid File', message: 'Please select an image file' });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      addToast({ type: 'error', title: 'File Too Large', message: 'Please select an image under 5MB' });
      return;
    }

    setScreenshotName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setScreenshotDataUrl(event.target.result as string);
      }
    };
    reader.onerror = () => {
      addToast({ type: 'error', title: 'Read Error', message: 'Failed to read the image file' });
    };
    reader.readAsDataURL(file);

    // Reset input so same file can be selected again
    e.target.value = '';
  }, [addToast]);

  // Handle remove screenshot
  const handleRemoveScreenshot = useCallback(() => {
    setScreenshotDataUrl('');
    setScreenshotName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  // Handle submit
  const handleSubmit = useCallback(async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      addToast({ type: 'error', title: 'Invalid Amount', message: 'Please enter a valid amount' });
      return;
    }
    if (!selectedMethod) {
      addToast({ type: 'error', title: 'Select Method', message: 'Please select a payment method' });
      return;
    }
    if (!screenshotDataUrl) {
      addToast({ type: 'error', title: 'Screenshot Required', message: 'Please upload a payment screenshot' });
      return;
    }
    if (!parentId) {
      addToast({ type: 'error', title: 'No Agent', message: 'You do not have an assigned agent' });
      return;
    }

    setIsSubmitting(true);

    // Simulate network delay
    await new Promise((r) => setTimeout(r, 1000));

    try {
      const methodLabel = PAYMENT_METHODS.find((m) => m.id === selectedMethod)?.label ?? selectedMethod;
      createTopUpRequest({
        playerId: userId,
        playerName: username,
        agentId: parentId,
        amount: numAmount,
        method: methodLabel,
        screenshotDataUrl,
      });

      setIsSubmitted(true);
      addToast({
        type: 'success',
        title: 'Request Submitted',
        message: `₹${numAmount.toLocaleString('en-IN')} top-up request sent to your agent`,
      });
    } catch {
      addToast({ type: 'error', title: 'Error', message: 'Failed to submit request' });
    } finally {
      setIsSubmitting(false);
    }
  }, [amount, selectedMethod, screenshotDataUrl, userId, username, parentId, addToast]);

  // Validation
  const isFormValid = parseFloat(amount) > 0 && selectedMethod && screenshotDataUrl && !!parentId;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0" style={{ zIndex: Z_INDEX.modal }}>
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-black/70"
            onClick={close}
            aria-hidden="true"
          />

          {/* Sheet */}
          <motion.div
            variants={sheetVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-0 left-0 right-0 flex flex-col rounded-t-2xl mx-auto"
            style={{
              maxWidth: '28rem',
              background: '#1E293B',
              border: '1px solid rgba(255,255,255,0.05)',
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Request Top-Up"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-3 flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-white">Request Top-Up</h2>
                <p className="text-xs text-[#64748B] mt-0.5">Send a payment & wait for agent approval</p>
              </div>
              <button
                onClick={close}
                className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto overscroll-contain px-6 pb-8 max-h-[80vh]">
              {!parentId ? (
                /* No Agent State */
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <AlertCircle className="w-12 h-12 text-[#64748B] mb-3" />
                  <p className="text-sm font-semibold text-[#94A3B8]">No Agent Assigned</p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Contact support to get an agent assigned to your account
                  </p>
                </div>
              ) : isSubmitted ? (
                /* Success State */
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center justify-center py-12 text-center"
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">Request Submitted!</h3>
                  <p className="text-sm text-[#94A3B8] mt-2 max-w-[240px]">
                    Your agent will review the payment screenshot and credit your balance
                  </p>
                  <div
                    className="mt-4 rounded-xl px-4 py-3 text-center"
                    style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <p className="text-xs text-[#64748B]">Requested Amount</p>
                    <p className="text-xl font-bold text-[#3B9EFF] tabular-nums mt-1">
                      ₹{parseFloat(amount).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={close}
                    className="mt-6 h-11 px-8 rounded-xl bg-[#1C6FBF] hover:bg-[#1C6FBF]/90 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Done
                  </motion.button>
                </motion.div>
              ) : (
                /* Form State */
                <div className="flex flex-col gap-5">
                  {/* Current Balance */}
                  <div
                    className="rounded-xl p-4"
                    style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet className="h-4 w-4 text-[#94A3B8]" />
                      <span className="text-xs text-[#94A3B8]">Current Balance</span>
                    </div>
                    <p className="text-2xl font-bold text-white tabular-nums">
                      ₹{balance.toLocaleString('en-IN')}
                    </p>
                  </div>

                  {/* Amount Input */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wide">
                      Amount
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B] font-semibold">
                        ₹
                      </span>
                      <input
                        type="number"
                        placeholder="Enter amount"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min={1}
                        className="w-full h-12 bg-[#0F172A] border border-white/10 rounded-xl pl-8 pr-4 text-base text-white placeholder-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50 focus:ring-1 focus:ring-[#1C6FBF]/30 tabular-nums transition-colors"
                      />
                    </div>

                    {/* Quick Amount Buttons */}
                    <div className="grid grid-cols-5 gap-2">
                      {QUICK_AMOUNTS.map((quickAmount) => (
                        <motion.button
                          key={quickAmount}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setAmount(String(quickAmount))}
                          className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            amount === String(quickAmount)
                              ? 'bg-[#1C6FBF] text-white border-[#1C6FBF]'
                              : 'bg-[#0F172A] border border-white/10 text-[#94A3B8] hover:border-white/20'
                          }`}
                        >
                          {quickAmount >= 1000 ? `₹${quickAmount / 1000}K` : `₹${quickAmount}`}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wide">
                      Payment Method
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {PAYMENT_METHODS.map((method) => {
                        const Icon = method.icon;
                        const isActive = selectedMethod === method.id;
                        return (
                          <motion.button
                            key={method.id}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setSelectedMethod(method.id)}
                            className={`flex flex-col items-center gap-1.5 h-auto py-3 rounded-xl transition-all cursor-pointer ${
                              isActive
                                ? 'bg-[#1C6FBF] border-[#1C6FBF]'
                                : 'bg-[#0F172A] border border-white/10 hover:border-white/20'
                            }`}
                          >
                            <Icon
                              className="w-5 h-5"
                              style={{ color: isActive ? '#FFFFFF' : method.color }}
                            />
                            <span
                              className={`text-[10px] font-semibold ${
                                isActive ? 'text-white' : 'text-[#94A3B8]'
                              }`}
                            >
                              {method.label}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* QR Code & Bank Details */}
                  {selectedMethod && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex flex-col gap-3"
                    >
                      <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wide">
                        Payment Details
                      </label>

                      <div className="bg-[#0F172A] rounded-xl border border-white/10 p-4 flex flex-col items-center gap-3">
                        {/* QR Code */}
                        <div className="w-32 h-32 bg-white rounded-xl flex items-center justify-center p-2">
                          <div className="w-full h-full bg-[#0F172A] rounded-lg flex flex-col items-center justify-center gap-1">
                            <div className="grid grid-cols-5 grid-rows-5 gap-[2px] w-20 h-20">
                              {QR_PATTERN.map((filled, i) => (
                                <div
                                  key={i}
                                  className={`rounded-[1px] ${
                                    filled ? 'bg-[#1C6FBF]' : 'bg-white'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[8px] text-[#64748B] mt-1">
                              Scan to pay
                            </span>
                          </div>
                        </div>

                        {/* Bank details based on method */}
                        <div className="w-full flex flex-col gap-1.5">
                          {selectedMethod === 'upi' && (
                            <>
                              <DetailRow label="UPI ID" value="nepxbet@upi" />
                              <DetailRow label="Name" value="NepxBet Payments" />
                            </>
                          )}
                          {selectedMethod === 'bank' && (
                            <>
                              <DetailRow label="Bank" value="Nepal Investment Bank" />
                              <DetailRow label="Account No" value="1234567890123" />
                              <DetailRow label="IFSC" value="NIBL0012345" />
                              <DetailRow label="Name" value="NepxBet Pvt Ltd" />
                            </>
                          )}
                          {selectedMethod === 'imps' && (
                            <>
                              <DetailRow label="IMPS Number" value="9876543210" />
                              <DetailRow label="Name" value="NepxBet Payments" />
                            </>
                          )}
                        </div>

                        <p className="text-[10px] text-[#64748B] text-center">
                          Send the exact amount and upload the payment screenshot below
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Screenshot Upload */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wide">
                      Payment Screenshot
                    </label>

                    {screenshotDataUrl ? (
                      /* Screenshot Preview */
                      <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0F172A]">
                        <img
                          src={screenshotDataUrl}
                          alt="Payment screenshot"
                          className="w-full h-40 object-cover"
                        />
                        <div className="flex items-center justify-between px-3 py-2 bg-[#0D1117]">
                          <div className="flex items-center gap-2 min-w-0">
                            <ImageIcon className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                            <span className="text-xs text-[#94A3B8] truncate">{screenshotName}</span>
                          </div>
                          <button
                            onClick={handleRemoveScreenshot}
                            className="flex items-center justify-center w-7 h-7 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors cursor-pointer flex-shrink-0"
                            aria-label="Remove screenshot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Upload Area */
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        onClick={() => fileInputRef.current?.click()}
                        className="relative flex flex-col items-center justify-center gap-3 h-40 rounded-xl border-2 border-dashed border-white/15 hover:border-white/30 bg-[#0F172A]/50 transition-colors cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-full bg-[#1C6FBF]/10 flex items-center justify-center">
                          <Camera className="w-6 h-6 text-[#1C6FBF]" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium text-[#94A3B8]">
                            Upload Screenshot
                          </p>
                          <p className="text-[10px] text-[#64748B] mt-0.5">
                            Tap to select payment proof image
                          </p>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
                          <Upload className="w-3 h-3" />
                          <span>JPG, PNG up to 5MB</span>
                        </div>
                      </motion.button>
                    )}

                    {/* Hidden file input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                      aria-label="Upload payment screenshot"
                    />
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleSubmit}
                    disabled={!isFormValid || isSubmitting}
                    className={`w-full h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all cursor-pointer ${
                      isFormValid && !isSubmitting
                        ? 'bg-[#1C6FBF] hover:bg-[#1C6FBF]/90 text-white'
                        : 'bg-[#1C6FBF]/30 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        Submit Request
                      </>
                    )}
                  </motion.button>

                  {/* Note */}
                  <p className="text-center text-[10px] text-[#64748B] pb-2">
                    Your agent will review and approve this request. Balance will be credited after verification.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
