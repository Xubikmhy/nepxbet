import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, createSession } from '@/lib/auth';

const SEED_USERS = [
  {
    username: 'admin',
    email: 'admin@nepxbet.com',
    password: 'admin123',
    role: 'SUPERADMIN' as const,
    agentId: null,
  },
  {
    username: 'nepal_agent01',
    email: 'agent@nepxbet.com',
    password: 'agent123',
    role: 'AGENT' as const,
    agentId: null,
  },
  {
    username: 'player01',
    email: 'player@nepxbet.com',
    password: 'player123',
    role: 'PLAYER' as const,
    agentId: null as string | null,
  },
];

const STARTING_BALANCE: Record<string, number> = {
  SUPERADMIN: 100000,
  AGENT: 50000,
  PLAYER: 1000,
};

export async function POST() {
  try {
    const createdUsers: Array<{
      id: string;
      username: string;
      email: string;
      role: string;
      balance: number;
      agentId: string | null;
    }> = [];

    let agentId: string | null = null;

    for (const seedUser of SEED_USERS) {
      // Skip if user already exists
      const existing = await db.user.findUnique({
        where: { username: seedUser.username },
      });

      if (existing) {
        createdUsers.push({
          id: existing.id,
          username: existing.username,
          email: existing.email,
          role: existing.role,
          balance: Number(existing.balance),
          agentId: existing.agentId,
        });

        if (existing.role === 'AGENT') {
          agentId = existing.id;
        }
        continue;
      }

      // Link player01 to the agent
      const effectiveAgentId = seedUser.role === 'PLAYER' ? agentId : null;

      const passwordHash = await hashPassword(seedUser.password);
      const balance = STARTING_BALANCE[seedUser.role] ?? 1000;

      const user = await db.user.create({
        data: {
          username: seedUser.username,
          email: seedUser.email,
          passwordHash,
          role: seedUser.role,
          balance,
          agentId: effectiveAgentId,
        },
      });

      // Welcome deposit transaction
      await db.transaction.create({
        data: {
          userId: user.id,
          agentId: effectiveAgentId,
          amount: balance,
          type: 'DEPOSIT',
          status: 'APPROVED',
          resolvedAt: new Date(),
          description: 'Welcome bonus — starting balance (seed)',
        },
      });

      // Audit log
      await db.auditLog.create({
        data: {
          action: 'SEED_USER_CREATED',
          entity: 'User',
          entityId: user.id,
          userId: user.id,
          details: { role: user.role, startingBalance: balance },
        },
      });

      if (user.role === 'AGENT') {
        agentId = user.id;
      }

      createdUsers.push({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        balance: Number(user.balance),
        agentId: user.agentId,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Seed data created',
      users: createdUsers,
      credentials: {
        superadmin: { username: 'admin', password: 'admin123' },
        agent: { username: 'nepal_agent01', password: 'agent123' },
        player: { username: 'player01', password: 'player123' },
      },
    });
  } catch (error) {
    console.error('[SEED ERROR]', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
