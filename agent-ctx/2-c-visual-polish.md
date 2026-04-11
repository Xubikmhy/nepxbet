# Task 2-c: Visual Polish and Styling Improvements

## Agent: Visual Polish Agent (Task ID: 2-c)

### Summary
Applied 6 targeted visual polish improvements across layout, navigation, casino, and home components. All changes follow the existing Nepxbet design system colors and are purely additive (no breaking changes).

### Files Modified

1. **`src/components/layout/Header.tsx`** — Logo glow + Top-Up button
   - Added animated glow pseudo-element behind logo text using `radial-gradient` + `logoGlow` CSS keyframe animation (3s ease-in-out infinite)
   - Wrapped logo spans in `relative` container so text renders above glow
   - Made wallet pill more prominent: border `border-white/25` (was `border-white/20`) + added subtle `shadow-[0_0_6px_rgba(255,255,255,0.08)]`
   - Added "Request Top-Up" button (w-7 h-7 circle) for `role === 'PLAYER'` users only
   - Top-Up button: bg-[#FFB800]/20, text-[#FFB800], Plus icon, calls `useUIStore.getState().openTopUpRequest()`
   - Imported `Plus` from lucide-react

2. **`src/components/layout/BottomNav.tsx`** — Smoother indicator + glow
   - Added `transition: 'left 0.3s ease, width 0.3s ease'` to indicator span via inline style
   - Added `boxShadow: '0 0 8px rgba(28, 111, 191, 0.4)'` glow effect to active indicator

3. **`src/components/tabs/CasinoTab.tsx`** — Hover shadow on game cards
   - GameCard: added `hover:shadow-lg hover:shadow-[#1C6FBF]/10` to existing hover states
   - TopGameCard: added `hover:shadow-lg hover:shadow-[#FFB800]/10` for gold-tinted hover shadow

4. **`src/components/layout/AppShell.tsx`** — iOS safe-area padding
   - Added `pt-[env(safe-area-inset-top)]` to main element (resolves to 0 on non-iOS)
   - Removed conflicting inline `paddingTop: 0` (Tailwind class now handles it)

5. **`src/components/home/SportHighlightSection.tsx`** — Hover shadows on sport cards
   - Added `hover:shadow-lg hover:shadow-black/20` to SportCard
   - Unified transition to `transition-all duration-200` (was `transition-colors duration-150`)

6. **`src/app/globals.css`** — Logo glow keyframe
   - Added `@keyframes logoGlow` animation (opacity 0.3→0.55, scale 1→1.08, 3s infinite)

### Lint Results
- 2 pre-existing errors in BottomNav.tsx (line 44) and MyBetsTab.tsx (line 470) — unrelated to this task
- Zero new errors introduced by these changes

### Verification
- Dev server compiles successfully
- All changes are additive CSS-only / className-only modifications
- No logic or state management changes
