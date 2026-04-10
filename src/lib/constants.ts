// ─── Layout Constants ─────────────────────────────────────────────────────────

export const HEADER_HEIGHT = 48;
export const SPORTS_NAV_HEIGHT = 40;
export const BOTTOM_NAV_HEIGHT = 56;
export const BETSLIP_HANDLE = 4;

// ─── Component Dimensions ─────────────────────────────────────────────────────

export const MATCH_CARD_MIN_HEIGHT = 116;
export const ODDS_BTN_HEIGHT = 40;
export const TOUCH_TARGET_MIN = 44;

// ─── Border Radius ────────────────────────────────────────────────────────────

export const BORDER_RADIUS = {
  sm: 4,
  md: 6,
  lg: 10,
  xl: 14,
  pill: 999,
} as const;

// ─── Betting Constants ────────────────────────────────────────────────────────

export const QUICK_STAKE_AMOUNTS: number[] = [100, 500, 1000, 2500, 5000];

export const MIN_STAKE = 50;
export const MAX_STAKE = 500000;
export const MAX_BETSLIP_SELECTIONS = 20;
export const MAX_ACCUMULATOR_ODDS = 1000;
export const ODDS_CHANGE_THRESHOLD = 0.05; // 5% change triggers flash

// ─── Sports Categories ────────────────────────────────────────────────────────

import { SportId, type SportCategory } from "@/types";

export const SPORTS_CATEGORIES: SportCategory[] = [
  { id: SportId.Football, name: "Football", slug: "football", icon: "CircleDot", matchCount: 152 },
  { id: SportId.Cricket, name: "Cricket", slug: "cricket", icon: "Bat", matchCount: 48 },
  { id: SportId.Basketball, name: "Basketball", slug: "basketball", icon: "Basketball", matchCount: 67 },
  { id: SportId.Tennis, name: "Tennis", slug: "tennis", icon: "Trophy", matchCount: 35 },
  { id: SportId.Hockey, name: "Hockey", slug: "hockey", icon: "Zap", matchCount: 22 },
  { id: SportId.Volleyball, name: "Volleyball", slug: "volleyball", icon: "Volleyball", matchCount: 18 },
  { id: SportId.Esports, name: "Esports", slug: "esports", icon: "Gamepad2", matchCount: 41 },
  { id: SportId.Baseball, name: "Baseball", slug: "baseball", icon: "Diamond", matchCount: 12 },
  { id: SportId.Boxing, name: "Boxing", slug: "boxing", icon: "Swords", matchCount: 8 },
  { id: SportId.MMA, name: "MMA", slug: "mma", icon: "Swords", matchCount: 6 },
  { id: SportId.Rugby, name: "Rugby", slug: "rugby", icon: "Shield", matchCount: 14 },
  { id: SportId.Golf, name: "Golf", slug: "golf", icon: "Target", matchCount: 4 },
  { id: SportId.Darts, name: "Darts", slug: "darts", icon: "Target", matchCount: 9 },
  { id: SportId.Cycling, name: "Cycling", slug: "cycling", icon: "Bike", matchCount: 3 },
  { id: SportId.Virtuals, name: "Virtuals", slug: "virtuals", icon: "Monitor", matchCount: 120 },
] as const;

// ─── Animation Timing (ms) ───────────────────────────────────────────────────

export const ANIMATION_TIMING = {
  fast: 150,
  normal: 250,
  slow: 400,
  oddsFlash: 600,
  skeletonPulse: 2000,
  livePulse: 1500,
  slideUp: 300,
  slideDown: 200,
  badgePop: 300,
  scorePop: 400,
  pageTransition: 200,
  betslipOpen: 300,
  betslipClose: 200,
  toastDuration: 3000,
  skeletonDelay: {
    first: "0ms",
    second: "0.2s",
    third: "0.4s",
    fourth: "0.6s",
  },
} as const;

// ─── Framer Motion Spring Configs ─────────────────────────────────────────────

export const SPRING_CONFIGS = {
  default: { type: "spring" as const, stiffness: 300, damping: 30 },
  gentle: { type: "spring" as const, stiffness: 150, damping: 20 },
  bouncy: { type: "spring" as const, stiffness: 400, damping: 15 },
  stiff: { type: "spring" as const, stiffness: 500, damping: 35 },
  smooth: { type: "spring" as const, stiffness: 200, damping: 25 },
} as const;

// ─── Odds Display ─────────────────────────────────────────────────────────────

export const ODDS_FORMAT = "decimal" as const;
export const ODDS_PRECISION = 2;

// ─── Z-Index Layers ───────────────────────────────────────────────────────────

export const Z_INDEX = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  modalBackdrop: 40,
  modal: 100,
  popover: 60,
  toast: 70,
  tooltip: 80,
  betslip: 90, // Note: full-screen modals (z:100) render above betslip
} as const;
