// ─── Match Detail Mock Data — 20 Market Groups ─────────────────────────────────

export interface DetailOutcome {
  id: string;
  label: string;
  description: string;
  odds: number;
}

export interface DetailMarket {
  id: string;
  label: string;
  category: 'main' | 'goals' | 'halves' | 'corners' | 'cards' | 'players';
  defaultOpen: boolean;
  outcomes: DetailOutcome[];
}

export interface DetailMatchData {
  matchId: string;
  homeTeam: { name: string; shortName: string };
  awayTeam: { name: string; shortName: string };
  league: string;
  countryCode: string;
  datetime: string;
  venue: string;
  status: 'PRE_MATCH' | 'LIVE';
  score: { home: number; away: number };
  liveMinute?: number;
}

// ─── Main Match Data ──────────────────────────────────────────────────────────

export const detailMatch: DetailMatchData = {
  matchId: 'match-detail-001',
  homeTeam: { name: 'Arsenal', shortName: 'ARS' },
  awayTeam: { name: 'Chelsea', shortName: 'CHE' },
  league: 'English Premier League',
  countryCode: 'GB',
  datetime: '2025-04-15T20:00:00Z',
  venue: 'Emirates Stadium, London',
  status: 'PRE_MATCH',
  score: { home: 0, away: 0 },
};

export const detailMatchLive: DetailMatchData = {
  matchId: 'match-detail-002',
  homeTeam: { name: 'Manchester City', shortName: 'MCI' },
  awayTeam: { name: 'Liverpool', shortName: 'LIV' },
  league: 'English Premier League',
  countryCode: 'GB',
  datetime: '2025-04-15T17:30:00Z',
  venue: 'Etihad Stadium, Manchester',
  status: 'LIVE',
  score: { home: 2, away: 1 },
  liveMinute: 67,
};

// ─── All 20 Market Groups ──────────────────────────────────────────────────────

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

export const allDetailMarkets: DetailMarket[] = [
  // GROUP 1 — Match Result
  {
    id: 'match-result',
    label: 'Match Result',
    category: 'main',
    defaultOpen: true,
    outcomes: [
      { id: uid(), label: '1', description: 'Arsenal', odds: 2.10 },
      { id: uid(), label: 'X', description: 'Draw', odds: 3.40 },
      { id: uid(), label: '2', description: 'Chelsea', odds: 3.15 },
    ],
  },

  // GROUP 2 — Double Chance
  {
    id: 'double-chance',
    label: 'Double Chance',
    category: 'main',
    defaultOpen: true,
    outcomes: [
      { id: uid(), label: '1X', description: 'Arsenal or Draw', odds: 1.28 },
      { id: uid(), label: '12', description: 'Arsenal or Chelsea', odds: 1.35 },
      { id: uid(), label: 'X2', description: 'Draw or Chelsea', odds: 1.62 },
    ],
  },

  // GROUP 3 — Both Teams to Score
  {
    id: 'btts',
    label: 'Both Teams to Score',
    category: 'main',
    defaultOpen: true,
    outcomes: [
      { id: uid(), label: 'Yes', description: 'Both Score', odds: 1.72 },
      { id: uid(), label: 'No', description: 'Not Both', odds: 2.05 },
    ],
  },

  // GROUP 4 — Total Goals (Over/Under)
  {
    id: 'total-goals',
    label: 'Total Goals',
    category: 'goals',
    defaultOpen: true,
    outcomes: [
      { id: uid(), label: 'Over 0.5', description: 'Over 0.5', odds: 1.05 },
      { id: uid(), label: 'Under 0.5', description: 'Under 0.5', odds: 12.00 },
      { id: uid(), label: 'Over 1.5', description: 'Over 1.5', odds: 1.30 },
      { id: uid(), label: 'Under 1.5', description: 'Under 1.5', odds: 3.50 },
      { id: uid(), label: 'Over 2.5', description: 'Over 2.5', odds: 1.85 },
      { id: uid(), label: 'Under 2.5', description: 'Under 2.5', odds: 1.95 },
      { id: uid(), label: 'Over 3.5', description: 'Over 3.5', odds: 2.80 },
      { id: uid(), label: 'Under 3.5', description: 'Under 3.5', odds: 1.40 },
      { id: uid(), label: 'Over 4.5', description: 'Over 4.5', odds: 4.50 },
      { id: uid(), label: 'Under 4.5', description: 'Under 4.5', odds: 1.18 },
    ],
  },

  // GROUP 5 — Asian Handicap
  {
    id: 'asian-handicap',
    label: 'Asian Handicap',
    category: 'main',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Home -1.5', description: 'Arsenal -1.5', odds: 3.40 },
      { id: uid(), label: 'Away +1.5', description: 'Chelsea +1.5', odds: 1.30 },
      { id: uid(), label: 'Home -1.0', description: 'Arsenal -1.0', odds: 2.80 },
      { id: uid(), label: 'Away +1.0', description: 'Chelsea +1.0', odds: 1.40 },
      { id: uid(), label: 'Home -0.5', description: 'Arsenal -0.5', odds: 1.90 },
      { id: uid(), label: 'Away +0.5', description: 'Chelsea +0.5', odds: 1.90 },
      { id: uid(), label: 'Home +0.5', description: 'Arsenal +0.5', odds: 1.35 },
      { id: uid(), label: 'Away -0.5', description: 'Chelsea -0.5', odds: 2.85 },
    ],
  },

  // GROUP 6 — Draw No Bet
  {
    id: 'draw-no-bet',
    label: 'Draw No Bet',
    category: 'main',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Home', description: 'Arsenal (DNB)', odds: 1.45 },
      { id: uid(), label: 'Away', description: 'Chelsea (DNB)', odds: 2.50 },
    ],
  },

  // GROUP 7 — Correct Score
  {
    id: 'correct-score',
    label: 'Correct Score',
    category: 'main',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: '1-0', description: 'Arsenal 1-0', odds: 6.50 },
      { id: uid(), label: '2-0', description: 'Arsenal 2-0', odds: 8.00 },
      { id: uid(), label: '2-1', description: 'Arsenal 2-1', odds: 9.00 },
      { id: uid(), label: '3-0', description: 'Arsenal 3-0', odds: 15.00 },
      { id: uid(), label: '3-1', description: 'Arsenal 3-1', odds: 18.00 },
      { id: uid(), label: '3-2', description: 'Arsenal 3-2', odds: 25.00 },
      { id: uid(), label: '0-0', description: '0-0 Draw', odds: 10.00 },
      { id: uid(), label: '0-1', description: 'Chelsea 0-1', odds: 8.50 },
      { id: uid(), label: '0-2', description: 'Chelsea 0-2', odds: 12.00 },
      { id: uid(), label: '1-1', description: '1-1 Draw', odds: 7.00 },
      { id: uid(), label: '1-2', description: 'Chelsea 1-2', odds: 11.00 },
      { id: uid(), label: '2-2', description: '2-2 Draw', odds: 13.00 },
      { id: uid(), label: 'Other Home', description: 'Other Home Win', odds: 22.00 },
      { id: uid(), label: 'Other Draw', description: 'Other Draw', odds: 35.00 },
      { id: uid(), label: 'Other Away', description: 'Other Away Win', odds: 28.00 },
    ],
  },

  // GROUP 8 — Half-Time Result
  {
    id: 'ht-result',
    label: 'Half-Time Result',
    category: 'halves',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: '1', description: 'Arsenal HT', odds: 2.50 },
      { id: uid(), label: 'X', description: 'Draw HT', odds: 2.20 },
      { id: uid(), label: '2', description: 'Chelsea HT', odds: 3.60 },
    ],
  },

  // GROUP 9 — Half-Time / Full-Time
  {
    id: 'ht-ft',
    label: 'Half-Time / Full-Time',
    category: 'halves',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: '1/1', description: 'Arsenal/Arsenal', odds: 3.20 },
      { id: uid(), label: '1/X', description: 'Arsenal/Draw', odds: 15.00 },
      { id: uid(), label: '1/2', description: 'Arsenal/Chelsea', odds: 35.00 },
      { id: uid(), label: 'X/1', description: 'Draw/Arsenal', odds: 4.80 },
      { id: uid(), label: 'X/X', description: 'Draw/Draw', odds: 4.50 },
      { id: uid(), label: 'X/2', description: 'Draw/Chelsea', odds: 7.50 },
      { id: uid(), label: '2/1', description: 'Chelsea/Arsenal', odds: 30.00 },
      { id: uid(), label: '2/X', description: 'Chelsea/Draw', odds: 14.00 },
      { id: uid(), label: '2/2', description: 'Chelsea/Chelsea', odds: 5.00 },
    ],
  },

  // GROUP 10 — 1st Half Total Goals
  {
    id: 'ht-total-goals',
    label: '1st Half — Total Goals',
    category: 'halves',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Over 0.5', description: '1H Over 0.5', odds: 1.55 },
      { id: uid(), label: 'Under 0.5', description: '1H Under 0.5', odds: 2.40 },
      { id: uid(), label: 'Over 1.5', description: '1H Over 1.5', odds: 2.60 },
      { id: uid(), label: 'Under 1.5', description: '1H Under 1.5', odds: 1.45 },
      { id: uid(), label: 'Over 2.5', description: '1H Over 2.5', odds: 5.50 },
      { id: uid(), label: 'Under 2.5', description: '1H Under 2.5', odds: 1.14 },
    ],
  },

  // GROUP 11 — 1st Half Both Teams to Score
  {
    id: 'ht-btts',
    label: '1st Half — Both Teams to Score',
    category: 'halves',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Yes', description: '1H BTTS Yes', odds: 2.65 },
      { id: uid(), label: 'No', description: '1H BTTS No', odds: 1.48 },
    ],
  },

  // GROUP 12 — Corners Total
  {
    id: 'corners-total',
    label: 'Corners — Total',
    category: 'corners',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Over 8.5', description: 'Corners Over 8.5', odds: 1.75 },
      { id: uid(), label: 'Under 8.5', description: 'Corners Under 8.5', odds: 2.05 },
      { id: uid(), label: 'Over 9.5', description: 'Corners Over 9.5', odds: 1.55 },
      { id: uid(), label: 'Under 9.5', description: 'Corners Under 9.5', odds: 2.40 },
      { id: uid(), label: 'Over 10.5', description: 'Corners Over 10.5', odds: 1.35 },
      { id: uid(), label: 'Under 10.5', description: 'Corners Under 10.5', odds: 3.10 },
      { id: uid(), label: 'Over 11.5', description: 'Corners Over 11.5', odds: 1.22 },
      { id: uid(), label: 'Under 11.5', description: 'Corners Under 11.5', odds: 3.90 },
    ],
  },

  // GROUP 13 — Corners 1X2
  {
    id: 'corners-1x2',
    label: 'Corners — Match Result',
    category: 'corners',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Home', description: 'Arsenal Corners', odds: 1.80 },
      { id: uid(), label: 'Draw', description: 'Corners Draw', odds: 3.20 },
      { id: uid(), label: 'Away', description: 'Chelsea Corners', odds: 3.90 },
    ],
  },

  // GROUP 14 — Cards Total
  {
    id: 'cards-total',
    label: 'Cards — Total',
    category: 'cards',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Over 2.5', description: 'Cards Over 2.5', odds: 1.90 },
      { id: uid(), label: 'Under 2.5', description: 'Cards Under 2.5', odds: 1.85 },
      { id: uid(), label: 'Over 3.5', description: 'Cards Over 3.5', odds: 2.65 },
      { id: uid(), label: 'Under 3.5', description: 'Cards Under 3.5', odds: 1.45 },
      { id: uid(), label: 'Over 4.5', description: 'Cards Over 4.5', odds: 3.80 },
      { id: uid(), label: 'Under 4.5', description: 'Cards Under 4.5', odds: 1.25 },
      { id: uid(), label: 'Over 5.5', description: 'Cards Over 5.5', odds: 5.00 },
      { id: uid(), label: 'Under 5.5', description: 'Cards Under 5.5', odds: 1.14 },
    ],
  },

  // GROUP 15 — Player to Score Anytime
  {
    id: 'player-anytime',
    label: 'Player to Score Anytime',
    category: 'players',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Saka', description: 'Bukayo Saka', odds: 3.20 },
      { id: uid(), label: 'Havertz', description: 'Kai Havertz', odds: 3.80 },
      { id: uid(), label: 'Ødegaard', description: 'Martin Ødegaard', odds: 4.50 },
      { id: uid(), label: 'Jesus', description: 'Gabriel Jesus', odds: 4.80 },
      { id: uid(), label: 'Martinelli', description: 'Gabriel Martinelli', odds: 5.00 },
      { id: uid(), label: 'Rice', description: 'Declan Rice', odds: 7.00 },
      { id: uid(), label: 'Palmer', description: 'Cole Palmer', odds: 3.50 },
      { id: uid(), label: 'Jackson', description: 'Nicolas Jackson', odds: 4.20 },
      { id: uid(), label: 'Nkunku', description: 'Christopher Nkunku', odds: 4.60 },
      { id: uid(), label: 'Madueke', description: 'Noni Madueke', odds: 5.50 },
      { id: uid(), label: 'Sterling', description: 'Raheem Sterling', odds: 6.00 },
      { id: uid(), label: 'Fernandez', description: 'Enzo Fernandez', odds: 8.00 },
    ],
  },

  // GROUP 16 — Player to Score First
  {
    id: 'player-first',
    label: 'Player to Score First',
    category: 'players',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Saka', description: 'Bukayo Saka', odds: 7.50 },
      { id: uid(), label: 'Havertz', description: 'Kai Havertz', odds: 9.00 },
      { id: uid(), label: 'Ødegaard', description: 'Martin Ødegaard', odds: 12.00 },
      { id: uid(), label: 'Jesus', description: 'Gabriel Jesus', odds: 13.00 },
      { id: uid(), label: 'Martinelli', description: 'Gabriel Martinelli', odds: 14.00 },
      { id: uid(), label: 'Palmer', description: 'Cole Palmer', odds: 8.50 },
      { id: uid(), label: 'Jackson', description: 'Nicolas Jackson', odds: 10.00 },
      { id: uid(), label: 'Nkunku', description: 'Christopher Nkunku', odds: 11.00 },
    ],
  },

  // GROUP 17 — Player to Score Last
  {
    id: 'player-last',
    label: 'Player to Score Last',
    category: 'players',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Saka', description: 'Bukayo Saka', odds: 8.00 },
      { id: uid(), label: 'Havertz', description: 'Kai Havertz', odds: 9.50 },
      { id: uid(), label: 'Ødegaard', description: 'Martin Ødegaard', odds: 13.00 },
      { id: uid(), label: 'Jesus', description: 'Gabriel Jesus', odds: 14.00 },
      { id: uid(), label: 'Palmer', description: 'Cole Palmer', odds: 9.00 },
      { id: uid(), label: 'Jackson', description: 'Nicolas Jackson', odds: 11.00 },
    ],
  },

  // GROUP 18 — Win to Nil
  {
    id: 'win-to-nil',
    label: 'Win to Nil',
    category: 'main',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Home', description: 'Arsenal Win to Nil', odds: 3.60 },
      { id: uid(), label: 'Away', description: 'Chelsea Win to Nil', odds: 6.00 },
    ],
  },

  // GROUP 19 — Both Teams Score & Result
  {
    id: 'btts-result',
    label: 'Both Teams Score & Result',
    category: 'main',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Yes & 1', description: 'BTTS + Arsenal', odds: 4.20 },
      { id: uid(), label: 'Yes & X', description: 'BTTS + Draw', odds: 4.80 },
      { id: uid(), label: 'Yes & 2', description: 'BTTS + Chelsea', odds: 7.00 },
      { id: uid(), label: 'No & 1', description: 'No BTTS + Arsenal', odds: 3.40 },
      { id: uid(), label: 'No & X', description: 'No BTTS + Draw', odds: 5.50 },
      { id: uid(), label: 'No & 2', description: 'No BTTS + Chelsea', odds: 8.50 },
    ],
  },

  // GROUP 20 — Winning Margin
  {
    id: 'winning-margin',
    label: 'Winning Margin',
    category: 'main',
    defaultOpen: false,
    outcomes: [
      { id: uid(), label: 'Home by 1', description: 'Arsenal by 1', odds: 4.20 },
      { id: uid(), label: 'Home by 2', description: 'Arsenal by 2', odds: 6.00 },
      { id: uid(), label: 'Home by 3+', description: 'Arsenal by 3+', odds: 9.00 },
      { id: uid(), label: 'Draw', description: 'Draw', odds: 3.40 },
      { id: uid(), label: 'Away by 1', description: 'Chelsea by 1', odds: 5.50 },
      { id: uid(), label: 'Away by 2', description: 'Chelsea by 2', odds: 10.00 },
      { id: uid(), label: 'Away by 3+', description: 'Chelsea by 3+', odds: 18.00 },
    ],
  },
];

// ─── Category Tab Definitions ──────────────────────────────────────────────────

export const marketTabs = [
  { id: 'all', label: 'All Markets' },
  { id: 'main', label: 'Main' },
  { id: 'goals', label: 'Goals' },
  { id: 'halves', label: 'Halves' },
  { id: 'corners', label: 'Corners' },
  { id: 'cards', label: 'Cards' },
  { id: 'players', label: 'Players' },
] as const;

export type MarketTab = typeof marketTabs[number]['id'];

// ─── Determine columns per market ─────────────────────────────────────────────

export function getMarketColumns(marketId: string): number {
  if (['match-result', 'double-chance', 'ht-result', 'corners-1x2'].includes(marketId)) return 3;
  if (['btts', 'draw-no-bet', 'win-to-nil', 'ht-btts'].includes(marketId)) return 2;
  if (['total-goals', 'asian-handicap', 'ht-total-goals', 'corners-total', 'cards-total'].includes(marketId)) return 2;
  if (['correct-score', 'ht-ft', 'btts-result', 'winning-margin'].includes(marketId)) return 3;
  return 2;
}

// ─── Is this a paired market (Over/Under, Handicap)? ───────────────────────────

export function isPairedMarket(marketId: string): boolean {
  return ['total-goals', 'asian-handicap', 'ht-total-goals', 'corners-total', 'cards-total'].includes(marketId);
}

// ─── Is this a player market (list layout)? ───────────────────────────────────

export function isPlayerMarket(marketId: string): boolean {
  return ['player-anytime', 'player-first', 'player-last'].includes(marketId);
}
