import { create } from 'zustand';
import type { BetSelection, BetType } from '@/types';

// ─── Betting Store State ──────────────────────────────────────────────────────

interface BettingState {
  selections: BetSelection[];
  betType: BetType;
  stakes: Record<string, number>;
  globalStake: number;
  isPlacingBet: boolean;
  lastBetResult: { success: boolean; message: string } | null;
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

      set({ isPlacingBet: true });

      try {
        const payload = {
          betType,
          selections: selections.map((sel) => ({
            selectionId: sel.id,
            matchId: sel.matchId,
            odds: sel.currentOdds,
            stake: betType === 'accumulator' ? state.globalStake : (state.stakes[sel.id] ?? 0),
          })),
          totalStake: totalStake(),
        };

        const res = await fetch('/api/bets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          set({
            lastBetResult: { success: true, message: data.message ?? 'Bet placed successfully!' },
            selections: [],
            stakes: {},
            globalStake: 0,
          });
        } else {
          set({
            lastBetResult: {
              success: false,
              message: data.message ?? 'Failed to place bet. Please try again.',
            },
          });
        }
      } catch {
        set({
          lastBetResult: { success: false, message: 'Network error. Please try again.' },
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
  })
);
