import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// POST /api/casino/crash - Start crash game or cashout
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role !== 'PLAYER') {
    return NextResponse.json({ error: 'Only players can play casino games' }, { status: 403 });
  }

  const body = await request.json();

  // Detect action: if body has gameId → cashout, if betAmount → start game
  if (body.gameId) {
    return handleCashout(user.userId, body.gameId, body.cashoutMultiplier);
  }

  if (body.betAmount) {
    return handleStartGame(user.userId, body.betAmount);
  }

  return NextResponse.json({ error: 'Provide betAmount to start or gameId + cashoutMultiplier to cashout' }, { status: 400 });
}

// Start a crash game
async function handleStartGame(userId: string, betAmount: number) {
  if (betAmount <= 0) {
    return NextResponse.json({ error: 'Bet amount must be positive' }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // Check user balance — SERVER NEVER TRUSTS CLIENT
      const userData = await tx.user.findUnique({
        where: { id: userId },
        select: { balance: true, isActive: true },
      });

      if (!userData || !userData.isActive) {
        throw new Error('USER_NOT_FOUND');
      }

      if (userData.balance.lessThan(betAmount)) {
        throw new Error(`INSUFFICIENT_BALANCE:${userData.balance}`);
      }

      // Deduct balance with optimistic lock
      const updatedUser = await tx.user.update({
        where: {
          id: userId,
          balance: { gte: new Prisma.Decimal(betAmount) },
        },
        data: { balance: { decrement: betAmount } },
        select: { balance: true },
      });

      // Generate random crash point using exponential distribution
      // House edge of ~5% built in
      const crashPoint = Math.max(1.01, -(Math.log(Math.random()) / 0.05));

      // Create casino game record
      const game = await tx.casinoGame.create({
        data: {
          userId,
          gameType: 'crash',
          betAmount,
          crashPoint: Math.round(crashPoint * 100) / 100,
          payout: 0,
          won: false,
          multiplier: null,
        },
      });

      // Create bet record for crash
      await tx.bet.create({
        data: {
          userId,
          betType: 'SINGLE',
          selectionData: JSON.stringify([{ gameType: 'crash' }]),
          totalStake: betAmount,
          totalOdds: 1.0,
          potentialPayout: 0,
          status: 'OPEN',
          gameType: 'crash',
          crashPoint: Math.round(crashPoint * 100) / 100,
        },
      });

      // Create BET transaction
      await tx.transaction.create({
        data: {
          userId,
          amount: betAmount,
          type: 'BET',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `Crash game - bet ${betAmount}`,
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          action: 'CRASH_GAME_STARTED',
          entity: 'CasinoGame',
          entityId: game.id,
          userId,
          details: {
            betAmount,
            crashPoint: Math.round(crashPoint * 100) / 100,
            balanceBefore: Number(userData.balance),
            balanceAfter: Number(updatedUser.balance),
          },
        },
      });

      return {
        game,
        newBalance: Number(updatedUser.balance),
      };
    });

    return NextResponse.json({
      success: true,
      gameId: result.game.id,
      crashPoint: Number(result.game.crashPoint),
      betAmount: Number(result.game.betAmount),
      newBalance: result.newBalance,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message === 'USER_NOT_FOUND') {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
      if (error.message.startsWith('INSUFFICIENT_BALANCE')) {
        const available = error.message.split(':')[1];
        return NextResponse.json(
          { error: `Insufficient balance. Available: ₹${available}` },
          { status: 400 }
        );
      }
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Balance changed during bet placement. Please try again.' },
        { status: 409 }
      );
    }

    console.error('Crash game start error:', error);
    return NextResponse.json({ error: 'Failed to start crash game' }, { status: 500 });
  }
}

// Cashout from a crash game
async function handleCashout(userId: string, gameId: string, cashoutMultiplier: number) {
  if (!gameId || !cashoutMultiplier || cashoutMultiplier <= 0) {
    return NextResponse.json(
      { error: 'gameId and valid cashoutMultiplier are required' },
      { status: 400 }
    );
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // Verify game belongs to user and hasn't been resolved
      const game = await tx.casinoGame.findUnique({
        where: { id: gameId },
      });

      if (!game) throw new Error('GAME_NOT_FOUND');
      if (game.userId !== userId) throw new Error('NOT_YOUR_GAME');
      if (game.won) throw new Error('GAME_ALREADY_RESOLVED');
      if (!game.crashPoint) throw new Error('CRASH_POINT_MISSING');
      if (cashoutMultiplier >= Number(game.crashPoint)) throw new Error('INVALID_CASHOUT');

      // Calculate payout
      const payout = Math.round(Number(game.betAmount) * cashoutMultiplier * 100) / 100;

      // Update casino game
      await tx.casinoGame.update({
        where: { id: gameId },
        data: {
          won: true,
          multiplier: cashoutMultiplier,
          payout,
        },
      });

      // Update corresponding bet record
      const bets = await tx.bet.findMany({
        where: { userId, gameType: 'crash', status: 'OPEN' },
      });

      if (bets.length > 0) {
        await tx.bet.updateMany({
          where: { userId, gameType: 'crash', status: 'OPEN' },
          data: {
            status: 'CASHED_OUT',
            cashedOutAt: cashoutMultiplier,
            settledAt: new Date(),
            totalOdds: cashoutMultiplier,
            potentialPayout: payout,
          },
        });
      }

      // Add payout to user balance
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: payout } },
        select: { balance: true },
      });

      // Create WIN transaction
      await tx.transaction.create({
        data: {
          userId,
          amount: payout,
          type: 'WIN',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `Crash game win - cashed out at ${cashoutMultiplier}x`,
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          action: 'CRASH_CASHOUT',
          entity: 'CasinoGame',
          entityId: gameId,
          userId,
          details: {
            betAmount: Number(game.betAmount),
            cashoutMultiplier,
            payout,
            crashPoint: Number(game.crashPoint),
          },
        },
      });

      return { payout, newBalance: Number(updatedUser.balance) };
    });

    return NextResponse.json({
      success: true,
      payout: result.payout,
      newBalance: result.newBalance,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      const errorMap: Record<string, { status: number; error: string }> = {
        GAME_NOT_FOUND: { status: 404, error: 'Game not found' },
        NOT_YOUR_GAME: { status: 403, error: 'Not your game' },
        GAME_ALREADY_RESOLVED: { status: 400, error: 'Game already resolved' },
        CRASH_POINT_MISSING: { status: 500, error: 'Crash point missing' },
        INVALID_CASHOUT: { status: 400, error: 'Cashout multiplier exceeds crash point' },
      };
      const mapped = errorMap[error.message];
      if (mapped) {
        return NextResponse.json({ error: mapped.error }, { status: mapped.status });
      }
    }
    console.error('Cashout error:', error);
    return NextResponse.json({ error: 'Failed to process cashout' }, { status: 500 });
  }
}
