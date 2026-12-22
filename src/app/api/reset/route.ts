import { NextResponse } from 'next/server';
import { resetDemoDataOnly } from '@/lib/db';
import { getAuthenticatedContext, hasRole } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary } from '@/lib/demand-engine';
import { getSwiggyMcpStatus } from '@/lib/swiggy-mcp';

/**
 * Only an authenticated Campus Administrator in DEMO mode can reset Demo Mode data.
 * Manual Mode records are NEVER touched by this endpoint.
 */
export async function POST() {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { user } = ctx;
    if (!hasRole(user, ['campus_admin']) || user.mode !== 'demo') {
      return NextResponse.json(
        {
          error:
            'Forbidden: Only an authorized Demo Mode Campus Administrator can reset demo data.',
        },
        { status: 403 }
      );
    }

    const db = await resetDemoDataOnly();
    const refreshedUser = db.users.find((u) => u.id === user.id) ?? user;

    return NextResponse.json({
      db: buildScopedClientView(db, refreshedUser),
      demand: computeCampusDemandSummary(db, refreshedUser.campusId, refreshedUser.mode),
      mcpStatus: getSwiggyMcpStatus(refreshedUser.mode),
      message: 'Demo Mode data reset cleanly. Manual Mode records were preserved.',
    });
  } catch (err) {
    console.error('POST /api/reset failed:', err);
    return NextResponse.json({ error: 'Failed to reset demo database.' }, { status: 500 });
  }
}
