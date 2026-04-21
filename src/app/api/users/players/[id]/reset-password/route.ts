import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';

/**
 * PATCH /api/users/players/[id]/reset-password
 * Admin/Agent force reset player password.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const initiator = await getAuthUser(request);
  if (!initiator || (initiator.role !== 'SUPERADMIN' && initiator.role !== 'AGENT')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: playerId } = await params;
  const body = await request.json();
  const { newPassword } = body;

  if (!newPassword || newPassword.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
  }

  try {
    // Verify permission
    const player = await db.user.findUnique({
      where: { id: playerId, role: 'PLAYER' },
    });

    if (!player) return NextResponse.json({ error: 'Player not found' }, { status: 404 });

    // Agents can only reset their own players
    if (initiator.role === 'AGENT' && player.agentId !== initiator.userId) {
      return NextResponse.json({ error: 'Forbidden: This player does not belong to your agency' }, { status: 403 });
    }

    const hashedPassword = await hashPassword(newPassword);
    await db.user.update({
      where: { id: playerId },
      data: { password: hashedPassword }
    });

    // Audit Log
    await db.auditLog.create({
      data: {
        action: 'PLAYER_PASSWORD_RESET',
        entity: 'User',
        entityId: playerId,
        userId: initiator.userId,
        details: { initiator: initiator.username }
      }
    });

    return NextResponse.json({ success: true, message: 'Password reset successfully' });

  } catch (error) {
    console.error('[PASSWORD RESET ERROR]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
