import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// POST /api/casino/game - Record a casino game result + update balance
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role !== 'PLAYER') {
    return NextResponse.json({ error: 'Only players can play casino games' }, { status: 403 });
  }

  const body = await request.json();
  const { gameType, betAmount, multiplier, payout, won, crashPoint } = body;

  if (!gameType || betAmount === undefined || betAmount <= 0) {
    return NextResponse.json({ error: 'gameType and positive betAmount are required' }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // If player won, credit their balance
      if (won && payout > 0) {
        await tx.user.update({
          where: { id: user.userId },
          data: { balance: { increment: payout } },
        });
      }

      // Create casino game record
      const game = await tx.casinoGame.create({
        data: {
          userId: user.userId,
          gameType: gameType || 'crash',
          betAmount,
          multiplier: multiplier || null,
          payout: won ? payout : 0,
          crashPoint: crashPoint || null,
          won: !!won,
        },
      });

      // Create transaction record
      await tx.transaction.create({
        data: {
          userId: user.userId,
          amount: won ? payout : betAmount,
          type: won ? 'WIN' : 'BET',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `${gameType}: ${won ? 'Won' : 'Lost'} ₹${won ? payout : betAmount}`,
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          action: won ? 'CASINO_GAME_WON' : 'CASINO_GAME_LOST',
          entity: 'CasinoGame',
          entityId: game.id,
          userId: user.userId,
          details: { gameType, betAmount, multiplier, payout, won, crashPoint },
        },
      });

      // Get updated balance
      const updatedUser = await tx.user.findUnique({
        where: { id: user.userId },
        select: { balance: true },
      });

      return { game, newBalance: Number(updatedUser?.balance ?? 0) };
    });

    return NextResponse.json({ success: true, newBalance: result.newBalance });
  } catch (error) {
    console.error('Casino game error:', error);
    return NextResponse.json({ error: 'Failed to record game result' }, { status: 500 });
  }
}

// GET /api/casino/game - Fetch recent game history
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const gameType = searchParams.get('gameType');

  const where: Record<string, unknown> = { userId: user.userId };
  if (gameType) where.gameType = gameType;

  const games = await db.casinoGame.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: Math.min(limit, 100),
  });

  return NextResponse.json(
    games.map((g) => ({
      ...g,
      betAmount: Number(g.betAmount),
      multiplier: g.multiplier ? Number(g.multiplier) : null,
      payout: Number(g.payout),
      crashPoint: g.crashPoint ? Number(g.crashPoint) : null,
    }))
  );
}
