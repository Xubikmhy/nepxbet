import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/topup - List topup requests (AGENT sees their players' requests)
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || user.role !== 'AGENT') {
    return NextResponse.json({ error: 'Forbidden: AGENT only' }, { status: 403 });
  }

  const topups = await db.topUpRequest.findMany({
    where: { agentId: user.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      player: {
        select: { id: true, username: true },
      },
    },
  });

  return NextResponse.json(topups);
}

// POST /api/topup - Create topup request (PLAYER or AGENT)
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || (user.role !== 'PLAYER' && user.role !== 'AGENT')) {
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
    return NextResponse.json(topupRequest, { status: 201 });
  }

  // PLAYER creates topup for themselves
  const userData = await db.user.findUnique({
    where: { id: user.userId },
    select: { agentId: true, username: true },
  });

  if (!userData || !userData.agentId) {
    return NextResponse.json({ error: 'No agent assigned' }, { status: 400 });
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

  return NextResponse.json(topupRequest, { status: 201 });
}
