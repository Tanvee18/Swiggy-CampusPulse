import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import {
  attachSessionCookie,
  createSessionRecord,
  isValidEmail,
  sanitizeUser,
  verifyPassword,
} from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary } from '@/lib/demand-engine';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');

    if (!isValidEmail(email) || !password) {
      return NextResponse.json(
        { error: 'Please enter a valid email and password.' },
        { status: 400 }
      );
    }

    const db = await readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const { rawToken, record } = createSessionRecord(user.id);
    db.sessions.push(record);
    await writeDb(db);

    const response = NextResponse.json({
      user: sanitizeUser(user),
      db: buildScopedClientView(db, user),
      demand: computeCampusDemandSummary(db, user.campusId, user.mode),
    });
    attachSessionCookie(response, rawToken);
    return response;
  } catch (err) {
    console.error('POST /api/auth/login failed:', err);
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
