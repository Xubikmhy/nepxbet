import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';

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
      // Check user balance
      const userData = await tx.user.findUnique({
        where: { id: userId },
        select: { balance: true },
      });

      if (!userData || userData.balance < betAmount) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      // Deduct balance
      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: betAmount } },
      });

      // Generate random crash point using exponential distribution
      // House edge of ~5% built in (multiplier of 0.05 in the log formula)
      const crashPoint = Math.max(1.01, -(Math.log(Math.random()) / 0.05));

      // Create casino game record
      const game = await tx.casinoGame.create({
        data: {
          userId,
          gameType: 'crash',
          betAmount,
          crashPoint,
          payout: 0,
          won: false,
          multiplier: null,
        },
      });

      // Create BET transaction
      await tx.transaction.create({
        data: {
          userId,
          amount: betAmount,
          type: 'BET',
          status: 'APPROVED',
          description: `Crash game - bet ${betAmount}`,
        },
      });

      // Get updated balance
      const updatedUser = await tx.user.findUnique({
        where: { id: userId },
        select: { balance: true },
      });

      return { game, newBalance: updatedUser?.balance ?? 0 };
    });

    // NOTE: In production, crashPoint would NOT be sent until game ends.
    // For MVP, we send it so the client can animate.
    return NextResponse.json({
      success: true,
      gameId: result.game.id,
      crashPoint: result.game.crashPoint,
      betAmount,
      newBalance: result.newBalance,
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_BALANCE') {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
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

      if (!game) {
        throw new Error('GAME_NOT_FOUND');
      }

      if (game.userId !== userId) {
        throw new Error('NOT_YOUR_GAME');
      }

      if (game.won) {
        throw new Error('GAME_ALREADY_RESOLVED');
      }

      // Verify cashoutMultiplier < crashPoint
      if (!game.crashPoint) {
        throw new Error('CRASH_POINT_MISSING');
      }

      if (cashoutMultiplier >= game.crashPoint) {
        throw new Error('INVALID_CASHOUT');
      }

      // Calculate payout
      const payout = Math.round(game.betAmount * cashoutMultiplier * 100) / 100;

      // Update casino game
      await tx.casinoGame.update({
        where: { id: gameId },
        data: {
          won: true,
          multiplier: cashoutMultiplier,
          payout,
        },
      });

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
          description: `Crash game win - cashed out at ${cashoutMultiplier}x`,
        },
      });

      return { payout, newBalance: updatedUser.balance };
    });

    return NextResponse.json({
      success: true,
      payout: result.payout,
      newBalance: result.newBalance,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      switch (error.message) {
        case 'GAME_NOT_FOUND':
          return NextResponse.json({ error: 'Game not found' }, { status: 404 });
        case 'NOT_YOUR_GAME':
          return NextResponse.json({ error: 'Not your game' }, { status: 403 });
        case 'GAME_ALREADY_RESOLVED':
          return NextResponse.json({ error: 'Game already resolved' }, { status: 400 });
        case 'CRASH_POINT_MISSING':
          return NextResponse.json({ error: 'Crash point missing' }, { status: 500 });
        case 'INVALID_CASHOUT':
          return NextResponse.json({ error: 'Cashout multiplier exceeds crash point' }, { status: 400 });
      }
    }
    console.error('Cashout error:', error);
    return NextResponse.json({ error: 'Failed to process cashout' }, { status: 500 });
  }
}
