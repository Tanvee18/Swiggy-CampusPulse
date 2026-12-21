import { NextResponse } from 'next/server';
import { resetDb } from '@/lib/db';
import { computeCampusDemandSummary } from '@/lib/demand-engine';
import { getSwiggyMcpStatus } from '@/lib/swiggy-mcp';

export async function POST() {
  try {
    const db = await resetDb();
    return NextResponse.json({
      db,
      demand: computeCampusDemandSummary(db, db.currentUser.campusId),
      mcpStatus: getSwiggyMcpStatus(),
    });
  } catch (err) {
    console.error('POST /api/reset failed:', err);
    return NextResponse.json({ error: 'Failed to reset demo database.' }, { status: 500 });
  }
}
