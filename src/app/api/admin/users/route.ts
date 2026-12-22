import { NextResponse } from 'next/server';
import { getAuthenticatedContext, hasRole, sanitizeUser } from '@/lib/auth';

/**
 * Returns ONLY sanitized users belonging to the authenticated admin's campus and mode.
 */
export async function GET() {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { db, user } = ctx;
    if (!hasRole(user, ['campus_admin'])) {
      return NextResponse.json(
        { error: 'Forbidden: Campus Administrator role required.' },
        { status: 403 }
      );
    }

    const campusUsers = db.users
      .filter((u) => u.campusId === user.campusId && u.mode === user.mode)
      .map(sanitizeUser);

    return NextResponse.json({ users: campusUsers });
  } catch (err) {
    console.error('GET /api/admin/users failed:', err);
    return NextResponse.json({ error: 'Failed to list campus users.' }, { status: 500 });
  }
}
