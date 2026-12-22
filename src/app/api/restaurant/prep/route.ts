import { NextRequest, NextResponse } from 'next/server';
import { writeDb } from '@/lib/db';
import { getAuthenticatedContext, hasRole } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { db, user } = ctx;
    if (!hasRole(user, ['restaurant_partner', 'campus_admin'])) {
      return NextResponse.json(
        { error: 'Forbidden: Only restaurant partners or admins can commit batch prep.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const restaurantId = String(body.restaurantId ?? '').trim();
    const windowId = String(body.windowId ?? 'next-window').trim();
    const batchQuantities = Array.isArray(body.batchQuantities) ? body.batchQuantities : [];

    const restaurant = db.restaurants.find(
      (r) => r.id === restaurantId && r.mode === user.mode && r.campusIds.includes(user.campusId)
    );
    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found in your campus.' }, { status: 404 });
    }

    // Ownership enforcement for Restaurant Partners
    if (
      user.role === 'restaurant_partner' &&
      user.restaurantId &&
      restaurant.id !== user.restaurantId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only manage preparation for your own restaurant.' },
        { status: 403 }
      );
    }

    const existingIdx = db.prepCommitments.findIndex(
      (c) =>
        c.restaurantId === restaurant.id &&
        c.campusId === user.campusId &&
        c.mode === user.mode
    );

    if (existingIdx >= 0) {
      db.prepCommitments.splice(existingIdx, 1);
    } else {
      db.prepCommitments.push({
        restaurantId: restaurant.id,
        campusId: user.campusId,
        mode: user.mode,
        windowId,
        committedByUserId: user.id,
        committedAt: new Date().toISOString(),
        batchQuantities,
      });
    }

    await writeDb(db);

    return NextResponse.json({
      committed: existingIdx < 0,
      db: buildScopedClientView(db, user),
    });
  } catch (err) {
    console.error('POST /api/restaurant/prep failed:', err);
    return NextResponse.json({ error: 'Failed to save prep commitment.' }, { status: 500 });
  }
}
