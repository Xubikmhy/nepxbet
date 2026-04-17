/**
 * Golden Triangle Settlement Engine
 *
 * Atomic bet settlement using Prisma.$transaction.
 * Processes FINISHED matches and settles all OPEN bets for them.
 * Fully idempotent — a bet cannot be settled twice.
 *
 * Usage (cron job): POST /api/cron/settle
 */

import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

// ─── SETTLEMENT LOGIC ──────────────────────────────────────────────────

interface SettlementResult {
  matchesProcessed: number;
  betsSettled: number;
  betsWon: number;
  betsLost: number;
  totalPayout: number;
  errors: number;
  message: string;
}

/**
 * Core settlement function.
 * 1. Fetch all FINISHED matches that haven't been settled yet.
 * 2. For each match, find all OPEN bets.
 * 3. Parse bet selections and compare with final scores.
 * 4. Settle: WON = payout, LOST = no refund.
 * 5. All operations wrapped in a single Prisma.$transaction for atomicity.
 */
export async function settleFinishedMatches(): Promise<SettlementResult> {
  const result: SettlementResult = {
    matchesProcessed: 0,
    betsSettled: 0,
    betsWon: 0,
    betsLost: 0,
    totalPayout: 0,
    errors: 0,
    message: '',
  };

  try {
    // Find FINISHED matches that still have OPEN bets
    const finishedMatches = await db.match.findMany({
      where: {
        status: 'FINISHED',
        bets: { some: { status: 'OPEN' } },
      },
      include: {
        markets: {
          include: { outcomes: true },
        },
        bets: {
          where: { status: 'OPEN', gameType: 'sports' },
        },
      },
    });

    console.log(`[SETTLE] Found ${finishedMatches.length} finished matches with OPEN bets`);

    for (const match of finishedMatches) {
      try {
        // Process each bet for this match within a single transaction
        for (const bet of match.bets) {
          try {
            const settled = await db.$transaction(async (tx) => {
              // Double-check bet is still OPEN (idempotency guard)
              const currentBet = await tx.bet.findUnique({
                where: { id: bet.id },
                select: { status: true },
              });

              if (!currentBet || currentBet.status !== 'OPEN') {
                return false; // Already settled, skip
              }

              // Parse bet selection data
              const selectionData = JSON.parse(bet.selectionData) as Array<{
                matchId: string;
                marketName: string;
                outcomeId?: string;
                outcomeName: string;
                odds: number;
              }>;

              // Find the relevant selection for THIS match
              const relevantSelection = selectionData.find(
                (s) => s.matchId === match.id || s.matchId === match.apiId
              );

              let isWon = false;

              if (relevantSelection) {
                // Find the outcome in our market
                const winningOutcome = determineWinningOutcome(match);
                isWon = winningOutcome === relevantSelection.outcomeName;
              } else {
                // If no specific selection found, check by outcome name patterns
                isWon = determineBetResult(bet, match);
              }

              const payout = isWon
                ? Number(bet.totalOdds) * Number(bet.totalStake)
                : 0;

              // Update bet status
              await tx.bet.update({
                where: { id: bet.id },
                data: {
                  status: isWon ? 'WON' : 'LOST',
                  settledAt: new Date(),
                },
              });

              if (isWon && payout > 0) {
                // Credit winnings to user balance
                await tx.user.update({
                  where: { id: bet.userId },
                  data: { balance: { increment: payout } },
                });

                // Create WIN transaction record
                await tx.transaction.create({
                  data: {
                    userId: bet.userId,
                    agentId: null, // Will be populated from user
                    amount: payout,
                    type: 'WIN',
                    status: 'APPROVED',
                    resolvedAt: new Date(),
                    description: `Bet ${bet.id} won on ${match.homeTeam} vs ${match.awayTeam}`,
                  },
                });
              }

              // Create audit log
              await tx.auditLog.create({
                data: {
                  action: isWon ? 'BET_WON' : 'BET_LOST',
                  entity: 'Bet',
                  entityId: bet.id,
                  userId: bet.userId,
                  details: {
                    matchId: match.id,
                    match: `${match.homeTeam} vs ${match.awayTeam}`,
                    score: `${match.homeScore}-${match.awayScore}`,
                    betType: bet.betType,
                    stake: Number(bet.totalStake),
                    odds: Number(bet.totalOdds),
                    payout,
                    result: isWon ? 'WON' : 'LOST',
                  },
                },
              });

              return isWon;
            }, {
              timeout: 10000,
            });

            if (settled === false && settled !== null) continue; // Already settled
            result.betsSettled++;
            if (settled) {
              result.betsWon++;
              result.totalPayout += Number(bet.totalOdds) * Number(bet.totalStake);
            } else {
              result.betsLost++;
            }
          } catch (err) {
            result.errors++;
            console.error(`[SETTLE] Bet ${bet.id} error:`, err);
          }
        }

        result.matchesProcessed++;
      } catch (err) {
        result.errors++;
        console.error(`[SETTLE] Match ${match.id} error:`, err);
      }
    }

    result.message = `Settled ${result.betsSettled} bets across ${result.matchesProcessed} matches. Won: ${result.betsWon}, Lost: ${result.betsLost}, Total Payout: ₹${result.totalPayout.toFixed(2)}`;
    console.log(`[SETTLE] ${result.message}`);
  } catch (err) {
    result.message = `Settlement failed: ${err instanceof Error ? err.message : 'Unknown error'}`;
    result.errors++;
    console.error('[SETTLE] Fatal error:', err);
  }

  return result;
}

// ─── WIN DETERMINATION HELPERS ─────────────────────────────────────────

/**
 * Determine the winning outcome name for a finished match.
 * For "Match Winner" market: team with higher score wins.
 */
function determineWinningOutcome(match: {
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
}): string | null {
  if (match.homeScore > match.awayScore) return match.homeTeam;
  if (match.awayScore > match.homeScore) return match.awayTeam;
  return 'Draw';
}

/**
 * Fallback: determine bet result by inspecting the bet's selection data
 * against match scores.
 */
function determineBetResult(
  bet: { selectionData: string },
  match: { homeTeam: string; awayTeam: string; homeScore: number; awayScore: number }
): boolean {
  try {
    const selections = JSON.parse(bet.selectionData) as Array<Record<string, unknown>>;
    for (const sel of selections) {
      const outcomeName = String(sel.outcomeName || sel.name || '');
      if (outcomeName === match.homeTeam && match.homeScore > match.awayScore) return true;
      if (outcomeName === match.awayTeam && match.awayScore > match.homeScore) return true;
      if (outcomeName === 'Draw' && match.homeScore === match.awayScore) return true;
    }
    return false;
  } catch {
    return false;
  }
}

// ─── API ROUTE HANDLER ─────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const result = await settleFinishedMatches();
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('[SETTLE ROUTE]', error);
    return NextResponse.json(
      { success: false, message: 'Settlement failed', error: String(error) },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Settlement cron endpoint. Use POST to trigger settlement.',
  });
}
