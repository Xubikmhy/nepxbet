# Task 4 — Enhanced Match Detail Experience

## Summary
Significantly enhanced the match detail experience in the Nepxbet sportsbook app with pre-match insights, live match events, and improved market navigation.

## Files Created

### `src/components/match/MatchTimeline.tsx` (New)
- Vertical timeline with match events (goals, yellow/red cards, substitutions, VAR reviews)
- Team color-coded events: home events aligned right, away events aligned left
- Animated entry with staggered delays using Framer Motion
- Icon badges for each event type (⚽, 🟨, 🔴, 🔄, ⏱️)
- Minute labels and player names
- Deterministic mock data based on matchId and score

### `src/components/match/MatchStatsBars.tsx` (New)
- Side-by-side stat bars (home vs away) for: Possession, Shots, Shots on Target, Corners, Fouls, Offsides
- Animated fill on mount using Framer Motion with staggered delays
- Color coded: home=#1C6FBF, away=#F85149
- **Momentum indicator** — visual bar showing which team is dominating, with animated golden dot
- Stat values highlighted when their team leads

## Files Modified

### `src/components/match/MatchDetail.tsx` (Enhanced)
**Pre-match section:**
- Team logos as colored circle avatars with team initials (deterministic color from team name)
- Head-to-Head stats: visual bar showing W/D/L record for last 5 meetings
- Form guide: Last 5 results as colored dots (W=green, D=yellow, L=red) for both teams
- Match statistics preview: Avg goals, corners, cards in grid layout

**Live match section:**
- Animated pulse effect on score when it changes (Framer Motion spring animation on score numbers)
- Match event timeline integrated from MatchTimeline component
- Full match stats bars with momentum indicator from MatchStatsBars component

**Markets section (enhanced):**
- Three-tab navigation: Overview / Markets / Statistics (replacing old 2-tab)
- Overview shows pre-match info + featured market + live events + quick markets
- Markets tab shows full market list with enhanced MarketAccordion
- "Popular" tag (🔥 flame icon) on most-bet markets (match-result, total-goals, btts, double-chance)
- Category badges on each market (Main, Goals, Halves, Corners, Cards, Player Props)
- Market count badges on tab bar items

**Integration:**
- All new components properly imported and mounted in the detail flow
- Works with existing MatchCard click-to-detail flow (via useUIStore.selectedMatchId)
- Backward compatible with existing betslip, market selection, and layout
- All existing functionality preserved (DetailOddsButton, PairedOutcomeRow, PlayerMarketRow, DetailBetslip, MobileBottomBar)
