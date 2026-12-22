import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type {
  CampusPulseDatabase,
  SafeUser,
  SessionRecord,
  UserAccount,
  UserRole,
} from '@/types';
import { readDb, writeDb } from '@/lib/db';

export const SESSION_COOKIE_NAME = 'campuscrave_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Secure password hashing with Node's built-in memory-hard scrypt KDF.
 * Stored format: `scrypt:<saltHex>:<derivedKeyHex>`
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Never store raw session tokens on disk — store only their SHA-256 hash.
 */
export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSessionRecord(userId: string): {
  rawToken: string;
  record: SessionRecord;
} {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  return {
    rawToken,
    record: {
      tokenHash: hashSessionToken(rawToken),
      userId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
    },
  };
}

export function attachSessionCookie(response: NextResponse, rawToken: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export function sanitizeUser(user: UserAccount): SafeUser {
  // Explicitly strip passwordHash before returning to any client
  const { passwordHash: _omit, ...safe } = user;
  void _omit;
  return safe;
}

export async function getAuthenticatedContext(): Promise<{
  db: CampusPulseDatabase;
  user: UserAccount;
  session: SessionRecord;
} | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const db = await readDb();
  const now = Date.now();

  // Opportunistically prune expired sessions
  const validSessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  if (validSessions.length !== db.sessions.length) {
    db.sessions = validSessions;
    await writeDb(db);
  }

  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;

  const user = db.users.find((u) => u.id === session.userId);
  if (!user) return null;

  return { db, user, session };
}

export function hasRole(user: UserAccount, allowed: UserRole[]): boolean {
  return allowed.includes(user.role);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
