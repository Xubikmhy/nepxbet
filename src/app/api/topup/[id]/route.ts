import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// PATCH /api/topup/[id] - Approve or reject topup request (AGENT)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !['AGENT', 'SUPERADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden: AGENT or SUPERADMIN only' }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const { action, reason } = body;

  if (action !== 'approve' && action !== 'reject') {
    return NextResponse.json({ error: 'action must be "approve" or "reject"' }, { status: 400 });
  }

  // Fetch the topup request
  const topupRequest = await db.topUpRequest.findUnique({
    where: { id },
    include: {
      player: { select: { id: true, username: true, balance: true } },
    },
  });

  if (!topupRequest) {
    return NextResponse.json({ error: 'Topup request not found' }, { status: 404 });
  }

  if (topupRequest.status !== 'PENDING') {
    return NextResponse.json({ error: 'Request already processed' }, { status: 400 });
  }

  if (user.role === 'AGENT' && topupRequest.agentId !== user.userId) {
    return NextResponse.json({ error: 'Not your topup request to manage' }, { status: 403 });
  }

  if (action === 'reject') {
    await db.$transaction(async (tx) => {
      await tx.topUpRequest.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectReason: reason || 'Rejected by agent',
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'TOPUP_REJECTED',
          entity: 'TopUpRequest',
          entityId: id,
          userId: user.userId,
          details: {
            playerId: topupRequest.playerId,
            playerName: topupRequest.playerName,
            amount: Number(topupRequest.amount),
            reason,
          },
        },
      });
    });

    return NextResponse.json({ success: true, message: 'Topup request rejected' });
  }

  // APPROVE - THE "GOLDEN TRIANGLE" atomic transaction
  try {
    const result = await db.$transaction(async (tx) => {
      // 1. PRE-CHECK: Verify agent has sufficient balance
      const agent = await tx.user.findUnique({
        where: { id: user.userId },
        select: { balance: true },
      });

      if (!agent || agent.balance.lessThan(topupRequest.amount)) {
        throw new Error(`INSUFFICIENT_AGENT_BALANCE:${agent?.balance || 0}`);
      }

      // 2. ATOMIC: Deduct agent + Credit player + Update topup
      const updatedAgent = await tx.user.update({
        where: {
          id: user.userId,
          balance: { gte: topupRequest.amount },
        },
        data: { balance: { decrement: topupRequest.amount } },
        select: { balance: true },
      });

      const updatedPlayer = await tx.user.update({
        where: { id: topupRequest.playerId },
        data: { balance: { increment: topupRequest.amount } },
        select: { balance: true },
      });

      await tx.topUpRequest.update({
        where: { id },
        data: { status: 'APPROVED' },
      });

      // 3. Create transaction for player (DEPOSIT)
      await tx.transaction.create({
        data: {
          userId: topupRequest.playerId,
          agentId: user.userId,
          amount: topupRequest.amount,
          type: 'DEPOSIT',
          status: 'APPROVED',
          method: topupRequest.method,
          resolvedAt: new Date(),
          description: `Top-up approved by agent (${topupRequest.method})`,
          proofUrl: topupRequest.proofUrl,
        },
      });

      // 4. Create transaction for agent (TRANSFER)
      await tx.transaction.create({
        data: {
          userId: user.userId,
          amount: topupRequest.amount,
          type: 'TRANSFER',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `Top-up approved for player: ${topupRequest.playerName}`,
        },
      });

      // 5. Audit log
      await tx.auditLog.create({
        data: {
          action: 'TOPUP_APPROVED',
          entity: 'TopUpRequest',
          entityId: id,
          userId: user.userId,
          details: {
            playerId: topupRequest.playerId,
            playerName: topupRequest.playerName,
            amount: Number(topupRequest.amount),
            agentPreviousBalance: Number(agent.balance),
            agentNewBalance: Number(updatedAgent.balance),
            playerPreviousBalance: topupRequest.player ? Number(topupRequest.player.balance) : 0,
            playerNewBalance: Number(updatedPlayer.balance),
          },
        },
      });

      return {
        newAgentBalance: Number(updatedAgent.balance),
        newPlayerBalance: Number(updatedPlayer.balance),
      };
    });

    return NextResponse.json({ success: true, message: 'Topup request approved', ...result });
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message.startsWith('INSUFFICIENT_AGENT_BALANCE')) {
        const available = error.message.split(':')[1];
        return NextResponse.json(
          { error: `Insufficient agent balance. Available: ₹${available}` },
          { status: 400 }
        );
      }
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Balance changed during approval. Please retry.' },
        { status: 409 }
      );
    }

    console.error('Topup approval error:', error);
    return NextResponse.json({ error: 'Failed to process topup request' }, { status: 500 });
  }
}
