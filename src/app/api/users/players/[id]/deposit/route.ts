import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

/**
 * POST /api/users/players/[id]/deposit
 * Direct top-up from Admin/Agent balance to Player balance.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const initiator = await getAuthUser(request);
  if (!initiator || !['AGENT', 'SUPERADMIN'].includes(initiator.role)) {
    return NextResponse.json({ error: 'Unauthorized: Staff only' }, { status: 401 });
  }

  const { id: playerId } = await params;
  const body = await request.json();
  const { amount, note } = body;

  const depositAmount = parseFloat(String(amount));
  if (isNaN(depositAmount) || depositAmount <= 0) {
    return NextResponse.json({ error: 'Valid positive amount is required' }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // 1. Verify Player
      const player = await tx.user.findUnique({
        where: { id: playerId, role: 'PLAYER' },
        select: { id: true, username: true, agentId: true, balance: true }
      });

      if (!player) throw new Error('PLAYER_NOT_FOUND');

      // Security: Agents can only deposit into their own players
      if (initiator.role === 'AGENT' && player.agentId !== initiator.userId) {
        throw new Error('FORBIDDEN_PLAYER');
      }

      // 2. Verify Initiator Balance
      const staff = await tx.user.findUnique({
        where: { id: initiator.userId },
        select: { id: true, balance: true, username: true }
      });

      if (!staff || staff.balance.lessThan(depositAmount)) {
        throw new Error(`INSUFFICIENT_BALANCE:${staff?.balance || 0}`);
      }

      // 3. Perform Transfer
      const updatedStaff = await tx.user.update({
        where: { id: initiator.userId },
        data: { balance: { decrement: depositAmount } },
        select: { balance: true }
      });

      const updatedPlayer = await tx.user.update({
        where: { id: playerId },
        data: { balance: { increment: depositAmount } },
        select: { balance: true }
      });

      // 4. Record as Transactions
      await tx.transaction.create({
        data: {
          userId: playerId,
          agentId: initiator.userId,
          amount: depositAmount,
          type: 'DEPOSIT',
          status: 'APPROVED',
          method: 'DIRECT_TRANSFER',
          resolvedAt: new Date(),
          description: note || `Direct deposit from ${initiator.role}: ${staff.username}`,
        }
      });

      await tx.transaction.create({
        data: {
          userId: initiator.userId,
          amount: depositAmount,
          type: 'TRANSFER',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `Direct deposit into player: ${player.username}`,
        }
      });

      // 5. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'DIRECT_DEPOSIT',
          entity: 'User',
          entityId: playerId,
          userId: initiator.userId,
          details: {
            amount: depositAmount,
            player: player.username,
            initiator: staff.username,
            initiatorNewBalance: Number(updatedStaff.balance),
            playerNewBalance: Number(updatedPlayer.balance),
          }
        }
      });

      return {
        newInitiatorBalance: Number(updatedStaff.balance),
        newPlayerBalance: Number(updatedPlayer.balance),
      };
    });

    return NextResponse.json({
      success: true,
      message: `Successfully deposited ₹${depositAmount} into ${playerId}`,
      ...result
    });

  } catch (error: any) {
    console.error('[DIRECT DEPOSIT ERROR]', error);
    if (error.message === 'PLAYER_NOT_FOUND') return NextResponse.json({ error: 'Player not found' }, { status: 404 });
    if (error.message === 'FORBIDDEN_PLAYER') return NextResponse.json({ error: 'You do not have permission to top up this player' }, { status: 403 });
    if (error.message.startsWith('INSUFFICIENT_BALANCE')) {
      return NextResponse.json({ error: 'Your balance is insufficient for this deposit' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
