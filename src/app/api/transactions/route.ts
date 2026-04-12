import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// GET /api/transactions - List transactions with filtering and pagination
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  const type = searchParams.get('type');
  const status = searchParams.get('status');
  const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
  const offset = parseInt(searchParams.get('offset') || '0', 10);

  // Build where clause based on role
  const whereClause: Record<string, unknown> = {};

  if (user.role === 'PLAYER') {
    whereClause.userId = user.userId;
  } else if (user.role === 'AGENT') {
    whereClause.OR = [
      { userId: user.userId },
      { agentId: user.userId },
    ];
  }

  if (userId && (user.role === 'SUPERADMIN' || user.role === 'AGENT')) {
    if (user.role === 'AGENT') {
      const player = await db.user.findFirst({
        where: { id: userId, agentId: user.userId },
      });
      if (player) {
        whereClause.userId = userId;
        delete whereClause.OR;
      }
    } else {
      whereClause.userId = userId;
      delete whereClause.OR;
    }
  }

  if (type) whereClause.type = type;
  if (status) whereClause.status = status;

  const [transactions, total] = await Promise.all([
    db.transaction.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    db.transaction.count({ where: whereClause }),
  ]);

  return NextResponse.json({
    transactions: transactions.map((tx) => ({
      ...tx,
      amount: Number(tx.amount),
    })),
    total,
    limit,
    offset,
  });
}

// POST /api/transactions - Approve or reject a transaction (AGENT/SUPERADMIN)
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!['AGENT', 'SUPERADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Only agents can approve/reject transactions' }, { status: 403 });
  }

  const body = await request.json();
  const { transactionId, action, note } = body;

  if (!transactionId || !action || !['APPROVE', 'REJECT'].includes(action)) {
    return NextResponse.json(
      { error: 'transactionId and action (APPROVE/REJECT) are required' },
      { status: 400 }
    );
  }

  try {
    // Fetch the transaction
    const transaction = await db.transaction.findUnique({
      where: { id: transactionId },
      include: {
        user: { select: { id: true, username: true, balance: true, agentId: true } },
      },
    });

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Verify ownership (AGENT can only manage their players' transactions)
    if (user.role === 'AGENT') {
      if (transaction.agentId !== user.userId) {
        return NextResponse.json({ error: 'Not authorized to manage this transaction' }, { status: 403 });
      }
    }

    if (transaction.status !== 'PENDING') {
      return NextResponse.json(
        { error: `Transaction already ${transaction.status.toLowerCase()}` },
        { status: 400 }
      );
    }

    // ─── REJECTION PATH ────────────────────────────────────────────────
    if (action === 'REJECT') {
      await db.$transaction(async (tx) => {
        await tx.transaction.update({
          where: { id: transactionId },
          data: {
            status: 'REJECTED',
            description: note || 'Rejected by agent',
            resolvedAt: new Date(),
          },
        });

        await tx.auditLog.create({
          data: {
            action: 'TRANSACTION_REJECTED',
            entity: 'Transaction',
            entityId: transactionId,
            userId: user.userId,
            details: {
              type: transaction.type,
              amount: Number(transaction.amount),
              playerId: transaction.userId,
              note,
            },
          },
        });
      });

      return NextResponse.json({
        success: true,
        message: 'Transaction rejected',
      });
    }

    // ─── APPROVAL PATH — THE "GOLDEN TRIANGLE" ──────────────────────────
    // ATOMIC: All operations succeed or ALL fail

    if (transaction.type === 'DEPOSIT') {
      // DEPOSIT APPROVAL: Agent balance DECREASES, Player balance INCREASES
      const agentId = transaction.agentId || transaction.user.agentId;

      if (!agentId) {
        return NextResponse.json({ error: 'No agent assigned for this deposit' }, { status: 400 });
      }

      // PRE-CHECK: Verify agent has enough balance
      const agent = await db.user.findUnique({
        where: { id: agentId },
        select: { balance: true },
      });

      if (!agent || agent.balance.lessThan(transaction.amount)) {
        return NextResponse.json(
          { error: `Insufficient agent balance. Available: ₹${agent?.balance || 0}` },
          { status: 400 }
        );
      }

      const result = await db.$transaction(async (tx) => {
        // Step 1: Deduct from Agent
        const updatedAgent = await tx.user.update({
          where: {
            id: agentId,
            balance: { gte: transaction.amount },
          },
          data: { balance: { decrement: transaction.amount } },
          select: { balance: true },
        });

        // Step 2: Credit to Player
        const updatedPlayer = await tx.user.update({
          where: { id: transaction.userId },
          data: { balance: { increment: transaction.amount } },
          select: { balance: true },
        });

        // Step 3: Mark Transaction as APPROVED
        await tx.transaction.update({
          where: { id: transactionId },
          data: {
            status: 'APPROVED',
            description: note || 'Approved by agent',
            resolvedAt: new Date(),
          },
        });

        // Step 4: Audit log
        await tx.auditLog.create({
          data: {
            action: 'DEPOSIT_APPROVED',
            entity: 'Transaction',
            entityId: transactionId,
            userId: user.userId,
            details: {
              amount: Number(transaction.amount),
              playerId: transaction.userId,
              playerUsername: transaction.user.username,
              agentPreviousBalance: Number(agent.balance),
              agentNewBalance: Number(updatedAgent.balance),
              playerPreviousBalance: Number(transaction.user.balance),
              playerNewBalance: Number(updatedPlayer.balance),
            },
          },
        });

        return {
          newAgentBalance: Number(updatedAgent.balance),
          newPlayerBalance: Number(updatedPlayer.balance),
        };
      });

      return NextResponse.json({ success: true, ...result });

    } else if (transaction.type === 'WITHDRAW') {
      // WITHDRAWAL APPROVAL: Player balance DECREASES, Agent balance INCREASES
      const agentId = transaction.agentId || transaction.user.agentId;

      if (!agentId) {
        return NextResponse.json({ error: 'No agent assigned' }, { status: 400 });
      }

      const result = await db.$transaction(async (tx) => {
        const updatedPlayer = await tx.user.update({
          where: {
            id: transaction.userId,
            balance: { gte: transaction.amount },
          },
          data: { balance: { decrement: transaction.amount } },
          select: { balance: true },
        });

        const updatedAgent = await tx.user.update({
          where: { id: agentId },
          data: { balance: { increment: transaction.amount } },
          select: { balance: true },
        });

        await tx.transaction.update({
          where: { id: transactionId },
          data: {
            status: 'APPROVED',
            description: note || 'Withdrawal approved',
            resolvedAt: new Date(),
          },
        });

        await tx.auditLog.create({
          data: {
            action: 'WITHDRAWAL_APPROVED',
            entity: 'Transaction',
            entityId: transactionId,
            userId: user.userId,
            details: {
              amount: Number(transaction.amount),
              playerId: transaction.userId,
            },
          },
        });

        return {
          newAgentBalance: Number(updatedAgent.balance),
          newPlayerBalance: Number(updatedPlayer.balance),
        };
      });

      return NextResponse.json({ success: true, ...result });
    }

    return NextResponse.json({ error: 'Cannot approve this transaction type' }, { status: 400 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Balance check failed — concurrent modification detected. Please retry.' },
        { status: 409 }
      );
    }
    console.error('Transaction approval error:', error);
    return NextResponse.json({ error: 'Failed to process transaction' }, { status: 500 });
  }
}
