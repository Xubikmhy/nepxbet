import { create } from 'zustand';
import type { ActiveTab } from '@/types';

// ─── Toast Types ──────────────────────────────────────────────────────────────

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

// ─── UI Store State ───────────────────────────────────────────────────────────

interface UIState {
  activeTab: ActiveTab;
  activeSport: string;
  activeSubTab: string;
  isSearchOpen: boolean;
  isBetslipOpen: boolean;
  isDepositModalOpen: boolean;
  isRegisterOpen: boolean;
  isLoginOpen: boolean;
  isAccountSheetOpen: boolean;
  toasts: Toast[];
}

// ─── UI Store Actions ─────────────────────────────────────────────────────────

interface UIActions {
  setActiveTab: (tab: ActiveTab) => void;
  setActiveSport: (sport: string) => void;
  setActiveSubTab: (subTab: string) => void;
  toggleSearch: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  openBetslip: () => void;
  closeBetslip: () => void;
  toggleBetslip: () => void;
  openDepositModal: () => void;
  closeDepositModal: () => void;
  openRegister: () => void;
  closeRegister: () => void;
  openLogin: () => void;
  closeLogin: () => void;
  openAccountSheet: () => void;
  closeAccountSheet: () => void;
  toggleAccountSheet: () => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useUIStore = create<UIState & UIActions>()((set) => ({
  // State
  activeTab: 'sports',
  activeSport: 'football',
  activeSubTab: '',
  isSearchOpen: false,
  isBetslipOpen: false,
  isDepositModalOpen: false,
  isRegisterOpen: false,
  isLoginOpen: false,
  isAccountSheetOpen: false,
  toasts: [],

  // Actions
  setActiveTab: (tab) => set({ activeTab: tab }),

  setActiveSport: (sport) => set({ activeSport: sport }),

  setActiveSubTab: (subTab) => set({ activeSubTab: subTab }),

  toggleSearch: () => set((s) => ({ isSearchOpen: !s.isSearchOpen })),
  openSearch: () => set({ isSearchOpen: true }),
  closeSearch: () => set({ isSearchOpen: false }),

  openBetslip: () => set({ isBetslipOpen: true }),
  closeBetslip: () => set({ isBetslipOpen: false }),
  toggleBetslip: () => set((s) => ({ isBetslipOpen: !s.isBetslipOpen })),

  openDepositModal: () => set({ isDepositModalOpen: true }),
  closeDepositModal: () => set({ isDepositModalOpen: false }),

  openRegister: () => set({ isRegisterOpen: true }),
  closeRegister: () => set({ isRegisterOpen: false }),

  openLogin: () => set({ isLoginOpen: true }),
  closeLogin: () => set({ isLoginOpen: false }),

  openAccountSheet: () => set({ isAccountSheetOpen: true }),
  closeAccountSheet: () => set({ isAccountSheetOpen: false }),
  toggleAccountSheet: () => set((s) => ({ isAccountSheetOpen: !s.isAccountSheetOpen })),

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },

  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
