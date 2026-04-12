import { create } from 'zustand';
import { apiFetch } from '@/lib/api';
import type { BetSelection, BetType } from '@/types';
import { useUserStore } from './useUserStore';

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Frontend-compatible StoredBet — same shape that existing components expect.
 * Re-exports the same type previously imported from @/lib/localStorage.
 */
export interface StoredBet {
  id: string;
  userId: string;
  betType: 'single' | 'accumulator';
  selections: Array<{
    matchId: string;
    matchName: string;
    marketName: string;
    outcomeName: string;
    odds: number;
  }>;
  stakes: Record<string, number>;
  globalStake: number;
  totalStake: number;
  totalOdds: number;
  potentialWin: number;
  status: 'pending' | 'won' | 'lost' | 'cash_out';
  createdAt: string;
}

/** Shape returned by the /api/bets Prisma endpoint */
interface ApiBet {
  id: string;
  userId: string;
  betType: string;
  selectionData: string; // JSON string
  totalStake: number;
  totalOdds: number;
  potentialPayout: number;
  status: string;
  createdAt: string;
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

const STATUS_MAP: Record<string, StoredBet['status']> = {
  OPEN: 'pending',
  WON: 'won',
  LOST: 'lost',
  CASHED_OUT: 'cash_out',
};

const BET_TYPE_MAP: Record<string, StoredBet['betType']> = {
  SINGLE: 'single',
  ACCUMULATOR: 'accumulator',
};

function mapApiBet(apiBet: ApiBet): StoredBet {
  let selections: StoredBet['selections'] = [];
  try {
    const parsed = JSON.parse(apiBet.selectionData);
    if (Array.isArray(parsed)) selections = parsed;
  } catch {
    // malformed JSON — leave empty
  }

  return {
    id: apiBet.id,
    userId: apiBet.userId,
    betType: BET_TYPE_MAP[apiBet.betType] || 'single',
    selections,
    stakes: {},
    globalStake: Number(apiBet.totalStake) || 0,
    totalStake: Number(apiBet.totalStake) || 0,
    totalOdds: Number(apiBet.totalOdds) || 1,
    potentialWin: Number(apiBet.potentialPayout) || 0,
    status: STATUS_MAP[apiBet.status] || 'pending',
    createdAt: apiBet.createdAt,
  };
}

// ─── Betting Store State ──────────────────────────────────────────────────────

interface BettingState {
  selections: BetSelection[];
  betType: BetType;
  stakes: Record<string, number>;
  globalStake: number;
  isPlacingBet: boolean;
  lastBetResult: { success: boolean; message: string } | null;
  betHistory: StoredBet[];
}

// ─── Betting Store Actions ────────────────────────────────────────────────────

interface BettingActions {
  addSelection: (selection: BetSelection) => void;
  removeSelection: (selectionId: string) => void;
  clearSlip: () => void;
  setStake: (selectionId: string, stake: number) => void;
  setGlobalStake: (stake: number) => void;
  toggleBetType: (type: BetType) => void;
  placeBet: () => Promise<void>;
  updateSelectionOdds: (selectionId: string, newOdds: number) => void;
  suspendSelection: (selectionId: string) => void;
  clearBetResult: () => void;
  /** Load bet history from the server */
  loadBets: () => Promise<void>;
}

// ─── Betting Store Getters ────────────────────────────────────────────────────

interface BettingGetters {
  selectionCount: () => number;
  totalOdds: () => number;
  potentialWin: () => number;
  isValid: () => boolean;
  totalStake: () => number;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useBettingStore = create<BettingState & BettingActions & BettingGetters>()(
  (set, get) => ({
    // State
    selections: [],
    betType: 'single',
    stakes: {},
    globalStake: 0,
    isPlacingBet: false,
    lastBetResult: null,
    betHistory: [],

    // Actions
    addSelection: (selection) => {
      set((s) => {
        // Prevent duplicate selections (same match + market + outcome)
        const exists = s.selections.some(
          (sel) => sel.id === selection.id
        );
        if (exists) return s;

        // For accumulator, prevent selecting multiple outcomes from the same match
        if (s.betType === 'accumulator') {
          const sameMatch = s.selections.some(
            (sel) =>
              sel.matchId === selection.matchId
          );
          if (sameMatch) return s;
        }

        return {
          selections: [...s.selections, selection],
          stakes: { ...s.stakes, [selection.id]: s.stakes[selection.id] ?? 0 },
        };
      });
    },

    removeSelection: (selectionId) => {
      set((s) => {
        const newStakes = { ...s.stakes };
        delete newStakes[selectionId];
        return {
          selections: s.selections.filter((sel) => sel.id !== selectionId),
          stakes: newStakes,
        };
      });
    },

    clearSlip: () => set({ selections: [], stakes: {}, globalStake: 0, lastBetResult: null }),

    setStake: (selectionId, stake) =>
      set((s) => ({
        stakes: { ...s.stakes, [selectionId]: Math.max(0, stake) },
      })),

    setGlobalStake: (stake) => set({ globalStake: Math.max(0, stake) }),

    toggleBetType: (type) => {
      set({ betType: type });

      // When switching to accumulator, remove selections from the same match
      if (type === 'accumulator') {
        const state = get();
        const seenMatchIds = new Set<string>();
        const filteredSelections: BetSelection[] = [];
        const newStakes: Record<string, number> = {};

        for (const sel of state.selections) {
          if (!seenMatchIds.has(sel.matchId)) {
            seenMatchIds.add(sel.matchId);
            filteredSelections.push(sel);
            newStakes[sel.id] = state.stakes[sel.id] ?? 0;
          }
        }

        set({ selections: filteredSelections, stakes: newStakes });
      }
    },

    placeBet: async () => {
      const state = get();
      const { isValid, totalStake, selections, betType } = state;

      if (!isValid() || totalStake() <= 0) {
        set({
          lastBetResult: { success: false, message: 'Invalid bet. Check your selections and stake.' },
        });
        return;
      }

      // Check authentication
      const userState = useUserStore.getState();
      if (!userState.isAuthenticated) {
        set({
          lastBetResult: { success: false, message: 'Please login to place a bet.' },
        });
        return;
      }

      const stakeAmount = totalStake();
      if (stakeAmount > userState.balance) {
        set({
          lastBetResult: { success: false, message: 'Insufficient balance. Please deposit funds.' },
        });
        return;
      }

      set({ isPlacingBet: true });

      try {
        // Calculate total odds and potential payout
        const totalOdds = betType === 'accumulator'
          ? selections.reduce((acc, sel) => acc * sel.currentOdds, 1)
          : Math.max(...selections.map((s) => s.currentOdds));

        const potentialWin = betType === 'accumulator'
          ? totalOdds * state.globalStake
          : selections.reduce((acc, sel) => acc + sel.currentOdds * (state.stakes[sel.id] ?? 0), 0);

        // Build bet selections payload
        const betSelections = selections.map((sel) => ({
          matchId: sel.matchId,
          matchName: sel.matchName,
          marketName: sel.marketName,
          outcomeName: sel.outcomeName,
          odds: sel.currentOdds,
        }));

        // POST to server — server handles balance deduction atomically
        const { data, error } = await apiFetch<{
          success: boolean;
          bet: ApiBet;
          newBalance: number;
        }>('/api/bets', {
          method: 'POST',
          body: JSON.stringify({
            betType: betType === 'accumulator' ? 'ACCUMULATOR' : 'SINGLE',
            selections: betSelections,
            totalStake: stakeAmount,
            totalOdds: Math.round(totalOdds * 100) / 100,
            potentialPayout: Math.round(potentialWin * 100) / 100,
          }),
        });

        if (error || !data?.success) {
          set({
            lastBetResult: {
              success: false,
              message: error || 'Failed to place bet. Please try again.',
            },
          });
          return;
        }

        // Update user balance from server response (server is source of truth)
        useUserStore.getState().updateBalance(data.newBalance);

        // Add the new bet to local history
        const newBet = mapApiBet(data.bet);
        set((s) => ({
          betHistory: [newBet, ...s.betHistory],
          lastBetResult: {
            success: true,
            message: `Bet placed! ₹${stakeAmount.toLocaleString('en-IN')} on ${selections.length} selection${selections.length > 1 ? 's' : ''}`,
          },
          selections: [],
          stakes: {},
          globalStake: 0,
        }));

        // Refresh user transactions in the background
        useUserStore.getState().refreshTransactions();
      } catch {
        set({
          lastBetResult: { success: false, message: 'Failed to place bet. Please try again.' },
        });
      } finally {
        set({ isPlacingBet: false });
      }
    },

    updateSelectionOdds: (selectionId, newOdds) =>
      set((s) => ({
        selections: s.selections.map((sel) =>
          sel.id === selectionId
            ? {
                ...sel,
                currentOdds: newOdds,
                oddsChanged:
                  newOdds > sel.oddsAtSelection
                    ? ('up' as const)
                    : newOdds < sel.oddsAtSelection
                      ? ('down' as const)
                      : null,
              }
            : sel
        ),
      })),

    suspendSelection: (selectionId) =>
      set((s) => ({
        selections: s.selections.map((sel) =>
          sel.id === selectionId ? { ...sel, suspended: true } : sel
        ),
      })),

    clearBetResult: () => set({ lastBetResult: null }),

    /** Load bet history from the API for the current user */
    loadBets: async () => {
      const userState = useUserStore.getState();
      if (!userState.isAuthenticated) {
        set({ betHistory: [] });
        return;
      }

      const { data } = await apiFetch<{ bets: ApiBet[] }>('/api/bets');
      if (data && Array.isArray(data.bets)) {
        const bets = data.bets.map(mapApiBet);
        set({ betHistory: bets });
      }
    },

    // Getters
    selectionCount: () => get().selections.length,

    totalOdds: () => {
      const { selections, betType } = get();
      if (selections.length === 0) return 0;

      if (betType === 'accumulator') {
        return selections.reduce((acc, sel) => acc * sel.currentOdds, 1);
      }

      // For singles, return the highest individual odds
      return Math.max(...selections.map((s) => s.currentOdds));
    },

    potentialWin: () => {
      const state = get();
      const { selections, betType } = state;

      if (selections.length === 0) return 0;

      if (betType === 'accumulator') {
        const totalOdds = selections.reduce((acc, sel) => acc * sel.currentOdds, 1);
        return totalOdds * state.globalStake;
      }

      // Singles: sum of each selection's potential return
      return selections.reduce((acc, sel) => {
        const stake = state.stakes[sel.id] ?? 0;
        return acc + sel.currentOdds * stake;
      }, 0);
    },

    isValid: () => {
      const state = get();
      const { selections, betType } = state;

      if (selections.length === 0) return false;

      // Check no selections are suspended
      if (selections.some((sel) => sel.suspended)) return false;

      if (betType === 'single') {
        // At least one selection must have a stake > 0
        return Object.values(state.stakes).some((s) => s > 0);
      }

      if (betType === 'accumulator') {
        return state.globalStake > 0;
      }

      return true;
    },

    totalStake: () => {
      const state = get();
      const { selections, betType } = state;

      if (betType === 'accumulator') return state.globalStake;

      return selections.reduce((acc, sel) => acc + (state.stakes[sel.id] ?? 0), 0);
    },
  }),
);
