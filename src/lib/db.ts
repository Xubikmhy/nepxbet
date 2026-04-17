import { PrismaClient } from '@prisma/client';

// ─── FORCE NEON DATABASE URL ──────────────────────────────────────
// The system may have a stale DATABASE_URL=file:... env var that
// overrides .env. We force the correct Neon PostgreSQL URL here.
// This MUST run before any Prisma import/initialization.

const NEON_URL = 'postgresql://neondb_owner:npg_oy4et5DLNSMu@ep-wild-waterfall-a1gzcw6t-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

if (!process.env.DATABASE_URL?.startsWith('postgresql://')) {
  process.env.DATABASE_URL = NEON_URL;
}

// ─── SINGLETON PATTERN ────────────────────────────────────────────

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}
