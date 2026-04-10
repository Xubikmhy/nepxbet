'use client';

import { useEffect, useRef } from 'react';
import { useMatchStore } from '@/store/useMatchStore';
import { useUIStore } from '@/store/useUIStore';
import type { Match, Market, Outcome } from '@/types';

// ─── Constants ──────────────────────────────────────────────────────────────

const SIMULATION_INTERVAL_MS = 10_000; // 10 seconds
const GOAL_CHANCE = 0.10; // 10%
const ODDS_CHANGE_CHANCE = 0.30; // 30%
const MIN_ODDS = 1.01;
const MAX_ODDS = 50.0;

// ─── Period Transitions ─────────────────────────────────────────────────────

function getPeriodForMinute(sportId: string, minute: number): string {
  switch (sportId) {
    case 'football':
      if (minute <= 45) return '1st Half';
      if (minute <= 90) return '2nd Half';
      if (minute <= 105) return 'Extra Time (1st)';
      return 'Extra Time (2nd)';

    case 'basketball':
      if (minute <= 12) return '1st Quarter';
      if (minute <= 24) return '2nd Quarter';
      if (minute <= 36) return '3rd Quarter';
      return '4th Quarter';

    case 'tennis':
      if (minute <= 30) return '1st Set';
      if (minute <= 60) return '2nd Set';
      if (minute <= 90) return '3rd Set';
      if (minute <= 120) return '4th Set';
      return '5th Set';

    case 'cricket':
      if (minute <= 10) return '1st Innings';
      return '2nd Innings';

    default:
      return 'Live';
  }
}

// ─── Random Helpers ─────────────────────────────────────────────────────────

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function pickRandom<T>(arr: T[]): T | undefined {
  if (arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Simulation Tick ────────────────────────────────────────────────────────

function simulateTick(matches: Match[]): void {
  const matchStore = useMatchStore.getState();
  const uiStore = useUIStore.getState();

  for (const match of matches) {
    const matchId = match.id;
    const currentMinute = match.liveData?.minute ?? 0;
    const newMinute = currentMinute + 1;

    // ── 1. Always increment the match minute ──
    const newPeriod = getPeriodForMinute(match.sportId, newMinute);

    matchStore.updateLiveData(matchId, {
      minute: newMinute,
      period: newPeriod,
      isStoppage: false,
    });

    // ── 2. 10% chance: score a goal ──
    if (Math.random() < GOAL_CHANCE) {
      const isHome = Math.random() < 0.5;
      const scoreUpdate = isHome ? { home: match.score.home + 1 } : { away: match.score.away + 1 };
      const teamName = isHome ? match.homeTeam.name : match.awayTeam.name;

      matchStore.updateScore(matchId, scoreUpdate);

      uiStore.addToast({
        type: 'info',
        title: `⚽ GOAL!`,
        message: `${teamName} scores! ${match.homeTeam.shortName} ${match.score.home + (isHome ? 1 : 0)} - ${match.score.away + (isHome ? 0 : 1)} ${match.awayTeam.shortName}`,
      });
    }

    // ── 3. 30% chance: change random odds ──
    if (Math.random() < ODDS_CHANGE_CHANCE) {
      const market = pickRandom<Market>(match.markets.filter((m) => !m.suspended));
      if (market) {
        const outcome = pickRandom<Outcome>(market.outcomes.filter((o) => !o.suspended));
        if (outcome) {
          const direction = Math.random() < 0.5 ? -1 : 1;
          const change = randomBetween(0.05, 0.15) * direction;
          const newOdds = Math.round(Math.min(MAX_ODDS, Math.max(MIN_ODDS, outcome.odds + change)) * 100) / 100;

          if (newOdds !== outcome.odds) {
            matchStore.updateOdds(matchId, market.id, outcome.id, newOdds);
          }
        }
      }
    }
  }
}

// ─── Hook ───────────────────────────────────────────────────────────────────

/**
 * Drives the live match simulation loop.
 *
 * Reads `isSimulatingLive` from the UI store (toggled in AccountSheet).
 * When enabled, runs a 10-second interval that:
 *   • Increments every live match's minute by 1 (with period transitions)
 *   • 10 % chance per match to increment a random team's score → toast
 *   • 30 % chance per match to nudge a random outcome's odds ±0.05–0.15
 *
 * All state mutations go through Zustand store actions — no React setState
 * is called inside the effect body or its callbacks, keeping the hook
 * compatible with React 19 strict-mode linting.
 */
export function useLiveSimulation(): void {
  const isSimulatingLive = useUIStore((s) => s.isSimulatingLive);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isSimulatingLive) {
      // Clean up any running interval when toggle is off
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Run the first tick immediately for instant feedback
    const tick = () => {
      const liveMatches = useMatchStore.getState().getLiveMatches();
      if (liveMatches.length > 0) {
        simulateTick(liveMatches);
      }
    };

    tick();

    intervalRef.current = setInterval(tick, SIMULATION_INTERVAL_MS);

    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isSimulatingLive]);
}

/**
 * Hydrates the `isSimulatingLive` preference from localStorage on mount.
 * Call once in the app root (e.g. in SessionHydrator).
 * Uses the Zustand action directly — no React setState.
 */
export function hydrateSimulateLivePref(): void {
  try {
    const raw = localStorage.getItem('nepxbet_simulate_live');
    if (raw !== null) {
      const value = JSON.parse(raw) as boolean;
      if (typeof value === 'boolean') {
        useUIStore.getState().setSimulatingLive(value);
      }
    }
  } catch {
    // storage unavailable
  }
}
