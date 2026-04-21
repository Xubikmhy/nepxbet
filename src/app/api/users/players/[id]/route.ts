import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !['AGENT', 'SUPERADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const player = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      balance: true,
      agentId: true,
      isActive: true,
      createdAt: true,
    }
  });

  if (!player || player.role !== 'PLAYER') {
    return NextResponse.json({ error: 'Player not found' }, { status: 404 });
  }

  // Security check: Agents can only see their own players
  if (user.role === 'AGENT' && player.agentId !== user.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json(player);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !['AGENT', 'SUPERADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const { username, email, password, isActive } = body;

  const player = await db.user.findUnique({ where: { id } });
  if (!player || player.role !== 'PLAYER') {
    return NextResponse.json({ error: 'Player not found' }, { status: 404 });
  }

  if (user.role === 'AGENT' && player.agentId !== user.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const updateData: any = {};
  if (username) updateData.username = username;
  if (email) updateData.email = email;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (password) {
    updateData.passwordHash = await hashPassword(password);
  }

  const updated = await db.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      balance: true,
      isActive: true,
    }
  });

  return NextResponse.json(updated);
}
