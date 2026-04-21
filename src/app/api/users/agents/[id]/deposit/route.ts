import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

/**
 * POST /api/users/agents/[id]/deposit
 * Direct top-up from Admin balance to Agent balance.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const initiator = await getAuthUser(request);
  if (!initiator || initiator.role !== 'SUPERADMIN') {
    return NextResponse.json({ error: 'Unauthorized: SUPERADMIN only' }, { status: 401 });
  }

  const { id: agentId } = await params;
  const body = await request.json();
  const { amount, note } = body;

  const depositAmount = parseFloat(String(amount));
  if (isNaN(depositAmount) || depositAmount <= 0) {
    return NextResponse.json({ error: 'Valid positive amount is required' }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // 1. Verify Agent
      const agent = await tx.user.findUnique({
        where: { id: agentId, role: 'AGENT' },
        select: { id: true, username: true, balance: true }
      });

      if (!agent) throw new Error('AGENT_NOT_FOUND');

      // 2. Verify Admin Balance
      const admin = await tx.user.findUnique({
        where: { id: initiator.userId },
        select: { id: true, balance: true, username: true }
      });

      if (!admin || admin.balance.lessThan(depositAmount)) {
        throw new Error(`INSUFFICIENT_BALANCE:${admin?.balance || 0}`);
      }

      // 3. Perform Transfer
      const updatedAdmin = await tx.user.update({
        where: { id: initiator.userId },
        data: { balance: { decrement: depositAmount } },
        select: { balance: true }
      });

      const updatedAgent = await tx.user.update({
        where: { id: agentId },
        data: { balance: { increment: depositAmount } },
        select: { balance: true }
      });

      // 4. Record as Transactions
      await tx.transaction.create({
        data: {
          userId: agentId,
          amount: depositAmount,
          type: 'DEPOSIT',
          status: 'APPROVED',
          method: 'ADMIN_DIRECT',
          resolvedAt: new Date(),
          description: note || `Direct deposit from SUPERADMIN: ${admin.username}`,
        }
      });

      await tx.transaction.create({
        data: {
          userId: initiator.userId,
          amount: depositAmount,
          type: 'TRANSFER',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: `Direct deposit into agent: ${agent.username}`,
        }
      });

      // 5. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'AGENT_DIRECT_DEPOSIT',
          entity: 'User',
          entityId: agentId,
          userId: initiator.userId,
          details: {
            amount: depositAmount,
            agent: agent.username,
            initiator: admin.username,
            adminNewBalance: Number(updatedAdmin.balance),
            agentNewBalance: Number(updatedAgent.balance),
          }
        }
      });

      return {
        newAdminBalance: Number(updatedAdmin.balance),
        newAgentBalance: Number(updatedAgent.balance),
      };
    });

    return NextResponse.json({
      success: true,
      message: `Successfully deposited ₹${depositAmount} into agent ${agentId}`,
      ...result
    });

  } catch (error: any) {
    console.error('[AGENT DEPOSIT ERROR]', error);
    if (error.message === 'AGENT_NOT_FOUND') return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    if (error.message.startsWith('INSUFFICIENT_BALANCE')) {
      return NextResponse.json({ error: 'Your balance is insufficient for this deposit' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
