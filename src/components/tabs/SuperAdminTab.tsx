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
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import FormattedDate from '@/components/ui/FormattedDate';
import {
  getGlobalStats,
  getGlobalCasinoStats,
  getAgents,
  getPlayersByAgent,
  createAgent,
  topUpAgent,
  getCasinoHistory,
} from '@/lib/localStorage';
import type { StoredUser } from '@/lib/localStorage';

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatINR(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}

// formatDate removed — use FormattedDate component to avoid hydration mismatch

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

// ─── Stats Card ─────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent: string;
  index: number;
}

function StatCard({ label, value, icon, accent, index }: StatCardProps) {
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
  agent: StoredUser;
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
  agent: StoredUser;
  index: number;
  playerCount: number;
  totalPlayerLoss: number;
  isTopUpOpen: boolean;
  onToggleTopUp: (agentId: string) => void;
  onTopUp: (agentId: string, amount: number) => void;
  onCancelTopUp: () => void;
  isTopUpLoading: boolean;
  fmtDate: (iso: string) => string;
}

function AgentRow({
  agent,
  index,
  playerCount,
  totalPlayerLoss,
  isTopUpOpen,
  onToggleTopUp,
  onTopUp,
  onCancelTopUp,
  isTopUpLoading,
  fmtDate,
}: AgentRowProps) {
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
              {playerCount} player{playerCount !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="text-xs text-[#64748B] truncate">{agent.email}</span>
          </div>
        </div>

        {/* Balance + Loss */}
        <div className="text-right shrink-0">
          <p className="text-sm font-bold text-[#3B9EFF] tabular-nums">
            {formatINR(agent.balance)}
          </p>
          <div className="flex items-center gap-2 justify-end mt-0.5">
            <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
              <Calendar className="w-2.5 h-2.5" />
              <FormattedDate iso={agent.createdAt} formatter={fmtDate} />
            </div>
            <span className="text-[10px] font-medium text-red-400/70 tabular-nums">
              P.Loss: {formatINR(totalPlayerLoss)}
            </span>
          </div>
        </div>

        {/* Top Up button */}
        <button
          onClick={() => onToggleTopUp(agent.id)}
          className="shrink-0 bg-[#3B9EFF]/10 hover:bg-[#3B9EFF]/20 text-[#3B9EFF] text-xs font-semibold
                     px-3 py-1.5 rounded-lg transition-colors btn-press cursor-pointer flex items-center gap-1"
        >
          <ArrowUpCircle className="w-3.5 h-3.5" />
          Top Up
        </button>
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
    </motion.div>
  );
}

// ─── SuperAdmin Tab ─────────────────────────────────────────────────────────

export default function SuperAdminTab() {
  const addToast = useUIStore((s) => s.addToast);

  // Data state
  const [stats, setStats] = useState(() => getGlobalStats());
  const [casinoStats, setCasinoStats] = useState(() => getGlobalCasinoStats());
  const [agents, setAgents] = useState<StoredUser[]>(() => getAgents());
  const [agentPlayerCounts, setAgentPlayerCounts] = useState<Record<string, number>>({});
  const [agentPlayerLosses, setAgentPlayerLosses] = useState<Record<string, number>>({});

  // UI state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [topUpAgentId, setTopUpAgentId] = useState<string | null>(null);
  const [isToppingUp, setIsToppingUp] = useState(false);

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

  // Refresh data
  const refreshData = useCallback(() => {
    setStats(getGlobalStats());
    setCasinoStats(getGlobalCasinoStats());
    const currentAgents = getAgents();
    setAgents(currentAgents);

    // Calculate player counts and total player loss per agent
    const playerCounts: Record<string, number> = {};
    const playerLosses: Record<string, number> = {};
    const allCasinoHistory = getCasinoHistory();

    for (const agent of currentAgents) {
      const agentPlayers = getPlayersByAgent(agent.id);
      playerCounts[agent.id] = agentPlayers.length;

      const playerIds = new Set(agentPlayers.map((p) => p.id));
      const agentCasinoGames = allCasinoHistory.filter((g) => playerIds.has(g.userId));
      const totalLoss = agentCasinoGames.reduce((sum, g) => sum + (g.won ? 0 : g.bet - g.payout), 0);
      playerLosses[agent.id] = totalLoss;
    }

    setAgentPlayerCounts(playerCounts);
    setAgentPlayerLosses(playerLosses);
  }, []);

  // Handle create agent
  const handleCreateAgent = useCallback(
    async (data: { username: string; email: string; password: string }) => {
      setIsCreating(true);
      try {
        // Small delay to simulate async operation and show loading state
        await new Promise((r) => setTimeout(r, 400));
        const result = createAgent(data);
        addToast({
          type: 'success',
          title: 'Agent Created',
          message: `${result.username} has been created with ₹${result.balance.toLocaleString('en-IN')} starting balance`,
        });
        setShowCreateForm(false);
        refreshData();
      } catch {
        addToast({ type: 'error', title: 'Error', message: 'Failed to create agent' });
      } finally {
        setIsCreating(false);
      }
    },
    [addToast, refreshData]
  );

  // Handle top up
  const handleTopUp = useCallback(
    async (agentId: string, amount: number) => {
      setIsToppingUp(true);
      try {
        await new Promise((r) => setTimeout(r, 400));
        const result = topUpAgent(agentId, amount);
        if (result.success) {
          addToast({ type: 'success', title: 'Top Up Successful', message: result.message });
          setTopUpAgentId(null);
          refreshData();
        } else {
          addToast({ type: 'error', title: 'Top Up Failed', message: result.message });
        }
      } catch {
        addToast({ type: 'error', title: 'Error', message: 'Failed to process top up' });
      } finally {
        setIsToppingUp(false);
      }
    },
    [addToast, refreshData]
  );

  // Quick stats pills
  const quickStats = useMemo(
    () => [
      { label: 'Total Bets', value: stats.totalBets.toLocaleString('en-IN') },
      { label: 'Total Deposits', value: formatINR(stats.totalDeposits) },
      { label: 'Total Users', value: stats.totalUsers.toLocaleString('en-IN') },
      { label: 'Avg Balance', value: formatINR(Math.round(stats.totalBalance / Math.max(stats.totalUsers, 1))) },
    ],
    [stats]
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
          className="w-9 h-9 rounded-lg bg-[#1E293B] border border-white/5 flex items-center justify-center
                     text-[#94A3B8] hover:text-white hover:border-white/10 transition-colors btn-press cursor-pointer"
          aria-label="Refresh data"
        >
          <RefreshCw className="w-4 h-4" />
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

      {/* Casino Revenue */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#3B9EFF]" />
          <h3 className="text-sm font-bold text-white">Casino Revenue</h3>
          <span className="text-[10px] font-bold text-[#64748B] bg-white/5 px-1.5 py-0.5 rounded-full tabular-nums">
            {casinoStats.totalCasinoBets} bets
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#1E293B] rounded-xl border border-white/5 p-3 flex flex-col items-center gap-1">
            <span className="text-[10px] text-[#64748B] font-medium uppercase">Wagered</span>
            <span className="text-sm font-bold text-white tabular-nums">{formatINR(casinoStats.totalCasinoWagered)}</span>
          </div>
          <div className="bg-[#1E293B] rounded-xl border border-white/5 p-3 flex flex-col items-center gap-1">
            <span className="text-[10px] text-[#64748B] font-medium uppercase">Payouts</span>
            <span className="text-sm font-bold text-red-400 tabular-nums">{formatINR(casinoStats.totalCasinoPayouts)}</span>
          </div>
          <div className="bg-[#22C55E]/5 rounded-xl border border-[#22C55E]/20 p-3 flex flex-col items-center gap-1">
            <span className="text-[10px] text-[#64748B] font-medium uppercase">House Profit</span>
            <span className="text-sm font-bold text-[#22C55E] tabular-nums">{formatINR(casinoStats.houseProfit)}</span>
          </div>
        </div>
      </div>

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
            {agents.length === 0 ? (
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
                  playerCount={agentPlayerCounts[agent.id] ?? 0}
                  totalPlayerLoss={agentPlayerLosses[agent.id] ?? 0}
                  isTopUpOpen={topUpAgentId === agent.id}
                  onToggleTopUp={(id) => setTopUpAgentId((prev) => (prev === id ? null : id))}
                  onTopUp={handleTopUp}
                  onCancelTopUp={() => setTopUpAgentId(null)}
                  isTopUpLoading={isToppingUp}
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
