# Task 5-c: SearchOverlay & DepositModal Polish

## Agent: Main Agent

### Summary
Polished three components — SearchOverlay, DepositModal, and WithdrawModal — with enhanced visual design, improved UX flows, and consistent styling.

### Files Modified

1. **`src/components/search/SearchOverlay.tsx`**
   - Changed backdrop from `backdrop-blur-sm` to `backdrop-blur-md` for deeper blur effect
   - Added "Trending Searches" section with hardcoded popular team names (Liverpool, Real Madrid, CSK, Lakers, India, Barcelona, Man City, Mumbai Indians) with emoji badges
   - Added search icon animation: scales up (1.15x) and rotates (10°) with spring physics when input is focused, color transitions to #1C6FBF
   - Added animated clear button (X) that appears with scale animation when text is present, with `bg-[#334155]` styling
   - Search input now uses `bg-[#1E293B]` with focus border glow (`border-[#1C6FBF]/50` + box shadow)
   - Search result hover effects: `hover:bg-white/5` applied consistently
   - Search results are now clickable to open match detail via `useUIStore.getState().openMatchDetail(matchId)`
   - Trending Matches section also clickable to open match detail
   - Trending search chips turn gold on hover (`hover:bg-[#FFB800]/10`, `hover:text-[#FFB800]`)

2. **`src/components/wallet/DepositModal.tsx`**
   - Changed modal background from `#1E293B` to `#0F172A` (base color)
   - Added Crypto payment method (Bitcoin icon) with TRC-20 USDT wallet address details
   - Payment methods now displayed as 2-column grid cards with icon, name, and description
   - Added active checkmark indicator on selected payment method card
   - Added "Zap" icon with gold color on Continue button for visual accent
   - Added step labels ("Method", "Details", "Verify") next to progress indicator
   - Copy-to-clipboard toast now includes field-specific message: `"${label} copied to clipboard"`
   - Deposit now actually credits balance via `deposit(activeAmount)` after submission
   - Amount displayed in gold (#FFB800) on step 3 verification
   - Success state amount shown in gold (#FFB800)
   - Added CheckCircle2 icon on Confirm Payment button

3. **`src/components/wallet/WithdrawModal.tsx`**
   - Changed modal background from `#1E293B` to `#0F172A` (base color) — consistent with DepositModal
   - Added 2-step progress indicator with labeled steps ("Amount", "Confirm") matching DepositModal style
   - Added animated step transitions (left/right slide) using Framer Motion stateVariants
   - Step 2 confirmation now shows destination bank/UPI account details with copy-to-clipboard fields
   - Added MAX_WITHDRAW constant (₹500,000) with validation error message
   - Added min/max withdrawal hints below amount input (Min: ₹100 / Max: ₹500,000)
   - Error validation messages use #FF4444 (danger color)
   - Amount in confirmation card shown in gold (#FFB800)
   - Success state amount shown in gold (#FFB800)
   - AlertTriangle icon in ETA card uses gold (#FFB800) instead of blue
   - Form resets properly on modal open (prevOpenRef pattern)
   - Back button on step 2 with left arrow icon
   - Consistent CopyField component with success toast notifications

### Verification
- `bun run lint` — 0 errors, 0 warnings
- Dev server compiles successfully (✓ Compiled in ~140ms)
- All color values match the Nepxbet design spec (#0F172A base, #1E293B surface, #334155 elevated, #1C6FBF primary, #FFB800 gold, #FF4444 danger, #94A3B8 text-secondary, #64748B text-muted)
