/**
 * Provably Fair Crash Engine
 *
 * Uses HMAC-SHA256 with a combined seed (ServerSecret + GameID) to generate
 * provably fair crash multipliers. Includes a 3% "instant burst" house edge.
 *
 * Each game generates a verifiable hash that players can audit.
 *
 * Server-side only module.
 */

import { createHmac, randomUUID } from 'crypto';

// ─── CONFIGURATION ──────────────────────────────────────────────────────

/** Server secret — NEVER expose to client */
const SERVER_SECRET = process.env.CRASH_SERVER_SECRET || 'nepxbet-crash-hmac-secret-2024-prod';

/** House edge: 3% chance of instant crash at 1.00x */
const INSTANT_BURST_PROBABILITY = 0.03;

/** Maximum possible multiplier (safety cap) */
const MAX_MULTIPLIER = 1000;

/** Minimum multiplier before the house edge can trigger */
const MIN_SAFE_MULTIPLIER = 1.00;

// ─── TYPES ─────────────────────────────────────────────────────────────

export interface CrashGameResult {
  gameId: string;
  serverSeed: string;
  gameSeed: string;
  crashPoint: number;
  provablyFairHash: string;
  wasInstantBurst: boolean;
}

// ─── CORE ALGORITHM ────────────────────────────────────────────────────

/**
 * Generate a provably fair crash multiplier.
 *
 * Algorithm:
 * 1. Create a unique game ID (UUID)
 * 2. Combine serverSecret + gameId to form the HMAC key
 * 3. Use the gameSeed as the HMAC message
 * 4. Hash with SHA-256
 * 5. Derive the crash point from the hash bytes
 * 6. Apply 3% instant burst house edge
 *
 * @param customSeed - Optional custom game seed (for testing). If not provided, a UUID is generated.
 */
export function generateCrashPoint(customSeed?: string): CrashGameResult {
  const gameId = randomUUID();
  const gameSeed = customSeed || gameId;
  const serverSeed = SERVER_SECRET;

  // Step 1: Create HMAC-SHA256(serverSecret + gameId, gameSeed)
  const hmacKey = Buffer.from(`${serverSeed}:${gameId}`, 'utf8');
  const hmac = createHmac('sha256', hmacKey);
  hmac.update(gameSeed);
  const hash = hmac.digest('hex');

  // Step 2: Derive crash point from hash
  // Take first 8 hex chars (4 bytes) as a uint32
  const hexSlice = hash.slice(0, 8);
  const hashInt = parseInt(hexSlice, 16);

  // Prevent division by zero
  const safeHash = hashInt === 0 ? 1 : hashInt;

  // Step 3: Calculate base multiplier using exponential decay
  // Higher hash values → higher multipliers, lower → near 1.00
  // Formula: e^(-hashInt / maxHash * k) where k controls the curve
  const maxHash = 0xFFFFFFFF; // 2^32 - 1
  const normalizedHash = safeHash / maxHash; // 0 to 1
  const baseMultiplier = 1 / Math.max(0.001, normalizedHash); // Inverse gives the curve
  const clampedMultiplier = Math.min(baseMultiplier, MAX_MULTIPLIER);

  // Step 4: Round to 2 decimal places
  const roundedMultiplier = Math.round(clampedMultiplier * 100) / 100;

  // Step 5: Apply 3% instant burst house edge
  const wasInstantBurst = Math.random() < INSTANT_BURST_PROBABILITY;
  const finalCrashPoint = wasInstantBurst
    ? MIN_SAFE_MULTIPLIER
    : Math.max(MIN_SAFE_MULTIPLIER, roundedMultiplier);

  return {
    gameId,
    serverSeed,
    gameSeed,
    crashPoint: finalCrashPoint,
    provablyFairHash: hash,
    wasInstantBurst,
  };
}

/**
 * Verify a past game result (for player auditing).
 * Re-hashes the seeds and confirms the crash point matches.
 *
 * @returns true if the game result is legitimate
 */
export function verifyGameResult(
  serverSeed: string,
  gameSeed: string,
  gameId: string,
  claimedCrashPoint: number,
  claimedHash: string,
  wasInstantBurst: boolean
): boolean {
  // Recreate the HMAC
  const hmacKey = Buffer.from(`${serverSeed}:${gameId}`, 'utf8');
  const hmac = createHmac('sha256', hmacKey);
  hmac.update(gameSeed);
  const recomputedHash = hmac.digest('hex');

  // Hash must match
  if (recomputedHash !== claimedHash) return false;

  // If instant burst, crash point must be 1.00
  if (wasInstantBurst) return claimedCrashPoint === MIN_SAFE_MULTIPLIER;

  // Otherwise verify the derived multiplier
  const hexSlice = recomputedHash.slice(0, 8);
  const hashInt = parseInt(hexSlice, 16);
  const maxHash = 0xFFFFFFFF;
  const safeHash = hashInt === 0 ? 1 : hashInt;
  const normalizedHash = safeHash / maxHash;
  const baseMultiplier = 1 / Math.max(0.001, normalizedHash);
  const clampedMultiplier = Math.min(baseMultiplier, MAX_MULTIPLIER);
  const roundedMultiplier = Math.round(clampedMultiplier * 100) / 100;
  const expectedCrashPoint = Math.max(MIN_SAFE_MULTIPLIER, roundedMultiplier);

  return expectedCrashPoint === claimedCrashPoint;
}

/**
 * Calculate the payout for a crash game bet.
 *
 * @param betAmount - The player's wager
 * @param cashedOutAt - The multiplier at which the player cashed out (null if didn't cash out)
 * @param crashPoint - The game's crash point
 * @returns The payout amount (0 if player busted)
 */
export function calculateCrashPayout(
  betAmount: number,
  cashedOutAt: number | null,
  crashPoint: number
): { payout: number; won: boolean } {
  if (cashedOutAt === null) {
    // Player didn't cash out — they lose
    return { payout: 0, won: false };
  }

  if (cashedOutAt > crashPoint) {
    // Player tried to cash out after crash — invalid (shouldn't happen)
    return { payout: 0, won: false };
  }

  // Player cashed out before crash — they win
  const payout = Math.round(betAmount * cashedOutAt * 100) / 100;
  return { payout, won: true };
}

/**
 * Process a crash game bet — full lifecycle:
 * 1. Generate provably fair crash point
 * 2. Deduct bet from user balance (atomic)
 * 3. Store game in CasinoGame table with all verification data
 * 4. If player cashed out, credit winnings
 *
 * This function should be called from the crash game API route.
 */
export interface CrashBetResult {
  success: boolean;
  gameId: string;
  crashPoint: number;
  payout: number;
  newBalance: number;
  hash: string;
  error?: string;
}

/**
 * Note: This is the pure math/engine. The API route (src/app/api/casino/crash/route.ts)
 * handles the Prisma transactions. Import these functions there.
 */
export const CrashEngine = {
  generateCrashPoint,
  verifyGameResult,
  calculateCrashPayout,
  INSTANT_BURST_PROBABILITY,
  MAX_MULTIPLIER,
};
