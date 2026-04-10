import { create } from 'zustand';
import type { Match, Score, Outcome, LiveMatchData } from '@/types';

// ─── Match Store State ────────────────────────────────────────────────────────

interface MatchState {
  matches: Record<string, Match>;
  liveMatchIds: string[];
  featuredMatchIds: string[];
}

// ─── Match Store Actions ──────────────────────────────────────────────────────

interface MatchActions {
  setMatches: (matches: Match[]) => void;
  loadMatches: (matches: Match[]) => void;
  addMatches: (matches: Match[]) => void;
  updateScore: (matchId: string, score: Partial<Score>) => void;
  updateOdds: (matchId: string, marketId: string, outcomeId: string, newOdds: number) => void;
  suspendMarket: (matchId: string, marketId: string) => void;
  removeMatch: (matchId: string) => void;
  getMatch: (matchId: string) => Match | undefined;
  getLiveMatches: () => Match[];
  getFeaturedMatches: () => Match[];
  getMatchesBySport: (sportId: string) => Match[];
  getMatchesByLeague: (leagueId: string) => Match[];
  updateLiveData: (matchId: string, liveData: Partial<LiveMatchData>) => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useMatchStore = create<MatchState & MatchActions>()((set, get) => ({
  // State
  matches: {},
  liveMatchIds: [],
  featuredMatchIds: [],

  // Actions
  setMatches: (matches) => {
    const matchMap: Record<string, Match> = {};
    const liveIds: string[] = [];
    const featuredIds: string[] = [];

    for (const match of matches) {
      matchMap[match.id] = match;
      if (match.status === 'live') liveIds.push(match.id);
      if (match.featured) featuredIds.push(match.id);
    }

    set({
      matches: matchMap,
      liveMatchIds: liveIds,
      featuredMatchIds: featuredIds,
    });
  },

  loadMatches: (matches) => { get().setMatches(matches); },

  addMatches: (matches) =>
    set((s) => {
      const matchMap = { ...s.matches };
      const liveIds = [...s.liveMatchIds];
      const featuredIds = [...s.featuredMatchIds];

      for (const match of matches) {
        matchMap[match.id] = match;

        if (match.status === 'live' && !liveIds.includes(match.id)) {
          liveIds.push(match.id);
        } else if (match.status !== 'live') {
          const idx = liveIds.indexOf(match.id);
          if (idx > -1) liveIds.splice(idx, 1);
        }

        if (match.featured && !featuredIds.includes(match.id)) {
          featuredIds.push(match.id);
        }
      }

      return {
        matches: matchMap,
        liveMatchIds: liveIds,
        featuredMatchIds: featuredIds,
      };
    }),

  updateScore: (matchId, score) =>
    set((s) => {
      const match = s.matches[matchId];
      if (!match) return s;

      return {
        matches: {
          ...s.matches,
          [matchId]: {
            ...match,
            score: { ...match.score, ...score },
          },
        },
      };
    }),

  updateOdds: (matchId, marketId, outcomeId, newOdds) =>
    set((s) => {
      const match = s.matches[matchId];
      if (!match) return s;

      const updatedMarkets = match.markets.map((market) => {
        if (market.id !== marketId) return market;

        const updatedOutcomes: Outcome[] = market.outcomes.map((outcome) =>
          outcome.id === outcomeId ? { ...outcome, odds: newOdds } : outcome
        );

        return { ...market, outcomes: updatedOutcomes };
      });

      return {
        matches: {
          ...s.matches,
          [matchId]: {
            ...match,
            markets: updatedMarkets,
          },
        },
      };
    }),

  suspendMarket: (matchId, marketId) =>
    set((s) => {
      const match = s.matches[matchId];
      if (!match) return s;

      const updatedMarkets = match.markets.map((market) =>
        market.id === marketId ? { ...market, suspended: true } : market
      );

      return {
        matches: {
          ...s.matches,
          [matchId]: { ...match, markets: updatedMarkets },
        },
      };
    }),

  removeMatch: (matchId) =>
    set((s) => {
      const matchMap = { ...s.matches };
      delete matchMap[matchId];

      return {
        matches: matchMap,
        liveMatchIds: s.liveMatchIds.filter((id) => id !== matchId),
        featuredMatchIds: s.featuredMatchIds.filter((id) => id !== matchId),
      };
    }),

  // Getters
  getMatch: (matchId) => get().matches[matchId],

  getLiveMatches: () => {
    const state = get();
    return state.liveMatchIds
      .map((id) => state.matches[id])
      .filter(Boolean) as Match[];
  },

  getFeaturedMatches: () => {
    const state = get();
    return state.featuredMatchIds
      .map((id) => state.matches[id])
      .filter(Boolean) as Match[];
  },

  getMatchesBySport: (sportId) => {
    const state = get();
    return Object.values(state.matches).filter((m) => m.sportId === sportId);
  },

  getMatchesByLeague: (leagueId) => {
    const state = get();
    return Object.values(state.matches).filter((m) => m.leagueId === leagueId);
  },

  updateLiveData: (matchId, liveData) =>
    set((s) => {
      const match = s.matches[matchId];
      if (!match || !match.liveData) return s;

      return {
        matches: {
          ...s.matches,
          [matchId]: {
            ...match,
            liveData: { ...match.liveData, ...liveData },
          },
        },
      };
    }),
}));
