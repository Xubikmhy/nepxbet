import { create } from 'zustand';

// ─── Odds Format ──────────────────────────────────────────────────────────────

export type OddsFormat = 'decimal' | 'fractional' | 'american' | 'hongkong';

// ─── Favorites localStorage key ──────────────────────────────────────────────

const FAVORITES_KEY = 'nepxbet_favorites';

// ─── Load favorites from localStorage ────────────────────────────────────────

function loadFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// ─── Save favorites to localStorage ──────────────────────────────────────────

function saveFavorites(favorites: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch {
    // Silently fail if localStorage is unavailable
  }
}

// ─── Preferences Store State ──────────────────────────────────────────────────

interface PreferencesState {
  oddsFormat: OddsFormat;
  language: string;
  theme: 'dark';
  favorites: string[];
  _favoritesInitialized: boolean;
}

// ─── Preferences Store Actions ────────────────────────────────────────────────

interface PreferencesActions {
  setOddsFormat: (format: OddsFormat) => void;
  setLanguage: (language: string) => void;
  setTheme: (theme: 'dark') => void;
  formatOdds: (decimalOdds: number) => string;
  toggleFavorite: (matchId: string) => void;
  isFavorite: (matchId: string) => boolean;
  initFavorites: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const usePreferencesStore = create<PreferencesState & PreferencesActions>()((set, get) => ({
  // State
  oddsFormat: 'decimal',
  language: 'en',
  theme: 'dark',
  favorites: [],
  _favoritesInitialized: false,

  // Actions
  setOddsFormat: (format) => set({ oddsFormat: format }),
  setLanguage: (language) => set({ language }),
  setTheme: (theme) => set({ theme }),

  // Initialize favorites from localStorage (call on mount)
  initFavorites: () => {
    if (get()._favoritesInitialized) return;
    const stored = loadFavorites();
    set({ favorites: stored, _favoritesInitialized: true });
  },

  // Toggle a match favorite
  toggleFavorite: (matchId) => {
    const current = get().favorites;
    const isFav = current.includes(matchId);
    const next = isFav
      ? current.filter((id) => id !== matchId)
      : [...current, matchId];
    set({ favorites: next });
    saveFavorites(next);
  },

  // Check if a match is favorited
  isFavorite: (matchId) => {
    return get().favorites.includes(matchId);
  },

  // Utility: format decimal odds to the selected format
  formatOdds: (decimalOdds) => {
    const format = get().oddsFormat;

    switch (format) {
      case 'decimal':
        return decimalOdds.toFixed(2);

      case 'fractional': {
        // Convert decimal to fractional
        const fraction = decimalToFraction(decimalOdds);
        return `${fraction.num}/${fraction.den}`;
      }

      case 'american': {
        if (decimalOdds >= 2.0) {
          return `+${Math.round((decimalOdds - 1) * 100)}`;
        } else {
          return `${Math.round(-100 / (decimalOdds - 1))}`;
        }
      }

      case 'hongkong':
        return (decimalOdds - 1).toFixed(2);

      default:
        return decimalOdds.toFixed(2);
    }
  },
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  a = Math.round(a * 100);
  b = Math.round(b * 100);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

function decimalToFraction(decimal: number): { num: number; den: number } {
  // Work with odds minus 1 for betting fractions (e.g., 3.0 -> 2/1)
  const value = decimal - 1;
  if (value <= 0) return { num: 0, den: 1 };

  // Simple fractional approximation
  const rounded = Math.round(value * 100) / 100;
  const fractional = rounded;
  const tolerance = 0.01;

  let bestNum = 1;
  let bestDen = 1;
  let bestError = Math.abs(fractional - 1);

  for (let den = 1; den <= 100; den++) {
    const num = Math.round(fractional * den);
    const error = Math.abs(fractional - num / den);
    if (error < bestError) {
      bestError = error;
      bestNum = num;
      bestDen = den;
      if (error < tolerance) break;
    }
  }

  const divisor = gcd(bestNum, bestDen);
  return {
    num: bestNum / (divisor / 100),
    den: bestDen / (divisor / 100),
  };
}
