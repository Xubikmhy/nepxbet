# Task 2 — Layout Components

## Status: Completed

## What was built
All 4 layout components for the Nepxbet app shell:

1. **Header.tsx** — Sticky glass-effect header with logo, search, balance display, and login/user controls
2. **SportsNav.tsx** — Horizontally scrollable sport category tabs (first 8 from SPORTS_CATEGORIES)
3. **BottomNav.tsx** — Fixed bottom navigation with 5 tabs, live count badge, and bet selection badge
4. **AppShell.tsx** — Composes all 3 above with proper content padding

## Key decisions
- Used dynamic Lucide icon mapping (`ICON_MAP`) since SPORTS_CATEGORIES stores icon names as strings; falls back to CircleDot
- Live count badge reads from `liveMatches` mock data (12 live matches)
- Bet selection badge on "My Bets" tab reads from `useBettingStore.selections.length`
- Fixed a pre-existing CSS `@import` order bug: moved Google Fonts from CSS `@import url(...)` to `next/font/google` in layout.tsx to resolve "Import rules must precede all rules" parse error

## Files created/modified
- Created: `src/components/layout/Header.tsx`, `SportsNav.tsx`, `BottomNav.tsx`, `AppShell.tsx`
- Modified: `src/app/page.tsx` (uses AppShell), `src/app/layout.tsx` (Inter + JetBrains Mono fonts), `src/app/globals.css` (removed CSS @import)

## Verification
- `bun run lint` — 0 errors, 0 warnings
- Dev server: GET / 200 ✓
