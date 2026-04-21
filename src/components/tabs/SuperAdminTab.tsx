'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Wallet,
  TrendingUp,
  Plus,
  ChevronRight,
  Shield,
  ArrowUpCircle,
  RefreshCw,
  Loader2,
  X,
  Calendar,
  Activity,
  Zap,
  Radio,
  Server,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import FormattedDate from '@/components/ui/FormattedDate';
import { apiFetch } from '@/lib/api';

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatINR(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}

// ─── Animation Variants ────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

// ─── API Types ──────────────────────────────────────────────────────────────

interface ApiAgent {
  id: string;
  username: string;
  email: string;
  role: string;
  balance: number;
  createdAt: string;
  _count: { players: number };
}

// ─── Stats Card ─────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent: string;
  index: number;
}

function StatCard({ label, value, icon, accent }: StatCardProps) {
  return (
    <motion.div
      variants={itemVariants}
      className="bg-[#1E293B] rounded-xl border border-white/5 p-4 flex items-center gap-3"
    >
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${accent}15` }}
      >
        <div style={{ color: accent }}>{icon}</div>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-[#64748B] font-medium uppercase tracking-wide truncate">
          {label}
        </p>
        <p className="text-base font-bold text-white tabular-nums truncate">{value}</p>
      </div>
    </motion.div>
  );
}

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function AgentSkeleton() {
  return (
    <div className="bg-[#1E293B] rounded-xl border border-white/5 p-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-white/5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="h-4 w-28 bg-white/5 rounded mb-1.5" />
          <div className="h-3 w-40 bg-white/5 rounded" />
        </div>
        <div className="text-right shrink-0">
          <div className="h-4 w-20 bg-white/5 rounded mb-1" />
          <div className="h-3 w-16 bg-white/5 rounded" />
        </div>
        <div className="w-20 h-8 rounded-lg bg-white/5 shrink-0" />
      </div>
    </div>
  );
}

// ─── Create Agent Form ──────────────────────────────────────────────────────

interface CreateAgentFormProps {
  onSubmit: (data: {
    username: string;
    email: string;
    password: string;
  }) => void;
  isLoading: boolean;
}

function CreateAgentForm({ onSubmit, isLoading }: CreateAgentFormProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password.trim()) return;
    onSubmit({ username: username.trim(), email: email.trim(), password: password.trim() });
    setUsername('');
    setEmail('');
    setPassword('');
  };

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
      onSubmit={handleSubmit}
      className="overflow-hidden"
    >
      <div className="bg-[#1E293B] rounded-xl border border-white/5 p-4 flex flex-col gap-3">
        <h4 className="text-sm font-semibold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#1C6FBF]" />
          New Agent
        </h4>
        <div className="flex flex-col gap-2">
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full bg-[#0F172A] border border-white/5 rounded-lg px-3 py-2 text-sm text-white
                       placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50 focus:ring-1
                       focus:ring-[#1C6FBF]/30 transition-colors"
            required
          />
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-[#0F172A] border border-white/5 rounded-lg px-3 py-2 text-sm text-white
                       placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50 focus:ring-1
                       focus:ring-[#1C6FBF]/30 transition-colors"
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-[#0F172A] border border-white/5 rounded-lg px-3 py-2 text-sm text-white
                       placeholder:text-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50 focus:ring-1
                       focus:ring-[#1C6FBF]/30 transition-colors"
            required
            minLength={6}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-[#1C6FBF] hover:bg-[#1C6FBF]/90 disabled:opacity-50 text-white text-sm font-semibold
                       py-2 rounded-lg transition-colors btn-press cursor-pointer flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Create Agent'
            )}
          </button>
        </div>
      </div>
    </motion.form>
  );
}

// ─── Top Up Inline Form ────────────────────────────────────────────────────

interface TopUpInlineProps {
  agent: ApiAgent;
  onConfirm: (agentId: string, amount: number) => void;
  onCancel: () => void;
  isLoading: boolean;
}

function TopUpInline({ agent, onConfirm, onCancel, isLoading }: TopUpInlineProps) {
  const [amount, setAmount] = useState('');

  const handleConfirm = () => {
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    onConfirm(agent.id, num);
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden"
    >
      <div className="flex items-center gap-2 px-3 py-2 bg-[#0F172A]/50 rounded-lg">
        <span className="text-[#3B9EFF] text-sm font-semibold">₹</span>
        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min={1}
          className="flex-1 bg-transparent text-sm text-white placeholder:text-[#64748B] focus:outline-none tabular-nums"
          autoFocus
        />
        <button
          onClick={handleConfirm}
          disabled={isLoading || !amount || parseFloat(amount) <= 0}
          className="bg-[#3B9EFF] hover:bg-[#3B9EFF]/90 disabled:opacity-50 text-white text-xs font-bold
                     px-3 py-1.5 rounded-lg transition-colors btn-press cursor-pointer flex items-center gap-1"
        >
          {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <ArrowUpCircle className="w-3 h-3" />}
          Confirm
        </button>
        <button
          onClick={onCancel}
          className="text-[#64748B] hover:text-white transition-colors p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Agent Row ──────────────────────────────────────────────────────────────

interface AgentRowProps {
  agent: ApiAgent;
  index: number;
  isTopUpOpen: boolean;
  onToggleTopUp: (agentId: string) => void;
  onTopUp: (agentId: string, amount: number) => void;
  onCancelTopUp: () => void;
  isTopUpLoading: boolean;
  isResettingPass: boolean;
  onResetPass: (agentId: string, newPass: string) => void;
  fmtDate: (iso: string) => string;
}

function AgentRow({
  agent,
  isTopUpOpen,
  onToggleTopUp,
  onTopUp,
  onCancelTopUp,
  isTopUpLoading,
  isResettingPass,
  onResetPass,
  fmtDate,
}: AgentRowProps) {
  const [resetPwdNewPass, setResetPwdNewPass] = useState('');
  const [isResetPassOpen, setIsResetPassOpen] = useState(false);

  const toggleResetPass = () => {
    setIsResetPassOpen(!isResetPassOpen);
    if (!isResetPassOpen) onCancelTopUp(); // close topup if opening reset pass
  };

  const handleReset = () => {
    onResetPass(agent.id, resetPwdNewPass);
    setIsResetPassOpen(false);
    setResetPwdNewPass('');
  }
  return (
    <motion.div
      variants={itemVariants}
      className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Agent avatar */}
        <div className="w-9 h-9 rounded-full bg-[#1C6FBF]/20 flex items-center justify-center shrink-0">
          <Shield className="w-4 h-4 text-[#1C6FBF]" />
        </div>

        {/* Agent info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-white truncate">{agent.username}</p>
            <span className="shrink-0 text-[10px] font-bold text-[#1C6FBF] bg-[#1C6FBF]/10 px-1.5 py-0.5 rounded-full tabular-nums">
              {agent._count.players} player{agent._count.players !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="text-xs text-[#64748B] truncate">{agent.email}</span>
          </div>
        </div>

        {/* Balance */}
        <div className="text-right shrink-0">
          <p className="text-sm font-bold text-[#3B9EFF] tabular-nums">
            {formatINR(agent.balance)}
          </p>
          <div className="flex items-center gap-2 justify-end mt-0.5">
            <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
              <Calendar className="w-2.5 h-2.5" />
              <FormattedDate iso={agent.createdAt} formatter={fmtDate} />
            </div>
          </div>
        </div>

        {/* Actions button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => { onToggleTopUp(agent.id); setIsResetPassOpen(false); }}
            className={`bg-[#3B9EFF]/10 hover:bg-[#3B9EFF]/20 text-[#3B9EFF] text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors btn-press cursor-pointer flex items-center gap-1 ${isTopUpOpen ? 'bg-[#3B9EFF]/20' : ''}`}
          >
            <ArrowUpCircle className="w-3.5 h-3.5" />
            Top Up
          </button>
          <button
            onClick={toggleResetPass}
            className={`bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors btn-press cursor-pointer flex items-center gap-1 ${isResetPassOpen ? 'bg-red-500/20' : ''}`}
          >
            <Lock className="w-3.5 h-3.5" />
            Reset Pass
          </button>
        </div>
      </div>

      {/* Inline top-up form */}
      <AnimatePresence>
        {isTopUpOpen && (
          <div className="px-4 pb-3">
            <TopUpInline
              agent={agent}
              onConfirm={onTopUp}
              onCancel={onCancelTopUp}
              isLoading={isTopUpLoading}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Inline reset pass form */}
      <AnimatePresence>
        {isResetPassOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden mb-2 px-4 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <input type="password" placeholder="New Password (min 6)" value={resetPwdNewPass} onChange={(e) => setResetPwdNewPass(e.target.value)}
                  className="w-full h-9 bg-[#0F172A] border border-white/10 rounded-lg px-3 text-sm text-white placeholder-[#64748B] focus:outline-none focus:border-red-500/50"
                  autoFocus onKeyDown={(e) => { if (e.key === 'Enter') handleReset(); }} />
              </div>
              <motion.button whileTap={{ scale: 0.96 }} onClick={handleReset} disabled={isResettingPass}
                className="h-9 px-3 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg btn-press transition-colors cursor-pointer">
                {isResettingPass ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                Confirm
              </motion.button>
              <button onClick={() => { setIsResetPassOpen(false); setResetPwdNewPass(''); }} className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 text-[#94A3B8] hover:text-white transition-colors cursor-pointer" aria-label="Cancel reset">
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── SuperAdmin Tab ─────────────────────────────────────────────────────────

export default function SuperAdminTab() {
  const addToast = useUIStore((s) => s.addToast);

  // Data state
  const [agents, setAgents] = useState<ApiAgent[]>([]);
  const [allPlayers, setAllPlayers] = useState<{ id: string; balance: number }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Command Center state
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [settleResult, setSettleResult] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<{
    totalUsers: number;
    totalMatches: number;
    liveMatches: number;
    totalBets: number;
    openBets: number;
    platformBalance: number;
  } | null>(null);

  // UI state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [topUpAgentId, setTopUpAgentId] = useState<string | null>(null);
  const [isToppingUp, setIsToppingUp] = useState(false);
  const [resettingAgentId, setResettingAgentId] = useState<string | null>(null);

  // Memoized date formatter (client-only to avoid hydration mismatch)
  const fmtDate = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    [],
  );

  // Refresh data from API
  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [agentsRes, playersRes, dashRes] = await Promise.all([
        apiFetch<ApiAgent[]>('/api/users/agents'),
        apiFetch<{ id: string; balance: number }[]>('/api/users/players'),
        apiFetch<{ dashboard: typeof dashboardData }>('/api/admin/sync'),
      ]);
      if (agentsRes.data) setAgents(agentsRes.data);
      if (playersRes.data) setAllPlayers(playersRes.data);
      if (dashRes.data?.dashboard) setDashboardData(dashRes.data.dashboard);
    } catch {
      addToast({ type: 'error', title: 'Error', message: 'Failed to load dashboard data' });
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Computed stats from API data
  const stats = useMemo(() => {
    const totalPlayers = allPlayers.length;
    const totalAgents = agents.length;
    const agentBalanceSum = agents.reduce((sum, a) => sum + a.balance, 0);
    const playerBalanceSum = allPlayers.reduce((sum, p) => sum + p.balance, 0);
    const totalBalance = agentBalanceSum + playerBalanceSum;
    return {
      totalPlayers,
      totalAgents,
      totalBalance,
      totalBets: dashboardData?.totalBets || 0,
      totalDeposits: 0,
      totalWagered: 0,
      liveMatches: dashboardData?.liveMatches || 0,
      platformBalance: dashboardData?.platformBalance || totalBalance,
      openBets: dashboardData?.openBets || 0,
      totalMatches: dashboardData?.totalMatches || 0,
    };
  }, [agents, allPlayers, dashboardData]);

  // ── Command Center: Trigger Live Sync ──
  const handleSync = useCallback(async () => {
    setIsSyncing(true);
    setSyncResult(null);
    try {
      const res = await apiFetch<Record<string, unknown>>('/api/admin/sync', { method: 'POST' });
      if (res.data) {
        const cricket = res.data.cricket as Record<string, unknown> | undefined;
        const football = res.data.football as Record<string, unknown> | undefined;
        const msg = [
          cricket ? `🏏 Cricket: ${cricket.synced || 0} synced` : '',
          football ? `⚽ Football: ${football.synced || 0} synced` : '',
        ].filter(Boolean).join(' | ');
        setSyncResult(msg || 'Sync completed');
        addToast({ type: 'success', title: 'Sync Complete', message: msg });
        refreshData();
      } else {
        setSyncResult(`Error: ${res.error || 'Sync failed'}`);
        addToast({ type: 'error', title: 'Sync Failed', message: res.error || 'Unknown error' });
      }
    } catch {
      setSyncResult('Network error');
    } finally {
      setIsSyncing(false);
    }
  }, [addToast, refreshData]);

  // ── Command Center: Trigger Settlement ──
  const handleSettle = useCallback(async () => {
    setIsSettling(true);
    setSettleResult(null);
    try {
      const res = await apiFetch<Record<string, unknown>>('/api/cron/settle', { method: 'POST' });
      if (res.data) {
        const msg = `${res.data.message}`;
        setSettleResult(msg);
        addToast({ type: 'success', title: 'Settlement Done', message: `${res.data.betsSettled} bets settled` });
        refreshData();
      } else {
        setSettleResult(`Error: ${res.error || 'Settlement failed'}`);
      }
    } catch {
      setSettleResult('Network error');
    } finally {
      setIsSettling(false);
    }
  }, [addToast, refreshData]);

  // Handle create agent
  const handleCreateAgent = useCallback(
    async (data: { username: string; email: string; password: string }) => {
      setIsCreating(true);
      try {
        const res = await apiFetch<ApiAgent>('/api/users/agents', {
          method: 'POST',
          body: JSON.stringify(data),
        });
        if (res.data) {
          addToast({
            type: 'success',
            title: 'Agent Created',
            message: `${res.data.username} has been created with ${formatINR(res.data.balance)} starting balance`,
          });
          setShowCreateForm(false);
          refreshData();
        } else {
          addToast({ type: 'error', title: 'Error', message: res.error || 'Failed to create agent' });
        }
      } catch {
        addToast({ type: 'error', title: 'Error', message: 'Failed to create agent' });
      } finally {
        setIsCreating(false);
      }
    },
    [addToast, refreshData],
  );

  // Handle top up agent — Direct deposit with balance transfer
  const handleTopUp = useCallback(
    async (agentId: string, amount: number) => {
      setIsToppingUp(true);
      try {
        const res = await apiFetch<any>(`/api/users/agents/${agentId}/deposit`, {
          method: 'POST',
          body: JSON.stringify({ amount }),
        });
        if (res.data && res.data.success) {
          addToast({
            type: 'success',
            title: 'Top Up Successful',
            message: `Deposited ${formatINR(amount)} into agent balance. Balance transferred logically.`,
          });
          refreshData();
          // Update local balance state globally
          const meRes = await apiFetch<any>('/api/users/me');
          if (meRes.data) {
            import('@/store/useUserStore').then((m) => {
              m.useUserStore.getState().updateBalance(meRes.data.balance);
            });
          }
        } else {
          addToast({ type: 'error', title: 'Error', message: res.error || 'Failed to process top up' });
        }
      } catch {
        addToast({ type: 'error', title: 'Error', message: 'Failed to process top up' });
      } finally {
        setIsToppingUp(false);
        setTopUpAgentId(null);
      }
    },
    [addToast, refreshData]
  );

  const handleResetPass = useCallback(
    async (agentId: string, newPassword: string) => {
      if (newPassword.length < 6) {
        addToast({ type: 'error', title: 'Error', message: 'Password must be at least 6 characters' });
        return;
      }
      setResettingAgentId(agentId);
      try {
        const res = await apiFetch<any>(`/api/users/agents/${agentId}/reset-password`, {
          method: 'PATCH',
          body: JSON.stringify({ newPassword }),
        });
        if (res.data && res.data.success) {
          addToast({ type: 'success', title: 'Password Reset', message: 'Agent password reset successfully' });
        } else {
          addToast({ type: 'error', title: 'Error', message: res.error || 'Failed to reset password' });
        }
      } catch {
        addToast({ type: 'error', title: 'Error', message: 'Failed to reset password' });
      } finally {
        setResettingAgentId(null);
      }
    },
    [addToast]
  );

  // Quick stats pills
  const quickStats = useMemo(
    () => [
      { label: 'Total Bets', value: stats.totalBets.toLocaleString('en-IN') },
      { label: 'Total Deposits', value: formatINR(stats.totalDeposits) },
      { label: 'Total Users', value: (stats.totalPlayers + stats.totalAgents).toLocaleString('en-IN') },
      { label: 'Avg Balance', value: formatINR(Math.round(stats.totalBalance / Math.max(stats.totalPlayers + stats.totalAgents, 1))) },
    ],
    [stats],
  );

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col gap-5"
    >
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#1C6FBF]/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#1C6FBF]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#1C6FBF]">SuperAdmin</h2>
            <p className="text-[11px] text-[#64748B]">Dashboard overview</p>
          </div>
        </div>
        <button
          onClick={refreshData}
          disabled={isLoading}
          className="w-9 h-9 rounded-lg bg-[#1E293B] border border-white/5 flex items-center justify-center
                     text-[#94A3B8] hover:text-white hover:border-white/10 transition-colors btn-press cursor-pointer
                     disabled:opacity-50"
          aria-label="Refresh data"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </motion.div>

      {/* ── Stats Overview Grid ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label="Total Players"
          value={stats.totalPlayers.toLocaleString('en-IN')}
          icon={<Users className="w-5 h-5" />}
          accent="#3B82F6"
          index={0}
        />
        <StatCard
          label="Total Agents"
          value={stats.totalAgents.toLocaleString('en-IN')}
          icon={<Users className="w-5 h-5" />}
          accent="#22C55E"
          index={1}
        />
        <StatCard
          label="Global Balance"
          value={formatINR(stats.totalBalance)}
          icon={<Wallet className="w-5 h-5" />}
          accent="#3B9EFF"
          index={2}
        />
        <StatCard
          label="Total Wagered"
          value={formatINR(stats.totalWagered)}
          icon={<TrendingUp className="w-5 h-5" />}
          accent="#A855F7"
          index={3}
        />
      </div>

      {/* ── Command Center ────────────────────────────────────────────── */}
      <motion.div
        variants={itemVariants}
        className="bg-[#1E293B] rounded-xl border border-white/5 p-4"
      >
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-[#FFB800]/15 flex items-center justify-center">
            <Server className="w-4 h-4 text-[#FFB800]" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold text-white">Command Center</h3>
            <p className="text-[10px] text-[#64748B]">Live sync, settlement & platform controls</p>
          </div>
          <div className={`w-2 h-2 rounded-full ${dashboardData?.liveMatches ? 'bg-[#22C55E] animate-pulse' : 'bg-[#64748B]'}`} />
        </div>

        {/* Platform Stats Row */}
        <div className="grid grid-cols-4 gap-2 mb-3">
          <div className="bg-[#0F172A] rounded-lg p-2 text-center">
            <p className="text-[9px] text-[#64748B] uppercase tracking-wide">Matches</p>
            <p className="text-sm font-bold text-white tabular-nums">{stats.totalMatches}</p>
          </div>
          <div className="bg-[#0F172A] rounded-lg p-2 text-center">
            <p className="text-[9px] text-[#64748B] uppercase tracking-wide">● Live</p>
            <p className="text-sm font-bold text-[#22C55E] tabular-nums">{stats.liveMatches}</p>
          </div>
          <div className="bg-[#0F172A] rounded-lg p-2 text-center">
            <p className="text-[9px] text-[#64748B] uppercase tracking-wide">Open Bets</p>
            <p className="text-sm font-bold text-[#FFB800] tabular-nums">{stats.openBets}</p>
          </div>
          <div className="bg-[#0F172A] rounded-lg p-2 text-center">
            <p className="text-[9px] text-[#64748B] uppercase tracking-wide">Balance</p>
            <p className="text-sm font-bold text-[#3B9EFF] tabular-nums">₹{(stats.platformBalance / 1000).toFixed(0)}K</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[#1C6FBF] hover:bg-[#1C6FBF]/90 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-lg transition-colors btn-press cursor-pointer"
          >
            {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
            {isSyncing ? 'Syncing...' : 'Sync Live Data'}
          </button>
          <button
            onClick={handleSettle}
            disabled={isSettling}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[#FFB800] hover:bg-[#FFB800]/90 disabled:opacity-50 text-black text-xs font-semibold py-2.5 rounded-lg transition-colors btn-press cursor-pointer"
          >
            {isSettling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
            {isSettling ? 'Settling...' : 'Settle Bets'}
          </button>
        </div>

        {/* Sync Result */}
        <AnimatePresence>
          {syncResult && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 flex items-center gap-2 text-[11px] bg-[#0F172A] rounded-lg px-3 py-2"
            >
              <CheckCircle2 className="w-3 h-3 text-[#22C55E] shrink-0" />
              <span className="text-[#94A3B8] truncate">{syncResult}</span>
              <button onClick={() => setSyncResult(null)} className="ml-auto text-[#64748B] hover:text-white shrink-0 cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Settle Result */}
        <AnimatePresence>
          {settleResult && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 flex items-center gap-2 text-[11px] bg-[#0F172A] rounded-lg px-3 py-2"
            >
              <CheckCircle2 className="w-3 h-3 text-[#FFB800] shrink-0" />
              <span className="text-[#94A3B8] truncate">{settleResult}</span>
              <button onClick={() => setSettleResult(null)} className="ml-auto text-[#64748B] hover:text-white shrink-0 cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Vig info */}
        <div className="mt-3 flex items-center gap-1.5 text-[10px] text-[#64748B]">
          <Radio className="w-3 h-3 text-[#3B9EFF]" />
          <span>House Vig: <span className="text-[#FFB800] font-semibold">6.5%</span> applied to all API odds</span>
          <span className="mx-1">·</span>
          <span>Crash House Edge: <span className="text-[#EF4444] font-semibold">3%</span> instant burst</span>
        </div>
      </motion.div>

      {/* ── Quick Stats Bar ──────────────────────────────────────────────── */}
      <motion.div
        variants={itemVariants}
        className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
      >
        {quickStats.map((stat) => (
          <div
            key={stat.label}
            className="shrink-0 flex items-center gap-2 bg-[#1E293B] border border-white/5 rounded-full px-3.5 py-1.5"
          >
            <span className="text-[11px] text-[#64748B] font-medium">{stat.label}</span>
            <span className="text-xs font-bold text-white tabular-nums">{stat.value}</span>
          </div>
        ))}
      </motion.div>

      {/* Agents Management */}
      <motion.div variants={itemVariants} className="flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1C6FBF]" />
            <h3 className="text-base font-bold text-white">Manage Agents</h3>
            <span className="bg-[#1C6FBF]/20 text-[#1C6FBF] text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums">
              {agents.length}
            </span>
          </div>
          <button
            onClick={() => setShowCreateForm((prev) => !prev)}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors btn-press cursor-pointer
              ${
                showCreateForm
                  ? 'bg-[#1E293B] text-[#94A3B8] border border-white/5'
                  : 'bg-[#1C6FBF] hover:bg-[#1C6FBF]/90 text-white'
              }`}
          >
            {showCreateForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showCreateForm ? 'Cancel' : 'Create Agent'}
          </button>
        </div>

        {/* Create Agent Form (toggle) */}
        <AnimatePresence>
          {showCreateForm && (
            <CreateAgentForm onSubmit={handleCreateAgent} isLoading={isCreating} />
          )}
        </AnimatePresence>

        {/* Agents List */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col gap-2"
        >
          <AnimatePresence mode="popLayout">
            {isLoading ? (
              <div className="flex flex-col gap-2">
                <AgentSkeleton />
                <AgentSkeleton />
                <AgentSkeleton />
              </div>
            ) : agents.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-10 text-center"
              >
                <Shield className="w-10 h-10 text-[#64748B] mb-3" />
                <p className="text-sm text-[#94A3B8]">No agents yet</p>
                <p className="text-xs text-[#64748B] mt-1">
                  Click &quot;Create Agent&quot; to get started
                </p>
              </motion.div>
            ) : (
              agents.map((agent, i) => (
                <AgentRow
                  key={agent.id}
                  agent={agent}
                  index={i}
                  isTopUpOpen={topUpAgentId === agent.id}
                  onToggleTopUp={(id) => setTopUpAgentId((prev) => (prev === id ? null : id))}
                  onTopUp={handleTopUp}
                  onCancelTopUp={() => setTopUpAgentId(null)}
                  isTopUpLoading={isToppingUp}
                  isResettingPass={resettingAgentId === agent.id}
                  onResetPass={handleResetPass}
                  fmtDate={fmtDate}
                />
              ))
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
