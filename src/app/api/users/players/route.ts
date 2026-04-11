import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/users/players - List players (AGENT sees own, SUPERADMIN sees all)
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || (user.role !== 'AGENT' && user.role !== 'SUPERADMIN')) {
    return NextResponse.json({ error: 'Forbidden: AGENT or SUPERADMIN only' }, { status: 403 });
  }

  const whereClause: Record<string, unknown> = { role: 'PLAYER' };

  if (user.role === 'AGENT') {
    whereClause.agentId = user.userId;
  }

  const players = await db.user.findMany({
    where: whereClause,
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      balance: true,
      agentId: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(players);
}

// POST /api/users/players - Create player (AGENT or SUPERADMIN)
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || (user.role !== 'AGENT' && user.role !== 'SUPERADMIN')) {
    return NextResponse.json({ error: 'Forbidden: AGENT or SUPERADMIN only' }, { status: 403 });
  }

  const body = await request.json();
  const { username, email, password, agentId } = body;

  if (!username || !email || !password) {
    return NextResponse.json({ error: 'username, email, and password are required' }, { status: 400 });
  }

  // Check uniqueness
  const existingUser = await db.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });
  if (existingUser) {
    return NextResponse.json({ error: 'Username or email already taken' }, { status: 409 });
  }

  // Determine agentId: SUPERADMIN can specify, AGENT uses own id
  let playerAgentId = user.userId;
  if (user.role === 'SUPERADMIN' && agentId) {
    // Verify the specified agent exists and is an AGENT
    const agent = await db.user.findUnique({
      where: { id: agentId, role: 'AGENT' },
    });
    if (!agent) {
      return NextResponse.json({ error: 'Specified agent not found' }, { status: 400 });
    }
    playerAgentId = agentId;
  }

  const passwordHash = await hashPassword(password);

  const player = await db.user.create({
    data: {
      username,
      email,
      passwordHash,
      role: 'PLAYER',
      balance: 0,
      agentId: playerAgentId,
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      balance: true,
      agentId: true,
      createdAt: true,
    },
  });

  return NextResponse.json(player, { status: 201 });
}
