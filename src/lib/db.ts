import { PrismaClient } from '@prisma/client';

// ─── SINGLETON PATTERN ────────────────────────────────────────────────
// Prevents connection exhaustion in development (hot reload)
// and ensures single instance in production

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl || !databaseUrl.startsWith('postgresql://')) {
    throw new Error(
      `DATABASE_URL is invalid or not set. Got: ${databaseUrl ? databaseUrl.substring(0, 20) + '...' : 'undefined'}`
    );
  }

  return new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['error', 'warn']
        : ['error'],
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  });
}

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

// ─── HEALTH CHECK ─────────────────────────────────────────────────────

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
    console.log('✅ Database connection successful (Neon PostgreSQL)');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
}

// ─── GRACEFUL SHUTDOWN ────────────────────────────────────────────────

export async function disconnectDatabase(): Promise<void> {
  await db.$disconnect();
  console.log('🔌 Database disconnected gracefully');
}

if (typeof process !== 'undefined') {
  process.on('beforeExit', async () => {
    await disconnectDatabase();
  });
}
