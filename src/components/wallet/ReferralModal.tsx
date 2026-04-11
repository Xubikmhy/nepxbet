'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Gift,
  Copy,
  Check,
  Users,
  Trophy,
  Share2,
  Link2,
  UserPlus,
  TrendingUp,
  Clock,
  IndianRupee,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { useUserStore } from '@/store/useUserStore';
import { SPRING_CONFIGS, ANIMATION_TIMING, Z_INDEX } from '@/lib/constants';

// ─── Inline types & helpers (replaces @/lib/localStorage import) ─────────────

interface ReferralStats {
  code: string;
  totalReferrals: number;
  totalEarned: number;
  activeReferrals: number;
}

interface ReferralRecord {
  id: string;
  referrerId: string;
  referredUserId: string;
  referredUsername: string;
  referralCode: string;
  bonusAmount: number;
  earnedAt: string;
}

interface StoredUserMinimal {
  id: string;
  referralCode: string;
  balance: number;
}

function lsGetItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getReferralStats(userId: string): ReferralStats {
  const users = lsGetItem<StoredUserMinimal[]>('nepxbet_users', []);
  const user = users.find((u) => u.id === userId);
  const referrals = lsGetItem<ReferralRecord[]>('nepxbet_referrals', []).filter((r) => r.referrerId === userId);
  const activeReferrals = referrals.filter((r) => {
    const referredUser = users.find((u) => u.id === r.referredUserId);
    return referredUser && referredUser.balance > 0;
  });
  return {
    code: user?.referralCode || '',
    totalReferrals: referrals.length,
    totalEarned: referrals.reduce((sum, r) => sum + r.bonusAmount, 0),
    activeReferrals: activeReferrals.length,
  };
}

function getRecentReferrals(userId: string, limit = 10): ReferralRecord[] {
  return lsGetItem<ReferralRecord[]>('nepxbet_referrals', [])
    .filter((r) => r.referrerId === userId)
    .sort((a, b) => new Date(b.earnedAt).getTime() - new Date(a.earnedAt).getTime())
    .slice(0, limit);
}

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

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.15,
    },
  },
};

const staggerItem = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatRelativeDate(iso: string): string {
  try {
    const now = Date.now();
    const then = new Date(iso).getTime();
    const diffMs = now - then;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHrs / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

// ─── Copy Button Sub-component ───────────────────────────────────────────────

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const addToast = useUIStore((s) => s.addToast);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      addToast({ type: 'success', title: 'Copied!', message: `${label} copied to clipboard` });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast({ type: 'error', title: 'Failed to copy' });
    }
  }, [value, label, addToast]);

  return (
    <button
      onClick={handleCopy}
      className="flex items-center justify-center w-9 h-9 rounded-lg transition-all active:scale-[0.97] flex-shrink-0"
      style={{
        background: copied ? 'rgba(22,163,74,0.15)' : 'rgba(59,158,255,0.15)',
      }}
      aria-label={`Copy ${label}`}
    >
      {copied ? (
        <Check className="h-4 w-4 text-[#16A34A]" />
      ) : (
        <Copy className="h-4 w-4" style={{ color: '#3B9EFF' }} />
      )}
    </button>
  );
}

// ─── Stat Card Sub-component ─────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  iconColor,
  iconBg,
  label,
  value,
}: {
  icon: typeof Users;
  iconColor: string;
  iconBg: string;
  label: string;
  value: string | number;
}) {
  return (
    <div
      className="flex-1 rounded-xl p-3 flex flex-col items-center gap-2 text-center"
      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
    >
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center"
        style={{ background: iconBg }}
      >
        <Icon className="h-4 w-4" style={{ color: iconColor }} />
      </div>
      <div>
        <p className="text-[10px] text-[#94A3B8]">{label}</p>
        <p className="text-sm font-bold text-white tabular-nums">{value}</p>
      </div>
    </div>
  );
}

// ─── ReferralModal Component ─────────────────────────────────────────────────

export default function ReferralModal() {
  const isReferralModalOpen = useUIStore((s) => s.isReferralModalOpen);
  const closeReferralModal = useUIStore((s) => s.closeReferralModal);
  const addToast = useUIStore((s) => s.addToast);
  const userId = useUserStore((s) => s.userId);
  const username = useUserStore((s) => s.username);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  // Referral data (sync from localStorage, recompute when modal opens)
  const stats = useMemo<ReferralStats>(() => {
    if (!isReferralModalOpen || !userId) {
      return { code: '', totalReferrals: 0, totalEarned: 0, activeReferrals: 0 };
    }
    return getReferralStats(userId);
  }, [isReferralModalOpen, userId]);

  const recentReferrals = useMemo<ReferralRecord[]>(() => {
    if (!isReferralModalOpen || !userId) return [];
    return getRecentReferrals(userId, 10);
  }, [isReferralModalOpen, userId]);

  // Generate referral link
  const referralLink = useMemo(() => {
    if (!stats.code) return '';
    return `https://nepxbet.com/ref/${stats.code}`;
  }, [stats.code]);

  // Body scroll lock
  useEffect(() => {
    if (isReferralModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isReferralModalOpen]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeReferralModal();
    },
    [closeReferralModal]
  );

  const handleShare = useCallback(async () => {
    if (!referralLink) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join Nepxbet!',
          text: `Join me on Nepxbet and get started! Use my referral code: ${stats.code}`,
          url: referralLink,
        });
      } else {
        await navigator.clipboard.writeText(referralLink);
        addToast({ type: 'success', title: 'Link Copied!', message: 'Share it with your friends' });
      }
    } catch {
      addToast({ type: 'error', title: 'Failed to share' });
    }
  }, [referralLink, stats.code, addToast]);

  if (!isAuthenticated) return null;

  return (
    <AnimatePresence>
      {isReferralModalOpen && (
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
            aria-label="Referral Program"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pb-2 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(59,158,255,0.15)' }}
                >
                  <Gift className="h-5 w-5" style={{ color: '#3B9EFF' }} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Referral Program</h2>
                  <p className="text-[11px] text-[#94A3B8]">Earn ₹50 for every friend you invite</p>
                </div>
              </div>
              <button
                onClick={closeReferralModal}
                className="flex items-center justify-center w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors active:scale-[0.97]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="overflow-y-auto overscroll-contain px-5 pb-8 flex-1"
            >
              {/* ─── Invite Friends Banner ──────────────────────────────── */}
              <motion.div
                variants={staggerItem}
                className="rounded-xl p-4 mt-2 relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, rgba(59,158,255,0.12) 0%, rgba(59,158,255,0.03) 100%)',
                  border: '1px solid rgba(59,158,255,0.2)',
                }}
              >
                {/* Decorative glow */}
                <div
                  className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-[0.06] pointer-events-none"
                  style={{ background: '#3B9EFF', transform: 'translate(30%, -30%)' }}
                />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Trophy className="h-4 w-4" style={{ color: '#3B9EFF' }} />
                    <span className="text-sm font-bold" style={{ color: '#3B9EFF' }}>
                      Invite Friends, Earn Rewards
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    Share your unique referral code with friends. When they join Nepxbet, you earn{' '}
                    <span className="font-semibold text-white">₹50 instantly</span> in your wallet.
                    There&apos;s no limit to how many friends you can refer!
                  </p>
                </div>
              </motion.div>

              {/* ─── Your Referral Code ────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-4">
                <p className="text-xs font-medium text-[#94A3B8] mb-2">Your Referral Code</p>
                <div
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{
                    background: 'linear-gradient(135deg, #1E293B 0%, #1E293B 100%)',
                    border: '1px solid rgba(59,158,255,0.2)',
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(59,158,255,0.12)' }}
                  >
                    <span className="text-lg font-bold" style={{ color: '#3B9EFF' }}>
                      #
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-[#64748B]">Code</p>
                    <p
                      className="text-base font-bold tracking-wider uppercase"
                      style={{ color: '#3B9EFF' }}
                    >
                      {stats.code || '---'}
                    </p>
                  </div>
                  <CopyButton value={stats.code} label="Referral code" />
                </div>
              </motion.div>

              {/* ─── Referral Link ─────────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-3">
                <p className="text-xs font-medium text-[#94A3B8] mb-2">Referral Link</p>
                <div
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(28,111,191,0.1)' }}
                  >
                    <Link2 className="h-5 w-5" style={{ color: '#1C6FBF' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-[#64748B]">Link</p>
                    <p className="text-xs font-medium text-white truncate">{referralLink || '---'}</p>
                  </div>
                  <CopyButton value={referralLink} label="Referral link" />
                </div>
              </motion.div>

              {/* ─── Share Button ──────────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-3">
                <button
                  onClick={handleShare}
                  className="w-full h-11 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold text-white transition-all active:scale-[0.98]"
                  style={{ background: 'linear-gradient(135deg, #3B9EFF 0%, #2563EB 100%)', color: '#FFFFFF' }}
                >
                  <Share2 className="h-4 w-4" />
                  Share with Friends
                </button>
              </motion.div>

              {/* ─── Stats Grid ────────────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-5">
                <div className="flex items-center gap-2 mb-2.5">
                  <TrendingUp className="h-4 w-4 text-[#94A3B8]" />
                  <p className="text-sm font-semibold text-white">Your Stats</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <StatCard
                    icon={Users}
                    iconColor="#1C6FBF"
                    iconBg="rgba(28,111,191,0.1)"
                    label="Total Referrals"
                    value={stats.totalReferrals}
                  />
                  <StatCard
                    icon={UserPlus}
                    iconColor="#16A34A"
                    iconBg="rgba(22,163,74,0.1)"
                    label="Active"
                    value={stats.activeReferrals}
                  />
                  <StatCard
                    icon={IndianRupee}
                    iconColor="#3B9EFF"
                    iconBg="rgba(59,158,255,0.1)"
                    label="Total Earned"
                    value={formatCurrency(stats.totalEarned)}
                  />
                </div>
              </motion.div>

              {/* ─── How It Works ──────────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-5">
                <p className="text-sm font-semibold text-white mb-3">How It Works</p>
                <div className="space-y-2">
                  {[
                    { step: '1', text: 'Share your referral code with friends' },
                    { step: '2', text: 'Friend signs up on Nepxbet using your code' },
                    { step: '3', text: '₹50 bonus is instantly credited to your wallet' },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="flex items-center gap-3 p-3 rounded-lg"
                      style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
                        style={{
                          background: 'rgba(59,158,255,0.15)',
                          color: '#3B9EFF',
                        }}
                      >
                        {item.step}
                      </div>
                      <p className="text-xs text-[#94A3B8]">{item.text}</p>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* ─── Recent Referrals ─────────────────────────────────── */}
              <motion.div variants={staggerItem} className="mt-5">
                <div className="flex items-center gap-2 mb-2.5">
                  <Clock className="h-4 w-4 text-[#94A3B8]" />
                  <p className="text-sm font-semibold text-white">Recent Referrals</p>
                </div>
                {recentReferrals.length > 0 ? (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto no-scrollbar">
                    {recentReferrals.map((ref) => (
                      <div
                        key={ref.id}
                        className="flex items-center gap-3 p-3 rounded-lg"
                        style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                      >
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: 'rgba(59,158,255,0.1)' }}
                        >
                          <UserPlus className="h-4 w-4" style={{ color: '#3B9EFF' }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {ref.referredUsername}
                          </p>
                          <p className="text-[10px] text-[#64748B]">
                            {formatRelativeDate(ref.earnedAt)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end flex-shrink-0">
                          <span className="text-xs font-bold text-green-400">
                            +{formatCurrency(ref.bonusAmount)}
                          </span>
                          <span className="text-[9px] text-[#64748B]">Bonus</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="rounded-xl p-6 flex flex-col items-center justify-center gap-2"
                    style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <Gift className="h-8 w-8 text-[#64748B]" />
                    <p className="text-xs text-[#64748B]">No referrals yet</p>
                    <p className="text-[10px] text-[#475569]">Share your code to start earning!</p>
                  </div>
                )}
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
