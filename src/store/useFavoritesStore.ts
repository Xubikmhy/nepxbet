import { create } from 'zustand';

// ─── localStorage key ──────────────────────────────────────────────────────────

const STORAGE_KEY = 'nepxbet_favorites';

// ─── Persisted shape ───────────────────────────────────────────────────────────

interface StoredFavorites {
  matchIds: string[];
  sportIds: string[];
}

function loadFromStorage(): StoredFavorites {
  if (typeof window === 'undefined') {
    return { matchIds: [], sportIds: [] };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { matchIds: [], sportIds: [] };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      return {
        matchIds: Array.isArray(obj.matchIds) ? obj.matchIds : [],
        sportIds: Array.isArray(obj.sportIds) ? obj.sportIds : [],
      };
    }
    return { matchIds: [], sportIds: [] };
  } catch {
    return { matchIds: [], sportIds: [] };
  }
}

function saveToStorage(data: StoredFavorites): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage unavailable
  }
}

// ─── Store State ───────────────────────────────────────────────────────────────

interface FavoritesState {
  favoriteMatchIds: Set<string>;
  favoriteSportIds: Set<string>;
  _hydrated: boolean;
}

// ─── Store Actions ─────────────────────────────────────────────────────────────

interface FavoritesActions {
  toggleFavoriteMatch: (matchId: string) => void;
  toggleFavoriteSport: (sportId: string) => void;
  isFavoriteMatch: (matchId: string) => boolean;
  isFavoriteSport: (sportId: string) => boolean;
  hydrate: () => void;
}

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useFavoritesStore = create<FavoritesState & FavoritesActions>()((set, get) => ({
  // State
  favoriteMatchIds: new Set<string>(),
  favoriteSportIds: new Set<string>(),
  _hydrated: false,

  // Actions
  toggleFavoriteMatch: (matchId) => {
    const current = get().favoriteMatchIds;
    const next = new Set(current);
    if (next.has(matchId)) {
      next.delete(matchId);
    } else {
      next.add(matchId);
    }
    set({ favoriteMatchIds: next });
    saveToStorage({
      matchIds: [...next],
      sportIds: [...get().favoriteSportIds],
    });
  },

  toggleFavoriteSport: (sportId) => {
    const current = get().favoriteSportIds;
    const next = new Set(current);
    if (next.has(sportId)) {
      next.delete(sportId);
    } else {
      next.add(sportId);
    }
    set({ favoriteSportIds: next });
    saveToStorage({
      matchIds: [...get().favoriteMatchIds],
      sportIds: [...next],
    });
  },

  isFavoriteMatch: (matchId) => {
    return get().favoriteMatchIds.has(matchId);
  },

  isFavoriteSport: (sportId) => {
    return get().favoriteSportIds.has(sportId);
  },

  hydrate: () => {
    if (get()._hydrated) return;
    const stored = loadFromStorage();
    set({
      favoriteMatchIds: new Set(stored.matchIds),
      favoriteSportIds: new Set(stored.sportIds),
      _hydrated: true,
    });
  },
}));
