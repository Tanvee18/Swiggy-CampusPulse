import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/db';
import { computeCampusDemandSummary } from '@/lib/demand-engine';
import { getSwiggyMcpStatus } from '@/lib/swiggy-mcp';

export async function GET(request: NextRequest) {
  try {
    const db = await readDb();
    const campusId =
      request.nextUrl.searchParams.get('campusId') || db.currentUser.campusId || db.campuses[0].id;
    const demand = computeCampusDemandSummary(db, campusId);
    const mcpStatus = getSwiggyMcpStatus();

    return NextResponse.json({
      db,
      demand,
      mcpStatus,
    });
  } catch (err) {
    console.error('GET /api/state failed:', err);
    return NextResponse.json({ error: 'Failed to load CampusPulse state.' }, { status: 500 });
  }
}
