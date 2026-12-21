import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { computeCampusDemandSummary, getWindowStatus } from '@/lib/demand-engine';
import { calculateWindowDeliveryCost } from '@/lib/delivery-cost';
import type { Cuisine, Dietary, SpiceLevel } from '@/types';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const db = await readDb();
    const targetWindow = db.mealWindows.find((w) => w.id === id);

    if (!targetWindow) {
      return NextResponse.json({ error: 'Meal Window not found.' }, { status: 404 });
    }
    if (getWindowStatus(targetWindow) === 'expired') {
      return NextResponse.json(
        { error: 'This Meal Window has already closed and cannot accept new participants.' },
        { status: 400 }
      );
    }
    if (targetWindow.participants.some((p) => p.userId === db.currentUser.id)) {
      const campus = db.campuses.find((c) => c.id === targetWindow.campusId);
      const costBreakdown = calculateWindowDeliveryCost(
        targetWindow,
        db.restaurants,
        campus,
        db.deliveryConfig,
        db.currentUser.preferences.hostelClusterId
      );
      return NextResponse.json(
        {
          alreadyJoined: true,
          window: targetWindow,
          costBreakdown,
          db,
          demand: computeCampusDemandSummary(db, targetWindow.campusId),
        },
        { status: 200 }
      );
    }
    if (targetWindow.participants.length >= targetWindow.maxParticipants) {
      return NextResponse.json(
        { error: 'This Meal Window has reached maximum participant capacity.' },
        { status: 400 }
      );
    }

    // Optionally persist updated user preferences submitted during join
    if (Array.isArray(body.budgetRange) && body.budgetRange.length === 2) {
      const minB = Math.max(50, Number(body.budgetRange[0]));
      const maxB = Math.max(minB, Number(body.budgetRange[1]));
      db.currentUser.preferences.budgetRange = [minB, maxB];
    }
    if (typeof body.spiceLevel === 'string') {
      db.currentUser.preferences.spiceLevel = body.spiceLevel as SpiceLevel;
    }
    if (Array.isArray(body.dietary) && body.dietary.length > 0) {
      db.currentUser.preferences.dietary = body.dietary as Dietary[];
    }
    const selectedCuisines: Cuisine[] =
      Array.isArray(body.selectedCuisines) && body.selectedCuisines.length > 0
        ? (body.selectedCuisines as Cuisine[])
        : targetWindow.cuisines.slice(0, 2);

    const campus = db.campuses.find((c) => c.id === targetWindow.campusId) ?? db.campuses[0];
    const cluster =
      campus.clusters.find((cl) => cl.id === db.currentUser.preferences.hostelClusterId) ??
      campus.clusters[0];

    const avgOrderValue = Math.round(
      (db.currentUser.preferences.budgetRange[0] + db.currentUser.preferences.budgetRange[1]) / 2
    );

    targetWindow.participants.push({
      userId: db.currentUser.id,
      name: db.currentUser.name,
      hostelClusterId: cluster.id,
      hostelName: cluster.name,
      avatar: db.currentUser.avatar,
      joinedAt: new Date().toISOString(),
      estimatedOrderValue: avgOrderValue,
      selectedCuisines,
      dietary: db.currentUser.preferences.dietary,
    });

    await writeDb(db);

    const costBreakdown = calculateWindowDeliveryCost(
      targetWindow,
      db.restaurants,
      campus,
      db.deliveryConfig,
      cluster.id
    );

    return NextResponse.json({
      alreadyJoined: false,
      window: targetWindow,
      costBreakdown,
      db,
      demand: computeCampusDemandSummary(db, targetWindow.campusId),
    });
  } catch (err) {
    console.error('POST /api/windows/[id]/join failed:', err);
    return NextResponse.json({ error: 'Failed to join Meal Window.' }, { status: 500 });
  }
}
