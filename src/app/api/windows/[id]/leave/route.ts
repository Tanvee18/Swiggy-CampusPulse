import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { computeCampusDemandSummary } from '@/lib/demand-engine';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await readDb();
    const targetWindow = db.mealWindows.find((w) => w.id === id);

    if (!targetWindow) {
      return NextResponse.json({ error: 'Meal Window not found.' }, { status: 404 });
    }

    targetWindow.participants = targetWindow.participants.filter(
      (p) => p.userId !== db.currentUser.id
    );

    await writeDb(db);

    return NextResponse.json({
      window: targetWindow,
      db,
      demand: computeCampusDemandSummary(db, targetWindow.campusId),
    });
  } catch (err) {
    console.error('POST /api/windows/[id]/leave failed:', err);
    return NextResponse.json({ error: 'Failed to leave Meal Window.' }, { status: 500 });
  }
}
