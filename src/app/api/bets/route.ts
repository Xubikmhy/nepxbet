import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// GET /api/bets - List user's bets
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const skip = (page - 1) * limit;

  const [bets, total] = await Promise.all([
    db.bet.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    db.bet.count({ where: { userId: user.userId } }),
  ]);

  return NextResponse.json({
    bets: bets.map((b) => ({
      ...b,
      totalStake: Number(b.totalStake),
      totalOdds: Number(b.totalOdds),
      potentialPayout: Number(b.potentialPayout),
      crashPoint: b.crashPoint ? Number(b.crashPoint) : null,
      cashedOutAt: b.cashedOutAt ? Number(b.cashedOutAt) : null,
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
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
      // 1. Read current balance — SERVER NEVER TRUSTS CLIENT
      const userData = await tx.user.findUnique({
        where: { id: user.userId },
        select: { balance: true, isActive: true },
      });

      if (!userData || !userData.isActive) {
        throw new Error('USER_NOT_FOUND');
      }

      if (userData.balance.lessThan(totalStake)) {
        throw new Error(`INSUFFICIENT_BALANCE:${userData.balance}`);
      }

      // 2. Deduct balance with optimistic lock
      const updatedUser = await tx.user.update({
        where: {
          id: user.userId,
          balance: { gte: new Prisma.Decimal(totalStake) },
        },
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
          gameType: 'sports',
        },
      });

      // 4. Create transaction record
      await tx.transaction.create({
        data: {
          userId: user.userId,
          amount: totalStake,
          type: 'BET',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `Bet placed: ${betType} - ${selections.length} selection(s)`,
        },
      });

      // 5. Audit log
      await tx.auditLog.create({
        data: {
          action: 'BET_PLACED',
          entity: 'Bet',
          entityId: bet.id,
          userId: user.userId,
          details: {
            betType,
            totalStake,
            totalOdds,
            potentialPayout,
            selectionCount: selections.length,
            balanceBefore: Number(userData.balance),
            balanceAfter: Number(updatedUser.balance),
          },
        },
      });

      return { bet, newBalance: Number(updatedUser.balance) };
    });

    return NextResponse.json({
      success: true,
      bet: {
        ...result.bet,
        totalStake: Number(result.bet.totalStake),
        totalOdds: Number(result.bet.totalOdds),
        potentialPayout: Number(result.bet.potentialPayout),
        crashPoint: result.bet.crashPoint ? Number(result.bet.crashPoint) : null,
        cashedOutAt: result.bet.cashedOutAt ? Number(result.bet.cashedOutAt) : null,
      },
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

    console.error('Bet placement error:', error);
    return NextResponse.json({ error: 'Failed to place bet' }, { status: 500 });
  }
}
