import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, createToken } from '@/lib/auth';

const STARTING_BALANCE: Record<string, number> = {
  SUPERADMIN: 100000,
  AGENT: 50000,
  PLAYER: 1000,
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, email, password, role, agentId } = body;

    // ── Validation ──────────────────────────────────────────────────────────
    if (!username || typeof username !== 'string' || username.trim().length < 3) {
      return NextResponse.json(
        { success: false, message: 'Username must be at least 3 characters' },
        { status: 400 }
      );
    }

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: 'A valid email address is required' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // ── Role determination ──────────────────────────────────────────────────
    const ALLOWED_ROLES = ['SUPERADMIN', 'AGENT', 'PLAYER'];
    let userRole = 'PLAYER';

    if (role && ALLOWED_ROLES.includes(role)) {
      // Only AGENT and SUPERADMIN roles require specific flows
      if (role === 'PLAYER') {
        userRole = 'PLAYER';
      } else {
        // AGENT / SUPERADMIN — only allowed via seed or admin creation
        // In production, protect behind admin auth middleware
        userRole = role;
      }
    }

    // ── Agent validation ────────────────────────────────────────────────────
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

    // ── Uniqueness check ────────────────────────────────────────────────────
    const existingUsername = await db.user.findUnique({ where: { username } });
    if (existingUsername) {
      return NextResponse.json(
        { success: false, message: 'Username already taken' },
        { status: 409 }
      );
    }

    const existingEmail = await db.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, message: 'Email already registered' },
        { status: 409 }
      );
    }

    // ── Create user ─────────────────────────────────────────────────────────
    const passwordHash = await hashPassword(password);
    const balance = STARTING_BALANCE[userRole] ?? STARTING_BALANCE.PLAYER;

    const user = await db.user.create({
      data: {
        username: username.trim(),
        email: email.trim().toLowerCase(),
        passwordHash,
        role: userRole,
        balance,
        agentId: agentId || null,
      },
    });

    // ── Welcome deposit transaction ─────────────────────────────────────────
    await db.transaction.create({
      data: {
        userId: user.id,
        agentId: agentId || null,
        amount: balance,
        type: 'DEPOSIT',
        status: 'APPROVED',
        description: 'Welcome bonus — starting balance',
      },
    });

    // ── Token & cookie ──────────────────────────────────────────────────────
    const token = await createToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        balance: user.balance,
        agentId: user.agentId,
      },
      token,
    });

    response.cookies.set('nepxbet_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('[REGISTER ERROR]', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
