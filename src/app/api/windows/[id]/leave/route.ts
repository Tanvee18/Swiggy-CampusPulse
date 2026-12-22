import { NextRequest, NextResponse } from 'next/server';
import { writeDb } from '@/lib/db';
import { getAuthenticatedContext } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary } from '@/lib/demand-engine';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { db, user } = ctx;
    const { id } = await context.params;
    const targetWindow = db.mealWindows.find((w) => w.id === id);

    if (!targetWindow) {
      return NextResponse.json({ error: 'Meal Window not found.' }, { status: 404 });
    }
    if (targetWindow.campusId !== user.campusId || targetWindow.mode !== user.mode) {
      return NextResponse.json(
        { error: 'Forbidden: Cross-campus modification denied.' },
        { status: 403 }
      );
    }

    targetWindow.participants = targetWindow.participants.filter((p) => p.userId !== user.id);
    await writeDb(db);

    return NextResponse.json({
      window: targetWindow,
      db: buildScopedClientView(db, user),
      demand: computeCampusDemandSummary(db, user.campusId, user.mode),
    });
  } catch (err) {
    console.error('POST /api/windows/[id]/leave failed:', err);
    return NextResponse.json({ error: 'Failed to leave Meal Window.' }, { status: 500 });
  }
}
