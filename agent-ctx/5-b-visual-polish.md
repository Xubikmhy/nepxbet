# Task 5-b: MatchCard & MatchList Visual Polish

**Agent**: Visual Polish Builder
**Date**: 2025-07-15

## Summary
Polished 3 components (MatchCard, LeagueHeader, MatchList) with enhanced visual states, better hover interactions, improved live indicators, and refined empty states. All changes are backwards-compatible with zero lint errors.

## Files Modified

### 1. `src/components/betting/MatchCard.tsx`
- **Live match left border**: Added `border-l-2 border-l-[#FF4444]` for live matches, `border-l-2 border-l-[#334155]` for finished matches
- **Improved hover state**: `hover:bg-[#253040] hover:border-white/25 hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.4)]` with smooth `transition-all duration-200 ease-out`
- **Favorite star button**: Made more prominent — increased to `w-8 h-8`, added `btn-press` class, gold glow on favorited (`drop-shadow-[0_0_6px_rgba(255,184,0,0.4)]`), `bg-[#FFB800]/15` background, `hover:bg-[#FFB800]/25`
- **More markets (+N) button**: Added `btn-press` class, improved hover to brand blue (`hover:bg-[#1C6FBF] hover:border-[#1C6FBF] hover:text-white`), active dark blue state
- **Finished match scores**: Increased to `text-base font-extrabold` from `text-sm font-bold`
- **Subtle gradient overlay**: Added `bg-gradient-to-t from-[#1E293B]/60 to-transparent` at bottom of odds row for depth
- **Live text color**: Changed from `text-live` class to explicit `text-[#FF4444]` for consistency
- **Smooth transitions**: All interactive elements use `transition-all duration-200 ease-out`

### 2. `src/components/sports/LeagueHeader.tsx`
- **Hover state**: Added `hover:bg-[#253040]` for normal leagues, `hover:bg-[#2A1F1F]` for live leagues (subtle red tint)
- **Live indicator**: Made more prominent with pill background (`bg-[#FF4444]/10 rounded-full`), added `live-dot-ring` class for expanding ring animation, bold uppercase text with tracking
- **Left border accent**: `border-l-[#1C6FBF]` for normal leagues, `border-l-[#FF4444]` for live leagues
- **Match count badge**: Color changes based on live status (`text-[#FF4444]` for live, `text-[#64748B]` for normal)
- **Smooth transitions**: `transition-all duration-200 ease-out` on background, borders, and text colors

### 3. `src/components/sports/MatchList.tsx`
- **League group dividers**: Added subtle `border-t border-white/5` divider between league groups with `mx-3` horizontal margin
- **Empty state redesign**: New `EmptyState` component with circular Trophy icon illustration (w-20 h-20 rounded circle), decorative outer ring, primary message in `text-[#94A3B8]`, secondary message in `text-[#64748B]`, proper spacing and max-width

## Verification
- `bun run lint` — 0 errors, 0 warnings
- Dev server compiles successfully: `✓ Compiled in ~200ms`
- `GET / 200` — page serves correctly
- All existing functionality preserved (odds selection, favorites, card click, match detail navigation)
