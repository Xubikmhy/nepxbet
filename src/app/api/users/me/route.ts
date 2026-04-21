import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';

// GET /api/users/me - Return fresh user data (single source of truth for balance)
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userData = await db.user.findUnique({
    where: { id: user.userId },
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

  if (!userData) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json(userData);
}

// POST /api/users/me - Update profile (username, email only)
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { username, email } = body;

  // Build update data with only provided fields
  const updateData: { username?: string; email?: string } = {};
  if (username !== undefined) updateData.username = username;
  if (email !== undefined) updateData.email = email;

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
  }

  // Check uniqueness if changing username
  if (updateData.username) {
    const existing = await db.user.findUnique({
      where: { username: updateData.username },
    });
    if (existing && existing.id !== user.userId) {
      return NextResponse.json({ error: 'Username already taken' }, { status: 409 });
    }
  }

  // Check uniqueness if changing email
  if (updateData.email) {
    const existing = await db.user.findUnique({
      where: { email: updateData.email },
    });
    if (existing && existing.id !== user.userId) {
      return NextResponse.json({ error: 'Email already taken' }, { status: 409 });
    }
  }

  const updatedUser = await db.user.update({
    where: { id: user.userId },
    data: updateData,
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

  return NextResponse.json(updatedUser);
}

// PATCH /api/users/me - Change password
export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { currentPassword, newPassword } = body;

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: 'Current and new passwords are required' }, { status: 400 });
  }

  // Fetch full user to verify password
  const fullUser = await db.user.findUnique({
    where: { id: user.userId },
  });

  if (!fullUser) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const { verifyPassword } = await import('@/lib/auth');
  const isValid = await verifyPassword(currentPassword, fullUser.passwordHash);

  if (!isValid) {
    return NextResponse.json({ error: 'Incorrect current password' }, { status: 401 });
  }

  const passwordHash = await hashPassword(newPassword);

  await db.user.update({
    where: { id: user.userId },
    data: { passwordHash },
  });

  return NextResponse.json({ success: true, message: 'Password changed successfully' });
}
