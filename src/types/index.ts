// ─── Sport & Match Types ───────────────────────────────────────────────────────

export enum SportId {
  Football = "football",
  Cricket = "cricket",
  Basketball = "basketball",
  Tennis = "tennis",
  Hockey = "hockey",
  Volleyball = "volleyball",
  Darts = "darts",
  Baseball = "baseball",
  Boxing = "boxing",
  MMA = "mma",
  Esports = "esports",
  Rugby = "rugby",
  FieldHockey = "field-hockey",
  Golf = "golf",
  Snooker = "snooker",
  Cycling = "cycling",
  Virtuals = "virtuals",
}

export type MatchStatus = "upcoming" | "live" | "finished" | "suspended";

export type MarketType =
  | "1x2"
  | "h2h"
  | "over_under"
  | "handicap"
  | "correct_score"
  | "both_score"
  | "double_chance";

export type BetType = "single" | "accumulator" | "system";

export type Currency = "INR";

// ─── Entity Types ─────────────────────────────────────────────────────────────

export interface Team {
  id: string;
  name: string;
  shortName: string;
  countryCode?: string;
}

export interface Score {
  home: number;
  away: number;
  homeHT?: number;
  awayHT?: number;
  homeSets?: number;
  awaySets?: number;
}

export interface LiveMatchData {
  minute?: number;
  period: string;
  isStoppage?: boolean;
  servingTeam?: "home" | "away";
  stats?: Record<string, { home: number; away: number }>;
}

export interface Outcome {
  id: string;
  label: string;
  shortLabel: string;
  odds: number;
  suspended: boolean;
  handicapValue?: number;
}

export interface Market {
  id: string;
  name: string;
  displayName: string;
  type: MarketType;
  suspended: boolean;
  outcomes: Outcome[];
  displayOrder: number;
}

export interface Match {
  id: string;
  sportId: SportId;
  leagueId: string;
  leagueName: string;
  countryCode: string;
  homeTeam: Team;
  awayTeam: Team;
  status: MatchStatus;
  startTime: string; // ISO 8601
  score: Score;
  liveData?: LiveMatchData;
  markets: Market[];
  marketCount: number;
  streamAvailable: boolean;
  featured: boolean;
}

// ─── Bet Types ────────────────────────────────────────────────────────────────

export interface BetSelection {
  id: string;
  matchId: string;
  matchName: string;
  marketName: string;
  outcomeName: string;
  oddsAtSelection: number;
  currentOdds: number;
  oddsChanged: "up" | "down" | null;
  timestamp: number;
  suspended: boolean;
}

// ─── Casino Types ─────────────────────────────────────────────────────────────

export interface CasinoGame {
  id: string;
  name: string;
  provider: string;
  category: "slots" | "live" | "table" | "instant-win" | "crash";
  thumbnail: string;
  badge?: string;
  isLive?: boolean;
  isHot?: boolean;
  isNew?: boolean;
  rtp?: number;
}

// ─── UI Category Types ────────────────────────────────────────────────────────

export interface SportCategory {
  id: SportId;
  name: string;
  slug: string;
  icon: string;
  matchCount: number;
}

// ─── Promo Types ──────────────────────────────────────────────────────────────

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  gradient: string;
  image?: string;
}

// ─── User Types ───────────────────────────────────────────────────────────────

export type UserRole = "SUPERADMIN" | "AGENT" | "PLAYER";

export interface User {
  id: string;
  username: string;
  balance: number;
  currency: Currency;
  avatar?: string;
  isLoggedIn: boolean;
  role?: UserRole;
}

// ─── RBAC Types ──────────────────────────────────────────────────────────────

export interface TopUpRequest {
  id: string;
  playerId: string;
  playerName: string;
  agentId: string;
  amount: number;
  method: string;
  screenshotDataUrl: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  processedAt?: string;
  note?: string;
}

// ─── Match Filter Types ──────────────────────────────────────────────────────

export type MatchFilter = "all" | "live" | "popular" | "high-odds";

// ─── App Store Types ──────────────────────────────────────────────────────────

export interface BetSlipState {
  selections: BetSelection[];
  betType: BetType;
  stakePerSelection: number;
  totalStake: number;
  totalReturns: number;
  isOpen: boolean;
}

export type ActiveTab = "sports" | "live" | "favorites" | "casino" | "promotions" | "my-bets" | "admin" | "agent";
