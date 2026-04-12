import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';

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
    // Players only see their own transactions
    whereClause.userId = user.userId;
  } else if (user.role === 'AGENT') {
    // Agents see their own transactions + their players' transactions
    whereClause.OR = [
      { userId: user.userId },
      { agentId: user.userId },
    ];
  }
  // SUPERADMIN sees all - no userId filter

  // Add optional filters
  if (userId && (user.role === 'SUPERADMIN' || user.role === 'AGENT')) {
    // For SUPERADMIN, allow filtering by any userId
    // For AGENT, verify the userId belongs to one of their players
    if (user.role === 'AGENT') {
      const player = await db.user.findFirst({
        where: { id: userId, agentId: user.userId },
      });
      if (player) {
        whereClause.userId = userId;
        delete whereClause.OR; // Override with specific userId
      }
    } else {
      whereClause.userId = userId;
      delete whereClause.OR;
    }
  }

  if (type) {
    whereClause.type = type;
  }
  if (status) {
    whereClause.status = status;
  }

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
    transactions,
    total,
    limit,
    offset,
  });
}
