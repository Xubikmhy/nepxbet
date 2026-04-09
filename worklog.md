# Nepxbet Sportsbook — Worklog

## Task 1: Foundation Layer
**Date**: 2025-07-15
**Agent**: Foundation Layer Builder

### Summary
Built the complete foundation layer for the Nepxbet sportsbook application including design system, TypeScript types, constants, mock data, and global styles.

### Files Created / Modified

1. **`tailwind.config.ts`** — Replaced with Nepxbet dark-theme design system
   - Brand colors (brand-primary #1C6FBF, brand-secondary #FF6B00)
   - Background colors (bg-base, bg-surface, bg-elevated)
   - Status colors (live, success, danger, warning, cash-out)
   - Text colors (text-primary, text-secondary, text-muted)
   - Border colors (border-subtle, border-default, border-strong)
   - Custom keyframe animations: shimmer, pulse-live, flash-green, flash-red, badge-pop, score-pop, slide-up, slide-down, fade-in, scale-in
   - Inter font family, JetBrains Mono for numeric
   - Custom spacing, shadows (surface, elevated, glow-brand, glow-live)
   - Custom border-radius values (sm=4px, md=6px, lg=10px, xl=14px, pill=999px)

2. **`src/types/index.ts`** — Complete TypeScript type system
   - `SportId` enum with 17 sports
   - Core types: MatchStatus, MarketType, BetType, Currency
   - Entity interfaces: Team, Score, LiveMatchData, Outcome, Market, Match
   - Bet interfaces: BetSelection, BetSlipState
   - Casino interfaces: CasinoGame
   - UI types: SportCategory, PromoBanner, User, ActiveTab

3. **`src/lib/constants.ts`** — All magic numbers and configuration
   - Layout constants (header/nav/bottom nav heights)
   - Component dimensions (match card, odds button, touch targets)
   - Betting constants (stake amounts, limits, thresholds)
   - 15 sports categories with icons and match counts
   - Animation timing object with ms values
   - Framer Motion spring configs (default, gentle, bouncy, stiff, smooth)
   - Z-index layer system

4. **`src/lib/mockData.ts`** — Comprehensive realistic mock data
   - 16 football matches (5 live, 8 upcoming, 2 finished, 1 suspended)
   - 11 cricket matches (4 live, 6 upcoming, 1 finished) — IPL teams + international
   - 8 basketball matches (3 live, 5 upcoming) — NBA teams
   - 6 tennis matches (3 live, 3 upcoming) — Wimbledon/ATP/WTA
   - Each match with 2-4 markets and proper outcomes
   - Live matches with realistic scores, minutes, periods
   - 12 casino games across slots/live/table/crash categories
   - 5 promo banners with gradient themes
   - Mock user with ₹5,000 INR balance
   - Derived data: liveMatches, upcomingMatches, featuredMatches

5. **`src/app/globals.css`** — Nepxbet-specific global styles
   - Inter font import from Google Fonts
   - `@theme inline` block with all Nepxbet CSS custom properties
   - Dark theme as default (no light mode needed)
   - Custom scrollbar styles (thin, dark, 6px)
   - Utility classes: no-scrollbar, tabular-nums, safe-area paddings
   - Skeleton shimmer animation class
   - Odds button component styles (default/selected/suspended/flash states)
   - Live pulse dot animation
   - Glass morphism effects (glass, glass-heavy)
   - Gradient fade masks
   - Mobile scrollbar hiding

### Notes
- ESLint passes cleanly with zero errors
- Dev server compiles successfully
- All types properly exported for use in subsequent feature builds
