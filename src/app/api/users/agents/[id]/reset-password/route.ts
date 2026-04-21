import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';

/**
 * PATCH /api/users/agents/[id]/reset-password
 * Admin force reset agent password.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const initiator = await getAuthUser(request);
  if (!initiator || initiator.role !== 'SUPERADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: agentId } = await params;
  const body = await request.json();
  const { newPassword } = body;

  if (!newPassword || newPassword.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
  }

  try {
    const agent = await db.user.findUnique({
      where: { id: agentId, role: 'AGENT' },
    });

    if (!agent) return NextResponse.json({ error: 'Agent not found' }, { status: 404 });

    const hashedPassword = await hashPassword(newPassword);
    await db.user.update({
      where: { id: agentId },
      data: { password: hashedPassword }
    });

    // Audit Log
    await db.auditLog.create({
      data: {
        action: 'AGENT_PASSWORD_RESET',
        entity: 'User',
        entityId: agentId,
        userId: initiator.userId,
        details: { initiator: initiator.username }
      }
    });

    return NextResponse.json({ success: true, message: 'Agent password reset successfully' });

  } catch (error) {
    console.error('[AGENT PASSWORD RESET ERROR]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
