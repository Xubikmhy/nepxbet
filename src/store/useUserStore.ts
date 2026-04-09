import { create } from 'zustand';
import type { Currency } from '@/types';

// ─── User Store State ─────────────────────────────────────────────────────────

interface UserState {
  isAuthenticated: boolean;
  username: string;
  balance: number;
  currency: Currency;
  userId: string;
}

// ─── User Store Actions ───────────────────────────────────────────────────────

interface UserActions {
  login: (username: string, userId: string, balance?: number) => void;
  logout: () => void;
  updateBalance: (newBalance: number) => void;
  deposit: (amount: number) => void;
  withdraw: (amount: number) => boolean;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useUserStore = create<UserState & UserActions>()((set, get) => ({
  // State
  isAuthenticated: false,
  username: '',
  balance: 5000,
  currency: 'INR',
  userId: '',

  // Actions
  login: (username, userId, balance) =>
    set({
      isAuthenticated: true,
      username,
      userId,
      balance: balance ?? get().balance,
    }),

  logout: () =>
    set({
      isAuthenticated: false,
      username: '',
      userId: '',
    }),

  updateBalance: (newBalance) => set({ balance: Math.max(0, newBalance) }),

  deposit: (amount) => {
    if (amount <= 0) return;
    set((s) => ({ balance: s.balance + amount }));
  },

  withdraw: (amount) => {
    const state = get();
    if (amount <= 0 || amount > state.balance) return false;
    set({ balance: state.balance - amount });
    return true;
  },
}));
