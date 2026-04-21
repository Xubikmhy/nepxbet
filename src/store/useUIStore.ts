import { create } from 'zustand';
import type { ActiveTab, MatchFilter } from '@/types';

// ─── Toast Types ──────────────────────────────────────────────────────────────

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

// ─── UI Store State ───────────────────────────────────────────────────────────

type CasinoGameType = 'crash' | 'dice' | 'mines' | 'plinko' | 'lucky-wheel' | null;

interface UIState {
  activeTab: ActiveTab;
  activeSport: string;
  activeSubTab: string;
  isSearchOpen: boolean;
  isBetslipOpen: boolean;
  isDepositModalOpen: boolean;
  isWithdrawModalOpen: boolean;
  isRegisterOpen: boolean;
  isLoginOpen: boolean;
  isAccountSheetOpen: boolean;
  isNotificationOpen: boolean;
  isTopUpRequestOpen: boolean;
  isReferralModalOpen: boolean;
  isDailyRewardsOpen: boolean;
  isAchievementCenterOpen: boolean;
  selectedMatchId: string | null;
  toasts: Toast[];
  isSimulatingLive: boolean;
  matchFilter: MatchFilter;
  activeCasinoGame: CasinoGameType;
  isActivityFeedOpen: boolean;
  showLiveActivity: boolean;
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
  openWithdrawModal: () => void;
  closeWithdrawModal: () => void;
  openRegister: () => void;
  closeRegister: () => void;
  openLogin: () => void;
  closeLogin: () => void;
  openAccountSheet: () => void;
  closeAccountSheet: () => void;
  toggleAccountSheet: () => void;
  openNotifications: () => void;
  closeNotifications: () => void;
  openTopUpRequest: () => void;
  closeTopUpRequest: () => void;
  openReferralModal: () => void;
  closeReferralModal: () => void;
  openDailyRewards: () => void;
  closeDailyRewards: () => void;
  openAchievementCenter: () => void;
  closeAchievementCenter: () => void;
  openMatchDetail: (matchId: string) => void;
  closeMatchDetail: () => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  setSimulatingLive: (value: boolean) => void;
  setMatchFilter: (filter: MatchFilter) => void;
  openCasinoGame: (game: CasinoGameType) => void;
  closeCasinoGame: () => void;
  toggleActivityFeed: () => void;
  closeActivityFeed: () => void;
  setShowLiveActivity: (value: boolean) => void;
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
  isWithdrawModalOpen: false,
  isRegisterOpen: false,
  isLoginOpen: false,
  isAccountSheetOpen: false,
  isNotificationOpen: false,
  isTopUpRequestOpen: false,
  isReferralModalOpen: false,
  isDailyRewardsOpen: false,
  isAchievementCenterOpen: false,
  selectedMatchId: null,
  toasts: [],
  isSimulatingLive: false,
  matchFilter: 'all' as MatchFilter,
  activeCasinoGame: null as CasinoGameType,
  isActivityFeedOpen: false,
  showLiveActivity: true,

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

  openWithdrawModal: () => set({ isWithdrawModalOpen: true }),
  closeWithdrawModal: () => set({ isWithdrawModalOpen: false }),

  openRegister: () => set({ isRegisterOpen: true }),
  closeRegister: () => set({ isRegisterOpen: false }),

  openLogin: () => set({ isLoginOpen: true }),
  closeLogin: () => set({ isLoginOpen: false }),

  openAccountSheet: () => set({ isAccountSheetOpen: true }),
  closeAccountSheet: () => set({ isAccountSheetOpen: false }),
  toggleAccountSheet: () => set((s) => ({ isAccountSheetOpen: !s.isAccountSheetOpen })),

  openNotifications: () => set({ isNotificationOpen: true }),
  closeNotifications: () => set({ isNotificationOpen: false }),

  openTopUpRequest: () => set({ isTopUpRequestOpen: true }),
  closeTopUpRequest: () => set({ isTopUpRequestOpen: false }),

  openReferralModal: () => set({ isReferralModalOpen: true }),
  closeReferralModal: () => set({ isReferralModalOpen: false }),

  openDailyRewards: () => set({ isDailyRewardsOpen: true }),
  closeDailyRewards: () => set({ isDailyRewardsOpen: false }),

  openAchievementCenter: () => set({ isAchievementCenterOpen: true }),
  closeAchievementCenter: () => set({ isAchievementCenterOpen: false }),

  openMatchDetail: (matchId) => set({ selectedMatchId: matchId }),
  closeMatchDetail: () => set({ selectedMatchId: null }),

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

  setSimulatingLive: (value) => {
    set({ isSimulatingLive: value });
    try {
      localStorage.setItem('nepxbet_simulate_live', JSON.stringify(value));
    } catch {
      // storage unavailable
    }
  },

  setMatchFilter: (filter) => set({ matchFilter: filter }),

  openCasinoGame: (game) => set({ activeCasinoGame: game }),
  closeCasinoGame: () => set({ activeCasinoGame: null }),

  toggleActivityFeed: () => set((s) => ({ isActivityFeedOpen: !s.isActivityFeedOpen })),
  closeActivityFeed: () => set({ isActivityFeedOpen: false }),

  setShowLiveActivity: (value) => {
    set({ showLiveActivity: value });
    try {
      localStorage.setItem('nepxbet_show_live_activity', JSON.stringify(value));
    } catch {
      // storage unavailable
    }
  },
}));

/**
 * Hydrates the `showLiveActivity` preference from localStorage on mount.
 */
export function hydrateLiveActivityPref(): void {
  try {
    const raw = localStorage.getItem('nepxbet_show_live_activity');
    if (raw !== null) {
      const value = JSON.parse(raw) as boolean;
      if (typeof value === 'boolean') {
        useUIStore.getState().setShowLiveActivity(value);
      }
    }
  } catch {
    // storage unavailable
  }
}
