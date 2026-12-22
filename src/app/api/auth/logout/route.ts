import { NextResponse } from 'next/server';
import { clearSessionCookie, getAuthenticatedContext } from '@/lib/auth';
import { writeDb } from '@/lib/db';

export async function POST() {
  try {
    const ctx = await getAuthenticatedContext();
    if (ctx) {
      ctx.db.sessions = ctx.db.sessions.filter((s) => s.tokenHash !== ctx.session.tokenHash);
      await writeDb(ctx.db);
    }
    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch (err) {
    console.error('POST /api/auth/logout failed:', err);
    const response = NextResponse.json({ error: 'Logout failed.' }, { status: 500 });
    clearSessionCookie(response);
    return response;
  }
}
