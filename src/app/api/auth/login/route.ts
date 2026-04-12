import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyPassword, createSession, getAuthUser } from '@/lib/auth';
import { loginSchema } from '@/lib/validations';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body;

    // ── Validation ──────────────────────────────────────────────────────
    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    // ── Find user ───────────────────────────────────────────────────────
    const user = await db.user.findUnique({
      where: { username: username.trim().toLowerCase() },
      select: {
        id: true,
        username: true,
        email: true,
        passwordHash: true,
        role: true,
        balance: true,
        agentId: true,
        isActive: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Invalid username or password' },
        { status: 401 }
      );
    }

    // ── Check account active ────────────────────────────────────────────
    if (!user.isActive) {
      return NextResponse.json(
        { success: false, message: 'Account has been deactivated. Contact your agent.' },
        { status: 403 }
      );
    }

    // ── Verify password ─────────────────────────────────────────────────
    const isPasswordValid = await verifyPassword(password, user.passwordHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, message: 'Invalid username or password' },
        { status: 401 }
      );
    }

    // ── Create session ──────────────────────────────────────────────────
    await createSession({
      userId: user.id,
      username: user.username,
      role: user.role,
      agentId: user.agentId,
    });

    // ── Audit log ───────────────────────────────────────────────────────
    await db.auditLog.create({
      data: {
        action: 'LOGIN',
        entity: 'User',
        entityId: user.id,
        userId: user.id,
        details: { timestamp: new Date().toISOString() },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        balance: Number(user.balance),
        agentId: user.agentId,
      },
    });
  } catch (error) {
    console.error('[LOGIN ERROR]', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
