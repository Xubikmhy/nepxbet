import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';

// PATCH /api/topup/[id] - Approve or reject topup request (AGENT)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || user.role !== 'AGENT') {
    return NextResponse.json({ error: 'Forbidden: AGENT only' }, { status: 403 });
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
  });

  if (!topupRequest) {
    return NextResponse.json({ error: 'Topup request not found' }, { status: 404 });
  }

  if (topupRequest.status !== 'PENDING') {
    return NextResponse.json({ error: 'Request already processed' }, { status: 400 });
  }

  if (topupRequest.agentId !== user.userId) {
    return NextResponse.json({ error: 'Not your topup request to manage' }, { status: 403 });
  }

  if (action === 'reject') {
    // Simple reject: update status and set reason
    await db.topUpRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectReason: reason || 'Rejected by agent',
      },
    });

    return NextResponse.json({ success: true, message: 'Topup request rejected' });
  }

  // APPROVE - atomic transaction
  try {
    await db.$transaction(async (tx) => {
      // 1. Verify agent has sufficient balance
      const agent = await tx.user.findUnique({
        where: { id: user.userId },
        select: { balance: true },
      });

      if (!agent || agent.balance < topupRequest.amount) {
        throw new Error('INSUFFICIENT_AGENT_BALANCE');
      }

      // 2. Decrement agent balance
      await tx.user.update({
        where: { id: user.userId },
        data: { balance: { decrement: topupRequest.amount } },
      });

      // 3. Increment player balance
      await tx.user.update({
        where: { id: topupRequest.playerId },
        data: { balance: { increment: topupRequest.amount } },
      });

      // 4. Update topup request status
      await tx.topUpRequest.update({
        where: { id },
        data: { status: 'APPROVED' },
      });

      // 5. Create transaction for player (DEPOSIT)
      await tx.transaction.create({
        data: {
          userId: topupRequest.playerId,
          agentId: user.userId,
          amount: topupRequest.amount,
          type: 'DEPOSIT',
          status: 'APPROVED',
          method: topupRequest.method,
          description: `Top-up approved by agent (${topupRequest.method})`,
          proofUrl: topupRequest.proofUrl,
        },
      });

      // 6. Create transaction for agent (TRANSFER)
      await tx.transaction.create({
        data: {
          userId: user.userId,
          amount: topupRequest.amount,
          type: 'TRANSFER',
          status: 'APPROVED',
          description: `Top-up approved for player: ${topupRequest.playerName}`,
        },
      });
    });

    return NextResponse.json({ success: true, message: 'Topup request approved' });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_AGENT_BALANCE') {
      return NextResponse.json(
        { error: 'Insufficient agent balance to approve this topup' },
        { status: 400 }
      );
    }
    console.error('Topup approval error:', error);
    return NextResponse.json({ error: 'Failed to process topup request' }, { status: 500 });
  }
}
