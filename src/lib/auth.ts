import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'nepxbet-mvp-secret-key-change-in-production-2025'
);

const TOKEN_EXPIRY = '7d'; // 7 days

export interface TokenPayload {
  userId: string;
  username: string;
  role: string;
}

/**
 * Create a JWT token for a user session
 */
export async function createToken(payload: TokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(JWT_SECRET);
}

/**
 * Verify and decode a JWT token
 */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      userId: payload.userId as string,
      username: payload.username as string,
      role: payload.role as string,
    };
  } catch {
    return null;
  }
}

/**
 * Get the current authenticated user from cookies
 * For use in API routes (server-side)
 */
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
    // Use cookies() for server components
    const cookieStore = await cookies();
    token = cookieStore.get('nepxbet_token')?.value;
  }

  if (!token) return null;
  return verifyToken(token);
}

/**
 * Hash a password using bcryptjs
 */
export async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.hash(password, 12);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.compare(password, hash);
}
