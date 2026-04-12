import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { Role } from '@prisma/client';

// ─── TYPES ──────────────────────────────────────────────────────────────

export interface TokenPayload {
  userId: string;
  username: string;
  role: Role;
  agentId: string | null;
}

// ─── CONSTANTS ──────────────────────────────────────────────────────────

const SESSION_COOKIE_NAME = 'nepxbet_token';
const SESSION_DURATION = 7 * 24 * 60 * 60; // 7 days in seconds

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(secret);
}

// ─── PASSWORD HASHING ───────────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.compare(password, hash);
}

// ─── JWT TOKEN MANAGEMENT ───────────────────────────────────────────────

export async function createToken(payload: TokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .setIssuer('nepxbet')
    .setAudience('nepxbet-client')
    .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      issuer: 'nepxbet',
      audience: 'nepxbet-client',
    });
    return {
      userId: payload.userId as string,
      username: payload.username as string,
      role: payload.role as Role,
      agentId: (payload.agentId as string) ?? null,
    };
  } catch {
    return null;
  }
}

// ─── SESSION MANAGEMENT (Cookie-based) ──────────────────────────────────

export async function createSession(payload: TokenPayload): Promise<void> {
  const token = await createToken(payload);
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION,
  });
}

export async function getSession(): Promise<TokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) return null;
  return verifyToken(token);
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

// ─── AUTH HELPERS (Request-based, for API routes) ───────────────────────

export async function getAuthUser(request?: Request): Promise<TokenPayload | null> {
  let token: string | undefined;

  if (request) {
    // Extract from Authorization header or cookie
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else {
      const cookieHeader = request.headers.get('cookie') || '';
      const match = cookieHeader.match(/nepxbet_token=([^;]+)/);
      token = match?.[1];
    }
  } else {
    // Use cookies() for server components / server actions
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  }

  if (!token) return null;
  return verifyToken(token);
}

// ─── AUTHORIZATION HELPERS ──────────────────────────────────────────────

export async function requireAuth(request?: Request): Promise<TokenPayload> {
  const session = await getAuthUser(request);
  if (!session) {
    throw new Error('UNAUTHORIZED');
  }
  return session;
}

export async function requireRole(
  ...allowedRoles: Role[]
): Promise<TokenPayload> {
  const session = await requireAuth();
  if (!allowedRoles.includes(session.role)) {
    throw new Error(`FORBIDDEN: Role '${session.role}' not authorized`);
  }
  return session;
}
