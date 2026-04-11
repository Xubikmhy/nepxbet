'use client';

import React, { useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { Outcome, BetSelection } from '@/types';
import { useBettingStore } from '@/store/useBettingStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { ODDS_BTN_HEIGHT, SPRING_CONFIGS } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface OddsButtonProps {
  outcome: Outcome;
  matchId: string;
  matchName: string;
  marketName: string;
  compact?: boolean;
}

const OddsButton = React.memo<OddsButtonProps>(function OddsButton({
  outcome,
  matchId,
  matchName,
  marketName,
  compact = false,
}) {
  const selections = useBettingStore((s) => s.selections);
  const addSelection = useBettingStore((s) => s.addSelection);
  const removeSelection = useBettingStore((s) => s.removeSelection);
  const formatOdds = usePreferencesStore((s) => s.formatOdds);

  // Check if this outcome is already selected in the betslip
  const selectionId = `${matchId}-${marketName}-${outcome.id}`;
  const isSelected = selections.some((s: BetSelection) => s.id === selectionId);

  // ─── Dynamic Odds Flash Effect (DOM-based, no setState in effect) ──────
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prevOddsRef = useRef(outcome.odds);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const prev = prevOddsRef.current;
    const current = outcome.odds;

    if (prev !== current && buttonRef.current) {
      // Clear any existing flash timer
      if (flashTimerRef.current) {
        clearTimeout(flashTimerRef.current);
      }

      // Determine flash class based on selected state
      const prefix = isSelected ? '' : '';
      const flashClass = current > prev
        ? `${prefix}odds-flash-up`
        : `${prefix}odds-flash-down`;

      // Remove previous flash classes
      buttonRef.current.classList.remove('odds-flash-up', 'odds-flash-down');
      // Force reflow to restart animation
      void buttonRef.current.offsetWidth;
      // Add new flash class
      buttonRef.current.classList.add(flashClass);

      // Clear flash after animation completes
      flashTimerRef.current = setTimeout(() => {
        buttonRef.current?.classList.remove('odds-flash-up', 'odds-flash-down');
      }, 650);

      prevOddsRef.current = current;
    }

    return () => {
      if (flashTimerRef.current) {
        clearTimeout(flashTimerRef.current);
      }
    };
  }, [outcome.odds, isSelected]);

  const handleClick = useCallback(() => {
    if (outcome.suspended) return;

    if (isSelected) {
      removeSelection(selectionId);
    } else {
      const betSelection: BetSelection = {
        id: selectionId,
        matchId,
        matchName,
        marketName,
        outcomeName: outcome.label,
        oddsAtSelection: outcome.odds,
        currentOdds: outcome.odds,
        oddsChanged: null,
        timestamp: Date.now(),
        suspended: outcome.suspended,
      };
      addSelection(betSelection);
    }
  }, [
    isSelected,
    selectionId,
    matchId,
    matchName,
    marketName,
    outcome,
    addSelection,
    removeSelection,
  ]);

  // Suspended state
  if (outcome.suspended) {
    return (
      <button
        disabled
        className="odds-btn suspended"
        style={{ height: ODDS_BTN_HEIGHT }}
      >
        <span className="text-[#64748B]">&mdash;</span>
      </button>
    );
  }

  return (
    <motion.button
      ref={buttonRef}
      onClick={handleClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.94, transition: { duration: 0.08 } }}
      transition={SPRING_CONFIGS.default}
      className={cn(
        'odds-btn',
        isSelected && 'selected',
      )}
      style={{ height: ODDS_BTN_HEIGHT }}
      aria-label={`Select ${outcome.label} at ${formatOdds(outcome.odds)}`}
      aria-pressed={isSelected}
    >
      <div className="flex flex-col items-center justify-center leading-tight gap-0.5 relative z-10">
        {!compact && (
          <span className="text-[10px] font-medium text-[#94A3B8] truncate max-w-[60px]">
            {outcome.shortLabel}
          </span>
        )}
        <motion.span
          key={outcome.odds.toFixed(2)}
          initial={isSelected ? { color: '#5CB8FF' } : {}}
          animate={{ color: isSelected ? '#FFFFFF' : '#FFFFFF' }}
          transition={{ duration: 0.4, ease: 'easeOut' as const }}
          className={cn(
            'font-semibold tabular-nums',
            compact ? 'text-xs' : 'text-sm',
          )}
        >
          {formatOdds(outcome.odds)}
        </motion.span>
      </div>
    </motion.button>
  );
});

export default OddsButton;
