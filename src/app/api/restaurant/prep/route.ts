import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const restaurantId = String(body.restaurantId ?? '').trim();
    const campusId = String(body.campusId ?? '').trim();
    const windowId = String(body.windowId ?? 'next-window').trim();
    const batchQuantities = Array.isArray(body.batchQuantities) ? body.batchQuantities : [];

    if (!restaurantId || !campusId) {
      return NextResponse.json(
        { error: 'restaurantId and campusId are required.' },
        { status: 400 }
      );
    }

    const db = await readDb();
    const existingIdx = db.prepCommitments.findIndex(
      (c) => c.restaurantId === restaurantId && c.campusId === campusId
    );

    if (existingIdx >= 0) {
      db.prepCommitments.splice(existingIdx, 1);
    } else {
      db.prepCommitments.push({
        restaurantId,
        campusId,
        windowId,
        committedAt: new Date().toISOString(),
        batchQuantities,
      });
    }

    await writeDb(db);

    return NextResponse.json({
      committed: existingIdx < 0,
      db,
    });
  } catch (err) {
    console.error('POST /api/restaurant/prep failed:', err);
    return NextResponse.json({ error: 'Failed to save prep commitment.' }, { status: 500 });
  }
}
