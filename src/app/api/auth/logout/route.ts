import { NextResponse } from 'next/server';
import { destroySession, getAuthUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST() {
  try {
    const session = await getAuthUser();

    if (session) {
      await db.auditLog.create({
        data: {
          action: 'LOGOUT',
          entity: 'User',
          entityId: session.userId,
          userId: session.userId,
        },
      });
    }

    await destroySession();

    return NextResponse.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('[LOGOUT ERROR]', error);
    // Still destroy session even if audit fails
    await destroySession().catch(() => {});
    return NextResponse.json({ success: true, message: 'Logged out' });
  }
}
