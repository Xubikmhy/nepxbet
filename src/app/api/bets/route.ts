import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/bets - List user's bets
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const bets = await db.bet.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(bets);
}

// POST /api/bets - Place a bet (SERVER-SIDE VALIDATION with atomic transaction)
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role !== 'PLAYER') {
    return NextResponse.json({ error: 'Only players can place bets' }, { status: 403 });
  }

  const body = await request.json();
  const { betType, selections, totalStake, totalOdds, potentialPayout } = body;

  if (!betType || !selections || !totalStake || !totalOdds || !potentialPayout) {
    return NextResponse.json(
      { error: 'betType, selections, totalStake, totalOdds, and potentialPayout are required' },
      { status: 400 }
    );
  }

  if (totalStake <= 0) {
    return NextResponse.json({ error: 'Stake must be positive' }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // 1. Read current balance
      const userData = await tx.user.findUnique({
        where: { id: user.userId },
        select: { balance: true },
      });

      if (!userData || userData.balance < totalStake) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      // 2. Deduct balance
      const updatedUser = await tx.user.update({
        where: { id: user.userId },
        data: { balance: { decrement: totalStake } },
        select: { balance: true },
      });

      // 3. Create bet record
      const bet = await tx.bet.create({
        data: {
          userId: user.userId,
          betType,
          selectionData: JSON.stringify(selections),
          totalStake,
          totalOdds,
          potentialPayout,
          status: 'OPEN',
        },
      });

      // 4. Create transaction record
      await tx.transaction.create({
        data: {
          userId: user.userId,
          amount: totalStake,
          type: 'BET',
          status: 'APPROVED',
          description: `Bet placed: ${betType} - ${selections.length} selection(s)`,
        },
      });

      return { bet, newBalance: updatedUser.balance };
    });

    return NextResponse.json({ success: true, bet: result.bet, newBalance: result.newBalance });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_BALANCE') {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
    }
    console.error('Bet placement error:', error);
    return NextResponse.json({ error: 'Failed to place bet' }, { status: 500 });
  }
}
