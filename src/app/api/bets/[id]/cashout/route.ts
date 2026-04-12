import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role !== 'PLAYER') {
    return NextResponse.json({ error: 'Only players can cash out bets' }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const { multiplier } = body;

  if (!multiplier || multiplier < 0.50 || multiplier > 1.00) {
    return NextResponse.json({ error: 'Multiplier must be between 0.50 and 1.00' }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      const bet = await tx.bet.findUnique({ where: { id } });

      if (!bet) throw new Error('BET_NOT_FOUND');
      if (bet.userId !== user.userId) throw new Error('NOT_YOUR_BET');
      if (bet.status !== 'OPEN') throw new Error('BET_NOT_OPEN');

      const cashoutAmount = Math.round(Number(bet.potentialPayout) * multiplier * 100) / 100;

      // Update bet
      await tx.bet.update({
        where: { id },
        data: {
          status: 'CASHED_OUT',
          cashedOutAt: multiplier,
          settledAt: new Date(),
        },
      });

      // Credit user
      const updatedUser = await tx.user.update({
        where: { id: user.userId },
        data: { balance: { increment: cashoutAmount } },
        select: { balance: true },
      });

      // Create WIN transaction
      await tx.transaction.create({
        data: {
          userId: user.userId,
          amount: cashoutAmount,
          type: 'WIN',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `Cash out: ${bet.betType} bet (multiplier ${multiplier.toFixed(2)}x)`,
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          action: 'BET_CASHED_OUT',
          entity: 'Bet',
          entityId: id,
          userId: user.userId,
          details: {
            betType: bet.betType,
            potentialPayout: Number(bet.potentialPayout),
            cashoutMultiplier: multiplier,
            cashoutAmount,
          },
        },
      });

      return { cashoutAmount, newBalance: Number(updatedUser.balance) };
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: unknown) {
    if (error instanceof Error) {
      switch (error.message) {
        case 'BET_NOT_FOUND':
          return NextResponse.json({ error: 'Bet not found' }, { status: 404 });
        case 'NOT_YOUR_BET':
          return NextResponse.json({ error: 'Not your bet' }, { status: 403 });
        case 'BET_NOT_OPEN':
          return NextResponse.json({ error: 'Bet is not pending' }, { status: 400 });
      }
    }
    console.error('Cash out error:', error);
    return NextResponse.json({ error: 'Failed to process cash out' }, { status: 500 });
  }
}
