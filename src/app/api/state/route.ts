import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary } from '@/lib/demand-engine';
import { getSwiggyMcpStatus } from '@/lib/swiggy-mcp';

export async function GET() {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { db, user } = ctx;
    const scoped = buildScopedClientView(db, user);
    const demand = computeCampusDemandSummary(db, user.campusId, user.mode);
    const mcpStatus = getSwiggyMcpStatus(user.mode);

    return NextResponse.json({
      db: scoped,
      demand,
      mcpStatus,
    });
  } catch (err) {
    console.error('GET /api/state failed:', err);
    return NextResponse.json({ error: 'Failed to load CampusCrave state.' }, { status: 500 });
  }
}
