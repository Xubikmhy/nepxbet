import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/users/agents - List all agents (SUPERADMIN only)
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || user.role !== 'SUPERADMIN') {
    return NextResponse.json({ error: 'Forbidden: SUPERADMIN only' }, { status: 403 });
  }

  const agents = await db.user.findMany({
    where: { role: 'AGENT' },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      balance: true,
      createdAt: true,
      _count: {
        select: { players: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(agents);
}

// POST /api/users/agents - Create new agent (SUPERADMIN only)
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || user.role !== 'SUPERADMIN') {
    return NextResponse.json({ error: 'Forbidden: SUPERADMIN only' }, { status: 403 });
  }

  const body = await request.json();
  const { username, email, password } = body;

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

  const passwordHash = await hashPassword(password);

  const agent = await db.user.create({
    data: {
      username,
      email,
      passwordHash,
      role: 'AGENT',
      balance: 50000,
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      balance: true,
      createdAt: true,
    },
  });

  return NextResponse.json(agent, { status: 201 });
}
