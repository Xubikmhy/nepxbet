import { create } from 'zustand';
import { apiFetch } from '@/lib/api';
import type { Currency, TopUpRequest as FrontendTopUpRequest } from '@/types';

// ─── User Store State ─────────────────────────────────────────────────────────

export interface BetStats {
  totalBets: number;
  won: number;
  lost: number;
  totalStaked: number;
  totalWon: number;
}

export interface Transaction {
  id: string;
  userId: string;
  agentId: string | null;
  amount: number;
  type: string;
  status: string;
  description: string;
  createdAt: string;
  /** Alias for createdAt — kept for backward compat with WithdrawModal */
  timestamp: string;
  balanceAfter?: number;
}

interface UserState {
  isAuthenticated: boolean;
  username: string;
  email: string;
  balance: number;
  currency: Currency;
  userId: string;
  role: 'PLAYER' | 'AGENT' | 'SUPERADMIN';
  parentId: string | null;       // alias for agentId (backward compat with components)
  agentId: string | null;
  isHydrated: boolean;
  isRefreshing: boolean;
  betStats: BetStats;
  recentTransactions: Transaction[];
  pendingTopUpRequests: FrontendTopUpRequest[];
}

// ─── User Store Actions ───────────────────────────────────────────────────────

interface UserActions {
  login: (usernameOrEmail: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateBalance: (newBalance: number) => void;
  deposit: (amount: number) => Promise<{ success: boolean; message: string }>;
  withdraw: (amount: number) => Promise<{ success: boolean; message: string }>;
  hydrateFromStorage: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  refreshTransactions: () => Promise<void>;
  refreshBetStats: () => Promise<void>;
  refreshTopUpRequests: () => Promise<void>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

interface ApiUser {
  id: string;
  username: string;
  email: string;
  role: string;
  balance: number;
  agentId: string | null;
}

function mapApiUser(apiUser: ApiUser) {
  return {
    isAuthenticated: true,
    username: apiUser.username,
    email: apiUser.email,
    balance: apiUser.balance,
    userId: apiUser.id,
    role: apiUser.role as UserState['role'],
    parentId: apiUser.agentId,
    agentId: apiUser.agentId,
  };
}

/** Map a TopUpRequest from the API (Prisma) to the frontend TopUpRequest type */
function mapApiTopUp(req: Record<string, unknown>): FrontendTopUpRequest {
  return {
    id: req.id as string,
    playerId: (req.playerId as string) ?? '',
    playerName: (req.playerName as string) ?? '',
    agentId: (req.agentId as string) ?? '',
    amount: (req.amount as number) ?? 0,
    method: (req.method as string) ?? '',
    screenshotDataUrl: (req.proofUrl as string) ?? '',
    status: (req.status as FrontendTopUpRequest['status']) ?? 'PENDING',
    createdAt: (req.createdAt as string) ?? '',
    processedAt: ((req.updatedAt as string) !== (req.createdAt as string))
      ? (req.updatedAt as string) ?? undefined
      : undefined,
    note: (req.rejectReason as string) ?? undefined,
  };
}

const DEFAULT_STATE = {
  isAuthenticated: false,
  username: '',
  email: '',
  balance: 0,
  currency: 'INR' as Currency,
  userId: '',
  role: 'PLAYER' as const,
  parentId: null,
  agentId: null,
  isHydrated: false,
  isRefreshing: false,
  betStats: { totalBets: 0, won: 0, lost: 0, totalStaked: 0, totalWon: 0 },
  recentTransactions: [],
  pendingTopUpRequests: [],
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useUserStore = create<UserState & UserActions>()((set, get) => ({
  // State
  ...DEFAULT_STATE,

  // Actions
  login: async (usernameOrEmail, password) => {
    const { data, error } = await apiFetch<{ success: boolean; message?: string; user: ApiUser }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username: usernameOrEmail, password }),
      },
    );

    if (error || !data?.success || !data.user) {
      return { success: false, error: error || 'Login failed' };
    }

    set({ ...DEFAULT_STATE, ...mapApiUser(data.user), isHydrated: true });
    return { success: true };
  },

  register: async (username, email, password) => {
    const { data, error } = await apiFetch<{ success: boolean; message?: string; user: ApiUser }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      },
    );

    if (error || !data?.success || !data.user) {
      return { success: false, error: error || 'Registration failed' };
    }

    set({ ...DEFAULT_STATE, ...mapApiUser(data.user), isHydrated: true });
    return { success: true };
  },

  logout: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Even if the API call fails, clear local state
    }
    set({ ...DEFAULT_STATE, isHydrated: true });
  },

  updateBalance: (newBalance) => {
    set({ balance: Math.max(0, newBalance) });
  },

  /**
   * Quick deposit stub. For MVP, deposits go through the top-up request flow.
   * This action is kept for backward compatibility with AccountSheet.
   */
  deposit: async (amount) => {
    if (amount <= 0) {
      return { success: false, message: 'Amount must be positive' };
    }
    // Refresh balance from server (source of truth)
    await get().refreshBalance();
    return {
      success: false,
      message: 'Please use the deposit request flow to add funds',
    };
  },

  /**
   * Quick withdraw stub. Kept for backward compatibility.
   */
  withdraw: async (amount) => {
    if (amount <= 0) {
      return { success: false, message: 'Amount must be positive' };
    }
    return {
      success: false,
      message: 'Withdrawals are not available through quick action. Use the withdraw flow.',
    };
  },

  /**
   * Hydrate user state from the session cookie by calling /api/auth/me.
   * Sets `isHydrated = true` when complete (success or failure).
   */
  hydrateFromStorage: async () => {
    const { data } = await apiFetch<{ success: boolean; user: ApiUser }>('/api/auth/me');

    if (data?.success && data.user) {
      set({ ...DEFAULT_STATE, ...mapApiUser(data.user), isHydrated: true });
    } else {
      set({ ...DEFAULT_STATE, isHydrated: true });
    }
  },

  /** Fetch fresh balance from server and update only the balance field */
  refreshBalance: async () => {
    set({ isRefreshing: true });
    const { data } = await apiFetch<{ success: boolean; user: ApiUser }>('/api/auth/me');
    if (data?.success && data.user) {
      set({ balance: data.user.balance });
    }
    set({ isRefreshing: false });
  },

  /** Fetch recent transactions from /api/transactions */
  refreshTransactions: async () => {
    const { data } = await apiFetch<{ transactions: Record<string, unknown>[] }>('/api/transactions?limit=10');
    if (data?.transactions && Array.isArray(data.transactions)) {
      const mapped: Transaction[] = data.transactions.map((tx) => ({
        id: tx.id as string,
        userId: tx.userId as string,
        agentId: (tx.agentId as string) ?? null,
        amount: (tx.amount as number) ?? 0,
        type: (tx.type as string) ?? '',
        status: (tx.status as string) ?? '',
        description: (tx.description as string) ?? '',
        createdAt: (tx.createdAt as string) ?? '',
        timestamp: (tx.createdAt as string) ?? '',
      }));
      set({ recentTransactions: mapped });
    }
  },

  /** Fetch bet stats — for now keep as client-side computed. Stub for future API. */
  refreshBetStats: async () => {
    // The bet stats could be computed from betHistory or a dedicated endpoint.
    // For now, just refresh transactions which components may also depend on.
    await get().refreshTransactions();
  },

  /** Fetch pending top-up requests (AGENT role only) */
  refreshTopUpRequests: async () => {
    const state = get();
    if (state.role !== 'AGENT') return;

    const { data } = await apiFetch<Record<string, unknown>[]>('/api/topup');
    if (Array.isArray(data)) {
      const pending = (data as Record<string, unknown>[])
        .map(mapApiTopUp)
        .filter((r) => r.status === 'PENDING');
      set({ pendingTopUpRequests: pending });
    }
  },
}));
