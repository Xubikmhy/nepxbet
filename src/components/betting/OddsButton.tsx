'use client';

import React, { useCallback } from 'react';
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
        <span className="text-[#6E7681]">&mdash;</span>
      </button>
    );
  }

  return (
    <motion.button
      onClick={handleClick}
      whileTap={{ scale: 0.97 }}
      transition={SPRING_CONFIGS.default}
      className={cn(
        'odds-btn',
        isSelected && 'selected',
      )}
      style={{ height: ODDS_BTN_HEIGHT }}
      aria-label={`Select ${outcome.label} at ${formatOdds(outcome.odds)}`}
      aria-pressed={isSelected}
    >
      <div className="flex flex-col items-center justify-center leading-tight gap-0.5">
        {!compact && (
          <span className="text-[10px] font-medium text-[#8B949E] truncate max-w-[60px]">
            {outcome.shortLabel}
          </span>
        )}
        <span className={cn(
          'font-semibold tabular-nums',
          compact ? 'text-xs' : 'text-sm',
          isSelected ? 'text-white' : 'text-[#E6EDF3]',
        )}>
          {formatOdds(outcome.odds)}
        </span>
      </div>
    </motion.button>
  );
});

export default OddsButton;
