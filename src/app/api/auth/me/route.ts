import { NextResponse } from 'next/server';
import { getAuthenticatedContext, sanitizeUser } from '@/lib/auth';

export async function GET() {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user: sanitizeUser(ctx.user) });
  } catch (err) {
    console.error('GET /api/auth/me failed:', err);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}
