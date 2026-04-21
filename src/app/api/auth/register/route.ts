import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, createSession } from '@/lib/auth';
import { registerSchema } from '@/lib/validations';

const STARTING_BALANCE: Record<string, number> = {
  SUPERADMIN: 100000,
  AGENT: 50000,
  PLAYER: 1000,
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, email, password, role, agentId } = body;

    // ── Validation ──────────────────────────────────────────────────────
    const parsed = registerSchema.safeParse({ username, email, password, role, agentId });
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const userRole = parsed.data.role || 'PLAYER';

    // ── Agent validation ────────────────────────────────────────────────
    if (agentId) {
      const agent = await db.user.findUnique({ where: { id: agentId } });
      if (!agent) {
        return NextResponse.json(
          { success: false, message: 'Agent not found' },
          { status: 400 }
        );
      }
      if (!['AGENT', 'SUPERADMIN'].includes(agent.role)) {
        return NextResponse.json(
          { success: false, message: 'The specified agent does not have a valid agent role' },
          { status: 400 }
        );
      }
    }

    // ── Uniqueness check ────────────────────────────────────────────────
    const existingUsername = await db.user.findUnique({ where: { username: username.trim().toLowerCase() } });
    if (existingUsername) {
      return NextResponse.json(
        { success: false, message: 'Username already taken' },
        { status: 409 }
      );
    }

    const existingEmail = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, message: 'Email already registered' },
        { status: 409 }
      );
    }

    // ── Create user ─────────────────────────────────────────────────────
    const passwordHash = await hashPassword(password);
    const balance = STARTING_BALANCE[userRole] ?? STARTING_BALANCE.PLAYER;

    const user = await db.user.create({
      data: {
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        passwordHash,
        role: userRole,
        balance,
        agentId: agentId || null,
      },
    });

    // ── Welcome deposit transaction ─────────────────────────────────────
    await db.transaction.create({
      data: {
        userId: user.id,
        agentId: agentId || null,
        amount: balance,
        type: 'DEPOSIT',
        status: 'APPROVED',
        resolvedAt: new Date(),
        description: 'Welcome bonus — starting balance',
      },
    });

    // ── Audit log ───────────────────────────────────────────────────────
    await db.auditLog.create({
      data: {
        action: 'REGISTER',
        entity: 'User',
        entityId: user.id,
        userId: user.id,
        details: { role: user.role, startingBalance: balance },
      },
    });

    // ── Create session ──────────────────────────────────────────────────
    await createSession({
      userId: user.id,
      username: user.username,
      role: user.role,
      agentId: user.agentId,
    });

    return NextResponse.json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        balance: Number(user.balance),
        agentId: user.agentId,
      },
    });
  } catch (error: any) {
    console.error('[REGISTER ERROR]', {
      message: error.message,
      stack: error.stack,
      code: error.code,
      meta: error.meta,
    });
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
