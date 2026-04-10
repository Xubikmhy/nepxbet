import { create } from 'zustand';
import type { Currency } from '@/types';
import type { UserRole } from '@/lib/localStorage';
import {
  findUser,
  createUser,
  setCurrentSession,
  getCurrentSession,
  clearCurrentSession,
  updateUserBalance,
  addTransaction,
  getTransactions,
  getBetStats,
  getTopUpRequests,
  type StoredUser,
  type Transaction,
  type BetStats,
  type TopUpRequest,
} from '@/lib/localStorage';

// ─── User Store State ─────────────────────────────────────────────────────────

interface UserState {
  isAuthenticated: boolean;
  username: string;
  email: string;
  balance: number;
  currency: Currency;
  userId: string;
  role: UserRole;
  parentId?: string;
  betStats: BetStats;
  recentTransactions: Transaction[];
  pendingTopUpRequests: TopUpRequest[];
}

// ─── User Store Actions ───────────────────────────────────────────────────────

interface UserActions {
  login: (usernameOrEmail: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateBalance: (newBalance: number) => void;
  deposit: (amount: number) => void;
  withdraw: (amount: number) => boolean;
  hydrateFromStorage: () => void;
  refreshTransactions: () => void;
  refreshBetStats: () => void;
  refreshTopUpRequests: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useUserStore = create<UserState & UserActions>()((set, get) => ({
  // State
  isAuthenticated: false,
  username: '',
  email: '',
  balance: 5000,
  currency: 'INR',
  userId: '',
  role: 'PLAYER',
  parentId: undefined,
  betStats: { totalBets: 0, won: 0, lost: 0, totalStaked: 0, totalWon: 0 },
  recentTransactions: [],
  pendingTopUpRequests: [],

  // Actions
  login: async (usernameOrEmail, password) => {
    // Simulate network delay
    await new Promise((r) => setTimeout(r, 800));

    const user = findUser(usernameOrEmail);
    if (!user) {
      return { success: false, error: 'No account found with this username or email' };
    }
    if (user.password !== password) {
      return { success: false, error: 'Incorrect password' };
    }

    setCurrentSession(user);
    set({
      isAuthenticated: true,
      username: user.username,
      email: user.email,
      userId: user.id,
      balance: user.balance,
      currency: user.currency as Currency,
      role: user.role,
      parentId: user.parentId,
      betStats: getBetStats(user.id),
      recentTransactions: getTransactions(user.id).slice(0, 10),
      pendingTopUpRequests: user.role === 'AGENT'
        ? getTopUpRequests(user.id).filter((r) => r.status === 'PENDING')
        : [],
    });

    return { success: true };
  },

  register: async (username, email, password) => {
    // Simulate network delay
    await new Promise((r) => setTimeout(r, 800));

    // Check if username or email already exists
    const existing = findUser(username);
    if (existing) {
      if (existing.username.toLowerCase() === username.toLowerCase()) {
        return { success: false, error: 'Username is already taken' };
      }
      return { success: false, error: 'Email is already registered' };
    }

    const emailExists = findUser(email);
    if (emailExists) {
      return { success: false, error: 'Email is already registered' };
    }

    const newUser = createUser({ username, email, password, currency: 'INR', role: 'PLAYER' });
    setCurrentSession(newUser);

    set({
      isAuthenticated: true,
      username: newUser.username,
      email: newUser.email,
      userId: newUser.id,
      balance: newUser.balance,
      currency: newUser.currency as Currency,
      role: newUser.role,
      parentId: newUser.parentId,
      betStats: getBetStats(newUser.id),
      recentTransactions: [],
      pendingTopUpRequests: [],
    });

    return { success: true };
  },

  logout: () => {
    clearCurrentSession();
    set({
      isAuthenticated: false,
      username: '',
      email: '',
      userId: '',
      balance: 5000,
      role: 'PLAYER',
      parentId: undefined,
      betStats: { totalBets: 0, won: 0, lost: 0, totalStaked: 0, totalWon: 0 },
      recentTransactions: [],
      pendingTopUpRequests: [],
    });
  },

  updateBalance: (newBalance) => {
    const state = get();
    const clamped = Math.max(0, newBalance);
    set({ balance: clamped });
    if (state.userId) {
      updateUserBalance(state.userId, clamped);
    }
  },

  deposit: (amount) => {
    if (amount <= 0) return;
    const state = get();
    if (!state.userId) return;

    const newBalance = state.balance + amount;
    set({ balance: newBalance });
    updateUserBalance(state.userId, newBalance);

    addTransaction({
      userId: state.userId,
      type: 'deposit',
      amount,
      balanceAfter: newBalance,
      description: 'Deposit via UPI',
    });

    set({ recentTransactions: getTransactions(state.userId).slice(0, 10) });
  },

  withdraw: (amount) => {
    const state = get();
    if (amount <= 0 || amount > state.balance || !state.userId) return false;

    const newBalance = state.balance - amount;
    set({ balance: newBalance });
    updateUserBalance(state.userId, newBalance);

    addTransaction({
      userId: state.userId,
      type: 'withdraw',
      amount,
      balanceAfter: newBalance,
      description: 'Withdrawal to Bank',
    });

    set({ recentTransactions: getTransactions(state.userId).slice(0, 10) });
    return true;
  },

  hydrateFromStorage: () => {
    const session = getCurrentSession();
    if (session) {
      set({
        isAuthenticated: true,
        username: session.username,
        email: session.email,
        userId: session.id,
        balance: session.balance,
        currency: session.currency as Currency,
        role: (session.role as UserRole) || 'PLAYER',
        parentId: session.parentId,
        betStats: getBetStats(session.id),
        recentTransactions: getTransactions(session.id).slice(0, 10),
        pendingTopUpRequests: (session.role === 'AGENT')
          ? getTopUpRequests(session.id).filter((r) => r.status === 'PENDING')
          : [],
      });
    }
  },

  refreshTransactions: () => {
    const state = get();
    if (state.userId) {
      set({ recentTransactions: getTransactions(state.userId).slice(0, 10) });
    }
  },

  refreshBetStats: () => {
    const state = get();
    if (state.userId) {
      set({ betStats: getBetStats(state.userId) });
    }
  },

  refreshTopUpRequests: () => {
    const state = get();
    if (state.userId && state.role === 'AGENT') {
      set({
        pendingTopUpRequests: getTopUpRequests(state.userId).filter((r) => r.status === 'PENDING'),
      });
    }
  },
}));
