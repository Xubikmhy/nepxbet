import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// GET /api/topup - List topup requests (AGENT sees their players' requests)
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !['AGENT', 'SUPERADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden: AGENT or SUPERADMIN only' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');

  const whereClause: Record<string, unknown> = {};

  if (user.role === 'AGENT') {
    whereClause.agentId = user.userId;
  }

  if (status) {
    whereClause.status = status;
  }

  const topups = await db.topUpRequest.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    include: {
      player: {
        select: { id: true, username: true, balance: true },
      },
    },
    take: 50,
  });

  return NextResponse.json(
    topups.map((t) => ({
      ...t,
      amount: Number(t.amount),
      playerBalance: t.player ? Number(t.player.balance) : 0,
    }))
  );
}

// POST /api/topup - Create topup request (PLAYER or AGENT)
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !['PLAYER', 'AGENT'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden: PLAYER or AGENT only' }, { status: 403 });
  }

  const body = await request.json();
  const { amount, method, proofDataUrl, playerId } = body;

  if (!amount || !method) {
    return NextResponse.json({ error: 'amount and method are required' }, { status: 400 });
  }

  if (amount <= 0) {
    return NextResponse.json({ error: 'Amount must be positive' }, { status: 400 });
  }

  // AGENT creates topup on behalf of a player
  if (user.role === 'AGENT') {
    if (!playerId) {
      return NextResponse.json({ error: 'playerId is required for agent' }, { status: 400 });
    }
    const player = await db.user.findFirst({
      where: { id: playerId, agentId: user.userId, role: 'PLAYER' },
      select: { id: true, username: true, agentId: true },
    });
    if (!player || !player.agentId) {
      return NextResponse.json({ error: 'Player not found or not assigned to you' }, { status: 403 });
    }

    // Check for duplicate pending deposits (prevent spam)
    const existingPending = await db.topUpRequest.count({
      where: { playerId: player.id, status: 'PENDING' },
    });
    if (existingPending >= 3) {
      return NextResponse.json(
        { error: 'Too many pending deposit requests. Please wait for approval.' },
        { status: 429 }
      );
    }

    const topupRequest = await db.topUpRequest.create({
      data: {
        playerId: player.id,
        agentId: user.userId,
        playerName: player.username,
        amount,
        method,
        proofUrl: proofDataUrl || null,
        status: 'PENDING',
      },
    });

    // Audit log
    await db.auditLog.create({
      data: {
        action: 'TOPUP_REQUESTED_BY_AGENT',
        entity: 'TopUpRequest',
        entityId: topupRequest.id,
        userId: user.userId,
        details: { playerId: player.id, amount, method },
      },
    });

    return NextResponse.json({ ...topupRequest, amount: Number(topupRequest.amount) }, { status: 201 });
  }

  // PLAYER creates topup for themselves
  const userData = await db.user.findUnique({
    where: { id: user.userId },
    select: { agentId: true, username: true },
  });

  if (!userData || !userData.agentId) {
    return NextResponse.json({ error: 'No agent assigned' }, { status: 400 });
  }

  // Check for duplicate pending deposits (prevent spam)
  const existingPending = await db.topUpRequest.count({
    where: { playerId: user.userId, status: 'PENDING' },
  });
  if (existingPending >= 3) {
    return NextResponse.json(
      { error: 'Too many pending deposit requests. Please wait for approval.' },
      { status: 429 }
    );
  }

  const topupRequest = await db.topUpRequest.create({
    data: {
      playerId: user.userId,
      agentId: userData.agentId,
      playerName: userData.username,
      amount,
      method,
      proofUrl: proofDataUrl || null,
      status: 'PENDING',
    },
  });

  // Audit log
  await db.auditLog.create({
    data: {
      action: 'TOPUP_REQUESTED',
      entity: 'TopUpRequest',
      entityId: topupRequest.id,
      userId: user.userId,
      details: { amount, method },
    },
  });

  return NextResponse.json({ ...topupRequest, amount: Number(topupRequest.amount) }, { status: 201 });
}
