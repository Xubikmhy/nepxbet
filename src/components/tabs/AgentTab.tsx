'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Wallet,
  Clock,
  Plus,
  Check,
  X,
  Eye,
  Image as ImageIcon,
  UserPlus,
  AlertTriangle,
  Receipt,
  Shield,
  ArrowRightLeft,
  Gamepad2,
  Loader2,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import FormattedDate from '@/components/ui/FormattedDate';
import { apiFetch } from '@/lib/api';

// ─── Animation Variants ──────────────────────────────────────────────────────

const staggerContainer = {
  animate: { transition: { staggerChildren: 0.06 } },
};

const itemVariant = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
};

// ─── Sub-Tab Types ──────────────────────────────────────────────────────────

type AgentSubTab = 'verification' | 'players' | 'history';

interface SubTabOption {
  id: AgentSubTab;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

// ─── API Types (mirrors backend response shapes) ────────────────────────────

interface ApiTopUpRequest {
  id: string;
  playerId: string;
  agentId: string;
  playerName: string;
  amount: number;
  method: string;
  proofUrl: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  rejectReason?: string | null;
  player?: { id: string; username: string };
}

interface ApiPlayer {
  id: string;
  username: string;
  email: string;
  role: string;
  balance: number;
  agentId: string;
  createdAt: string;
}

interface ApiTransaction {
  id: string;
  userId: string;
  agentId?: string;
  amount: number;
  type: string;
  status: string;
  method?: string;
  description: string;
  proofUrl?: string | null;
  createdAt: string;
}

// ─── Screenshot Modal ────────────────────────────────────────────────────────

function ScreenshotModal({
  dataUrl,
  onClose,
}: {
  dataUrl: string;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative max-w-lg w-full max-h-[80vh] rounded-2xl overflow-hidden border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80 transition-colors cursor-pointer"
          aria-label="Close screenshot"
        >
          <X className="w-4 h-4" />
        </button>
        <img
          src={dataUrl}
          alt="Payment screenshot"
          className="w-full h-full object-contain"
        />
      </motion.div>
    </motion.div>
  );
}

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <div className="bg-[#1E293B] rounded-xl border border-white/5 p-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-white/5" />
        <div className="flex-1">
          <div className="h-4 w-32 bg-white/5 rounded mb-1.5" />
          <div className="h-3 w-24 bg-white/5 rounded" />
        </div>
        <div className="text-right">
          <div className="h-5 w-20 bg-white/5 rounded mb-1" />
          <div className="h-3 w-16 bg-white/5 rounded" />
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function AgentTab() {
  const userId = useUserStore((s) => s.userId);
  const role = useUserStore((s) => s.role);
  const balance = useUserStore((s) => s.balance);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const addToast = useUIStore((s) => s.addToast);

  // Sub-tab state
  const [activeSubTab, setActiveSubTab] = useState<AgentSubTab>('verification');

  // Data state
  const [players, setPlayers] = useState<ApiPlayer[]>([]);
  const [pendingRequests, setPendingRequests] = useState<ApiTopUpRequest[]>([]);
  const [allRequests, setAllRequests] = useState<ApiTopUpRequest[]>([]);
  const [agentTransactions, setAgentTransactions] = useState<ApiTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Local UI state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [topUpTargetId, setTopUpTargetId] = useState<string | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [screenshotModalUrl, setScreenshotModalUrl] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [creatingPlayer, setCreatingPlayer] = useState(false);
  const [resetPwdTargetId, setResetPwdTargetId] = useState<string | null>(null);
  const [resetPwdNewPass, setResetPwdNewPass] = useState('');

  // Create player form
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Memoized date formatters
  const fmtDate = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    [],
  );
  const fmtDateTime = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [],
  );

  // Reload data from API
  const loadData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const [topupRes, playersRes, txRes] = await Promise.all([
        apiFetch<ApiTopUpRequest[]>('/api/topup'),
        apiFetch<ApiPlayer[]>('/api/users/players'),
        apiFetch<{ transactions: ApiTransaction[] }>('/api/transactions'),
      ]);

      if (topupRes.data) {
        const all = topupRes.data;
        setAllRequests(all);
        setPendingRequests(all.filter((r) => r.status === 'PENDING'));
      }
      if (playersRes.data) {
        setPlayers(playersRes.data);
      }
      if (txRes.data) {
        setAgentTransactions(txRes.data.transactions.slice(0, 20));
      }
    } catch {
      addToast({ type: 'error', title: 'Error', message: 'Failed to load data' });
    } finally {
      setIsLoading(false);
    }
  }, [userId, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pendingCount = pendingRequests.length;

  // ── Handlers ──

  const handleApprove = useCallback(
    async (requestId: string) => {
      if (processingId) return;
      setProcessingId(requestId);
      try {
        const res = await apiFetch<{ success: boolean; message: string }>(`/api/topup/${requestId}`, {
          method: 'PATCH',
          body: JSON.stringify({ action: 'approve' }),
        });
        if (res.data && res.data.success) {
          addToast({ type: 'success', title: 'Approved', message: res.data.message });
          loadData();
          // Refresh agent balance
          const meRes = await apiFetch<{ balance: number }>('/api/users/me');
          if (meRes.data) updateBalance(meRes.data.balance);
        } else {
          addToast({ type: 'error', title: 'Error', message: res.error || 'Approval failed' });
        }
      } catch {
        addToast({ type: 'error', title: 'Error', message: 'Approval failed. Please try again.' });
      } finally {
        setProcessingId(null);
      }
    },
    [addToast, loadData, updateBalance, processingId],
  );

  const handleReject = useCallback(
    async (requestId: string) => {
      if (rejectingId) return;
      setRejectingId(requestId);
      try {
        const reason = rejectReasons[requestId] || '';
        const res = await apiFetch<{ success: boolean; message: string }>(`/api/topup/${requestId}`, {
          method: 'PATCH',
          body: JSON.stringify({ action: 'reject', reason }),
        });
        if (res.data && res.data.success) {
          addToast({ type: 'info', title: 'Rejected', message: res.data.message });
          setRejectReasons((prev) => {
            const next = { ...prev };
            delete next[requestId];
            return next;
          });
          loadData();
        } else {
          addToast({ type: 'error', title: 'Error', message: res.error || 'Rejection failed' });
        }
      } catch {
        addToast({ type: 'error', title: 'Error', message: 'Rejection failed. Please try again.' });
      } finally {
        setRejectingId(null);
      }
    },
    [addToast, rejectReasons, loadData, rejectingId],
  );

  const handleTopUp = useCallback(
    async (playerId: string) => {
      const amount = parseFloat(topUpAmount);
      if (isNaN(amount) || amount <= 0) {
        addToast({ type: 'error', title: 'Invalid amount', message: 'Enter a valid amount' });
        return;
      }
      setProcessingId(`quick-${playerId}`);
      try {
        const res = await apiFetch<any>(`/api/users/players/${playerId}/deposit`, {
          method: 'POST',
          body: JSON.stringify({ amount }),
        });
        if (res.data && res.data.success) {
          addToast({ type: 'success', title: 'Top-up successful', message: `₹${amount.toLocaleString('en-IN')} transferred directly to player.` });
          setTopUpTargetId(null);
          setTopUpAmount('');
          loadData();
          // Refresh agent balance
          const meRes = await apiFetch<any>('/api/users/me');
          if (meRes.data) updateBalance(meRes.data.balance);
        } else {
          addToast({ type: 'error', title: 'Top-up failed', message: res.error || 'Could not complete transfer' });
        }
      } catch {
        addToast({ type: 'error', title: 'Top-up failed', message: 'Could not complete transfer' });
      } finally {
        setProcessingId(null);
      }
    },
    [topUpAmount, addToast, loadData],
  );

  const handleResetPassword = useCallback(
    async (playerId: string) => {
      if (resetPwdNewPass.length < 6) {
        addToast({ type: 'error', title: 'Invalid Password', message: 'Password must be at least 6 characters' });
        return;
      }
      setProcessingId(`reset-${playerId}`);
      try {
        const res = await apiFetch<{ success: boolean; message: string }>(`/api/users/players/${playerId}/reset-password`, {
          method: 'PATCH',
          body: JSON.stringify({ newPassword: resetPwdNewPass }),
        });
        if (res.data && res.data.success) {
          addToast({ type: 'success', title: 'Password Reset', message: 'Player password reset successfully' });
          setResetPwdTargetId(null);
          setResetPwdNewPass('');
        } else {
          addToast({ type: 'error', title: 'Reset Failed', message: res.error || 'Could not reset password' });
        }
      } catch {
        addToast({ type: 'error', title: 'Reset Failed', message: 'Could not reset password' });
      } finally {
        setProcessingId(null);
      }
    },
    [resetPwdNewPass, addToast]
  );

  const handleCreatePlayer = useCallback(async () => {
    const errors: Record<string, string> = {};
    if (!newUsername.trim() || newUsername.trim().length < 3) errors.username = 'Username must be at least 3 characters';
    if (!newEmail.trim() || !newEmail.trim().includes('@')) errors.email = 'Valid email is required';
    if (!newPassword || newPassword.length < 3) errors.password = 'Password must be at least 3 characters';

    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setCreatingPlayer(true);
    try {
      const res = await apiFetch<ApiPlayer>('/api/users/players', {
        method: 'POST',
        body: JSON.stringify({
          username: newUsername.trim(),
          email: newEmail.trim(),
          password: newPassword,
        }),
      });
      if (res.data) {
        addToast({ type: 'success', title: 'Player created', message: `${newUsername.trim()} has been added` });
        setNewUsername(''); setNewEmail(''); setNewPassword(''); setFormErrors({});
        setShowCreateForm(false);
        loadData();
      } else {
        addToast({ type: 'error', title: 'Creation failed', message: res.error || 'Could not create player' });
      }
    } catch {
      addToast({ type: 'error', title: 'Creation failed', message: 'Could not create player' });
    } finally {
      setCreatingPlayer(false);
    }
  }, [newUsername, newEmail, newPassword, addToast, loadData]);

  // ── Not an agent guard ──
  if (role !== 'AGENT') {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center px-4">
        <AlertTriangle className="w-12 h-12 text-[#64748B] mb-4" />
        <p className="text-sm font-medium text-[#94A3B8]">Agent access required</p>
        <p className="text-xs text-[#64748B] mt-1">Please log in as an agent to view this dashboard</p>
      </div>
    );
  }

  // ── Sub-tab options ──
  const subTabs: SubTabOption[] = [
    { id: 'verification', label: 'Verification Hub', icon: <Shield className="w-3.5 h-3.5" />, badge: pendingCount },
    { id: 'players', label: 'My Players', icon: <Users className="w-3.5 h-3.5" />, badge: players.length },
    { id: 'history', label: 'Activity', icon: <Receipt className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* ── Stats Overview ───────────────────────────────────────────────── */}
      <motion.div className="grid grid-cols-3 gap-3" variants={staggerContainer} initial="initial" animate="animate">
        <motion.div variants={itemVariant} className="bg-[#1E293B] rounded-xl p-3 flex flex-col items-center gap-1.5 border border-white/5">
          <Wallet className="w-5 h-5 text-[#1C6FBF]" />
          <span className="text-[10px] text-[#94A3B8] font-medium uppercase tracking-wide">Balance</span>
          <span className="text-sm font-bold text-[#3B9EFF] tabular-nums">{formatCurrency(balance)}</span>
        </motion.div>
        <motion.div variants={itemVariant} className="bg-[#1E293B] rounded-xl p-3 flex flex-col items-center gap-1.5 border border-white/5">
          <Users className="w-5 h-5 text-[#1C6FBF]" />
          <span className="text-[10px] text-[#94A3B8] font-medium uppercase tracking-wide">Players</span>
          <span className="text-sm font-bold text-white tabular-nums">{players.length}</span>
        </motion.div>
        <motion.div
          variants={itemVariant}
          className={`bg-[#1E293B] rounded-xl p-3 flex flex-col items-center gap-1.5 border ${pendingCount > 0 ? 'border-red-500/30' : 'border-white/5'}`}
        >
          <Clock className={`w-5 h-5 ${pendingCount > 0 ? 'text-red-400' : 'text-[#1C6FBF]'}`} />
          <span className="text-[10px] text-[#94A3B8] font-medium uppercase tracking-wide">Pending</span>
          <span className={`text-sm font-bold tabular-nums ${pendingCount > 0 ? 'text-red-400' : 'text-white'}`}>{pendingCount}</span>
        </motion.div>
      </motion.div>

      {/* ── Sub-Tab Navigation ──────────────────────────────────────────── */}
      <div className="flex gap-1 bg-[#1E293B] rounded-xl p-1 border border-white/5">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`relative flex-1 flex items-center justify-center gap-1.5 h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeSubTab === tab.id
                ? 'bg-[#1C6FBF] text-white'
                : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.icon}
            <span className="truncate">{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span className={`min-w-[18px] h-[18px] flex items-center justify-center rounded-full text-[10px] font-bold tabular-nums px-1 ${
                activeSubTab === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-red-500/20 text-red-400'
              }`}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab Content ──────────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {/* ═══════ VERIFICATION HUB ═══════ */}
        {activeSubTab === 'verification' && (
          <motion.div
            key="verification"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-3"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#3B9EFF]" />
                <h2 className="text-sm font-bold text-white">Verification Hub</h2>
                <span className="text-[10px] text-[#64748B]">— Back-office deposit management</span>
              </div>
              <button onClick={loadData} disabled={isLoading} className="text-xs text-[#94A3B8] hover:text-white transition-colors cursor-pointer disabled:opacity-50">
                {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Refresh'}
              </button>
            </div>

            {/* Balance Warning */}
            {balance < 500 && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 flex items-center gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-red-400">Low Agent Balance</p>
                  <p className="text-[10px] text-[#94A3B8]">
                    Your balance is {formatCurrency(balance)}. You may not be able to approve top-up requests.
                  </p>
                </div>
              </motion.div>
            )}

            {/* Loading State */}
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </div>
            ) : pendingRequests.length === 0 ? (
              <div className="bg-[#1E293B] rounded-xl border border-white/5 p-8 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-3">
                  <Check className="w-6 h-6 text-emerald-400" />
                </div>
                <p className="text-sm font-medium text-white">All caught up!</p>
                <p className="text-xs text-[#64748B] mt-1">No pending deposit requests to verify</p>
              </div>
            ) : (
              <motion.div className="flex flex-col gap-3" variants={staggerContainer} initial="initial" animate="animate">
                {pendingRequests.map((req) => (
                  <motion.div
                    key={req.id}
                    variants={itemVariant}
                    layout
                    className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden"
                  >
                    {/* Request Header */}
                    <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#1C6FBF]/20 flex items-center justify-center">
                          <Users className="w-4 h-4 text-[#1C6FBF]" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{req.playerName}</p>
                          <p className="text-[10px] text-[#64748B]">
                            <FormattedDate iso={req.createdAt} formatter={fmtDateTime} />
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-[#3B9EFF] tabular-nums">{formatCurrency(req.amount)}</p>
                        <span className="text-[10px] font-medium text-[#94A3B8] bg-white/5 px-2 py-0.5 rounded-full">
                          {req.method}
                        </span>
                      </div>
                    </div>

                    {/* Screenshot - Click to Expand */}
                    {req.proofUrl && (
                      <div className="px-4 pb-3">
                        <button
                          onClick={() => setScreenshotModalUrl(req.proofUrl!)}
                          className="relative w-full h-28 rounded-lg overflow-hidden border border-white/10 bg-[#0F172A] flex items-center justify-center cursor-pointer group"
                        >
                          <img
                            src={req.proofUrl}
                            alt="Payment screenshot"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <Eye className="w-5 h-5 text-white" />
                            <span className="text-xs font-semibold text-white">Click to verify</span>
                          </div>
                          <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/60 backdrop-blur-sm rounded-md px-2 py-1">
                            <ImageIcon className="w-3 h-3 text-white/70" />
                            <span className="text-[10px] text-white/70">Payment Proof</span>
                          </div>
                        </button>
                      </div>
                    )}

                    {/* Balance Check Warning */}
                    {balance < req.amount && (
                      <div className="mx-4 mb-2 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span className="text-[10px] text-red-400 font-medium">
                          Insufficient balance: need {formatCurrency(req.amount)}, have {formatCurrency(balance)}
                        </span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="px-4 pb-4 flex items-center gap-2">
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleApprove(req.id)}
                        disabled={balance < req.amount || processingId !== null}
                        className="flex-1 flex items-center justify-center gap-1.5 h-10 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/30 disabled:text-emerald-400/50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer"
                      >
                        {processingId === req.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </>
                        )}
                      </motion.button>

                      <AnimatePresence>
                        {rejectReasons[req.id] !== undefined ? (
                          <motion.div
                            initial={{ opacity: 0, width: 0 }}
                            animate={{ opacity: 1, width: 'auto' }}
                            exit={{ opacity: 0, width: 0 }}
                            className="flex items-center gap-1.5 overflow-hidden"
                          >
                            <input
                              type="text"
                              placeholder="Reason..."
                              value={rejectReasons[req.id]}
                              onChange={(e) => setRejectReasons((prev) => ({ ...prev, [req.id]: e.target.value }))}
                              className="w-24 h-10 bg-[#0F172A] border border-white/10 rounded-lg px-2 text-xs text-white placeholder-[#64748B] focus:outline-none focus:border-red-500/50"
                              onKeyDown={(e) => { if (e.key === 'Enter') handleReject(req.id); }}
                              autoFocus
                            />
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              onClick={() => handleReject(req.id)}
                              disabled={!!rejectingId}
                              className="h-10 px-3 bg-red-600 hover:bg-red-500 disabled:bg-red-600/30 disabled:text-red-400/50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer flex items-center gap-1"
                            >
                              {rejectingId === req.id ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  Rejecting...
                                </>
                              ) : (
                                <>
                                  <X className="w-3.5 h-3.5" />
                                  Confirm
                                </>
                              )}
                            </motion.button>
                            <button
                              onClick={() => { setRejectReasons((prev) => { const next = { ...prev }; delete next[req.id]; return next; }); }}
                              className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/5 text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                              aria-label="Cancel reject"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        ) : (
                          <motion.button
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setRejectReasons((prev) => ({ ...prev, [req.id]: '' }))}
                            className="flex-1 flex items-center justify-center gap-1.5 h-10 bg-red-600/20 hover:bg-red-600/30 text-red-400 text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer border border-red-500/20"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}

            {/* Recent Approved/Rejected */}
            {!isLoading && allRequests.filter((r) => r.status !== 'PENDING').length > 0 && (
              <div className="flex flex-col gap-2 mt-2">
                <div className="flex items-center gap-2 px-1">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#64748B]" />
                  <h3 className="text-xs font-bold text-[#94A3B8] uppercase tracking-wide">Recent History</h3>
                </div>
                <div className="flex flex-col gap-1.5 max-h-[200px] overflow-y-auto no-scrollbar">
                  {allRequests
                    .filter((r) => r.status !== 'PENDING')
                    .slice(0, 5)
                    .map((req) => (
                      <div key={req.id} className="bg-[#1E293B]/50 rounded-lg px-3 py-2.5 flex items-center gap-3 border border-white/5">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          req.status === 'APPROVED' ? 'bg-emerald-500/10' : 'bg-red-500/10'
                        }`}>
                          {req.status === 'APPROVED' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <X className="w-3.5 h-3.5 text-red-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-white truncate">{req.playerName}</p>
                          <p className="text-[10px] text-[#64748B]">
                            <FormattedDate iso={req.createdAt} formatter={fmtDateTime} />
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold tabular-nums text-white">{formatCurrency(req.amount)}</p>
                          <span className={`text-[9px] font-bold uppercase tracking-wider ${
                            req.status === 'APPROVED' ? 'text-emerald-400' : 'text-red-400'
                          }`}>{req.status}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════ MY PLAYERS ═══════ */}
        {activeSubTab === 'players' && (
          <motion.div
            key="players"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-3"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1C6FBF]" />
                <h2 className="text-sm font-bold text-white">My Players</h2>
                <span className="text-[10px] font-semibold text-[#94A3B8] bg-white/5 px-2 py-0.5 rounded-full tabular-nums">
                  {players.length}
                </span>
              </div>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setShowCreateForm((prev) => !prev)}
                className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1C6FBF] hover:bg-[#165AA7] px-3 py-1.5 rounded-lg btn-press transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Create Player
              </motion.button>
            </div>

            {/* Create Player Form */}
            <AnimatePresence>
              {showCreateForm && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                  <div className="bg-[#1E293B] rounded-xl border border-white/5 p-4 flex flex-col gap-3">
                    <h3 className="text-xs font-bold text-[#94A3B8] uppercase tracking-wide">New Player</h3>
                    <div>
                      <input type="text" placeholder="Username" value={newUsername} onChange={(e) => { setNewUsername(e.target.value); if (formErrors.username) setFormErrors((p) => ({ ...p, username: '' })); }}
                        className={`w-full h-10 bg-[#0F172A] border rounded-lg px-3 text-sm text-white placeholder-[#64748B] focus:outline-none transition-colors ${formErrors.username ? 'border-red-500/50 focus:border-red-500' : 'border-white/10 focus:border-[#1C6FBF]/50'}`} />
                      {formErrors.username && <p className="text-[10px] text-red-400 mt-1">{formErrors.username}</p>}
                    </div>
                    <div>
                      <input type="email" placeholder="Email" value={newEmail} onChange={(e) => { setNewEmail(e.target.value); if (formErrors.email) setFormErrors((p) => ({ ...p, email: '' })); }}
                        className={`w-full h-10 bg-[#0F172A] border rounded-lg px-3 text-sm text-white placeholder-[#64748B] focus:outline-none transition-colors ${formErrors.email ? 'border-red-500/50 focus:border-red-500' : 'border-white/10 focus:border-[#1C6FBF]/50'}`} />
                      {formErrors.email && <p className="text-[10px] text-red-400 mt-1">{formErrors.email}</p>}
                    </div>
                    <div>
                      <input type="password" placeholder="Password" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); if (formErrors.password) setFormErrors((p) => ({ ...p, password: '' })); }}
                        className={`w-full h-10 bg-[#0F172A] border rounded-lg px-3 text-sm text-white placeholder-[#64748B] focus:outline-none transition-colors ${formErrors.password ? 'border-red-500/50 focus:border-red-500' : 'border-white/10 focus:border-[#1C6FBF]/50'}`} />
                      {formErrors.password && <p className="text-[10px] text-red-400 mt-1">{formErrors.password}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <motion.button whileTap={{ scale: 0.96 }} onClick={handleCreatePlayer} disabled={creatingPlayer}
                        className="flex-1 h-10 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold rounded-lg btn-press transition-colors cursor-pointer flex items-center justify-center gap-1.5">
                        {creatingPlayer ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {creatingPlayer ? 'Creating...' : 'Create'}
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.96 }} onClick={() => { setShowCreateForm(false); setFormErrors({}); }}
                        className="h-10 px-4 bg-white/5 hover:bg-white/10 text-[#94A3B8] text-sm font-semibold rounded-lg btn-press transition-colors cursor-pointer">
                        Cancel
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Players Grid */}
            {isLoading ? (
              <div className="flex flex-col gap-3">
                <SkeletonRow />
                <SkeletonRow />
              </div>
            ) : players.length === 0 && !showCreateForm ? (
              <div className="bg-[#1E293B] rounded-xl border border-white/5 p-8 flex flex-col items-center text-center">
                <Users className="w-8 h-8 text-[#64748B] mb-2" />
                <p className="text-xs text-[#64748B]">No players yet</p>
                <p className="text-[10px] text-[#64748B] mt-1">Create your first player to get started</p>
              </div>
            ) : (
              <motion.div className="grid grid-cols-1 sm:grid-cols-2 gap-3" variants={staggerContainer} initial="initial" animate="animate">
                {players.map((player) => (
                  <motion.div key={player.id} variants={itemVariant} layout className="bg-[#1E293B] rounded-xl border border-white/5 p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#1C6FBF]/20 flex items-center justify-center text-sm font-bold text-[#1C6FBF]">
                          {player.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{player.username}</p>
                          <p className="text-[10px] text-[#64748B]">Joined <FormattedDate iso={player.createdAt} formatter={fmtDate} /></p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[#3B9EFF] tabular-nums">{formatCurrency(player.balance)}</span>
                    </div>
                    <AnimatePresence>
                      {topUpTargetId === player.id && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden mb-2">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#64748B]">₹</span>
                              <input type="number" placeholder="0" value={topUpAmount} onChange={(e) => setTopUpAmount(e.target.value)}
                                className="w-full h-9 bg-[#0F172A] border border-white/10 rounded-lg pl-6 pr-3 text-sm text-white placeholder-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50 tabular-nums"
                                autoFocus onKeyDown={(e) => { if (e.key === 'Enter') handleTopUp(player.id); }} />
                            </div>
                            <motion.button whileTap={{ scale: 0.96 }} onClick={() => handleTopUp(player.id)} disabled={processingId !== null}
                              className="h-9 px-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer">
                              {processingId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            </motion.button>
                            <button onClick={() => { setTopUpTargetId(null); setTopUpAmount(''); }} className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 text-[#94A3B8] hover:text-white transition-colors cursor-pointer" aria-label="Cancel top-up">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      )}

                      {resetPwdTargetId === player.id && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden mb-2">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 relative">
                              <input type="password" placeholder="New Password (min 6)" value={resetPwdNewPass} onChange={(e) => setResetPwdNewPass(e.target.value)}
                                className="w-full h-9 bg-[#0F172A] border border-white/10 rounded-lg px-3 text-sm text-white placeholder-[#64748B] focus:outline-none focus:border-red-500/50"
                                autoFocus onKeyDown={(e) => { if (e.key === 'Enter') handleResetPassword(player.id); }} />
                            </div>
                            <motion.button whileTap={{ scale: 0.96 }} onClick={() => handleResetPassword(player.id)} disabled={processingId !== null}
                              className="h-9 px-3 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer">
                              {processingId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            </motion.button>
                            <button onClick={() => { setResetPwdTargetId(null); setResetPwdNewPass(''); }} className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 text-[#94A3B8] hover:text-white transition-colors cursor-pointer" aria-label="Cancel reset">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      )}

                      {!topUpTargetId && !resetPwdTargetId && (
                        <div className="flex gap-2">
                          <motion.button whileTap={{ scale: 0.96 }} onClick={() => setTopUpTargetId(player.id)}
                            className="flex-1 h-8 bg-[#1C6FBF]/10 hover:bg-[#1C6FBF]/20 text-[#1C6FBF] text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer flex items-center justify-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5" /> Top-Up
                          </motion.button>
                          <motion.button whileTap={{ scale: 0.96 }} onClick={() => setResetPwdTargetId(player.id)}
                            className="flex-1 h-8 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer flex items-center justify-center gap-1.5">
                            Reset Pass
                          </motion.button>
                        </div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </motion.div>
        )}

        {/* ═══════ ACTIVITY HISTORY ═══════ */}
        {activeSubTab === 'history' && (
          <motion.div
            key="history"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            {/* Transaction History */}
            <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="flex flex-col gap-3">
              <div className="flex items-center gap-2 px-1">
                <Receipt className="w-4 h-4 text-[#1C6FBF]" />
                <h2 className="text-sm font-bold text-white">Transaction History</h2>
              </div>
              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto no-scrollbar">
                {isLoading ? (
                  <div className="flex flex-col gap-2">
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                  </div>
                ) : agentTransactions.length === 0 ? (
                  <div className="bg-[#1E293B] rounded-xl border border-white/5 p-6 flex flex-col items-center text-center">
                    <Receipt className="w-8 h-8 text-[#64748B] mb-2" />
                    <p className="text-xs text-[#64748B]">No transactions yet</p>
                  </div>
                ) : (
                  agentTransactions.map((tx) => (
                    <div key={tx.id} className="bg-[#1E293B] rounded-xl border border-white/5 px-4 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-white truncate">{tx.description}</p>
                        <p className="text-[10px] text-[#64748B]"><FormattedDate iso={tx.createdAt} formatter={fmtDateTime} /></p>
                      </div>
                      <span className={`text-sm font-bold tabular-nums ${tx.type === 'WITHDRAW' ? 'text-red-400' : 'text-green-400'}`}>
                        {tx.type === 'WITHDRAW' ? '-' : '+'}{formatCurrency(tx.amount)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Screenshot Modal */}
      {screenshotModalUrl && (
        <ScreenshotModal dataUrl={screenshotModalUrl} onClose={() => setScreenshotModalUrl(null)} />
      )}
    </div>
  );
}
