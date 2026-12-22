import { NextRequest, NextResponse } from 'next/server';
import { writeDb } from '@/lib/db';
import { getAuthenticatedContext } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary, getWindowStatus } from '@/lib/demand-engine';
import { calculateWindowDeliveryCost } from '@/lib/delivery-cost';
import type { Cuisine, Dietary, SpiceLevel } from '@/types';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { db, user } = ctx;
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const targetWindow = db.mealWindows.find((w) => w.id === id);
    if (!targetWindow) {
      return NextResponse.json({ error: 'Meal Window not found.' }, { status: 404 });
    }

    // Multi-tenant isolation: block cross-campus / cross-mode participation
    if (targetWindow.campusId !== user.campusId || targetWindow.mode !== user.mode) {
      return NextResponse.json(
        { error: 'Forbidden: You cannot join a Meal Window from another campus or mode.' },
        { status: 403 }
      );
    }

    if (getWindowStatus(targetWindow) === 'expired') {
      return NextResponse.json(
        { error: 'This Meal Window has already closed.' },
        { status: 400 }
      );
    }

    const campus = db.campuses.find((c) => c.id === user.campusId && c.mode === user.mode);
    const cluster =
      campus?.clusters.find((cl) => cl.id === user.preferences.hostelClusterId) ??
      campus?.clusters[0];

    if (targetWindow.participants.some((p) => p.userId === user.id)) {
      const costBreakdown = calculateWindowDeliveryCost(
        targetWindow,
        db.restaurants,
        campus,
        db.deliveryConfig,
        cluster?.id
      );
      return NextResponse.json({
        alreadyJoined: true,
        window: targetWindow,
        costBreakdown,
        db: buildScopedClientView(db, user),
        demand: computeCampusDemandSummary(db, user.campusId, user.mode),
      });
    }

    if (targetWindow.participants.length >= targetWindow.maxParticipants) {
      return NextResponse.json(
        { error: 'This Meal Window has reached maximum participant capacity.' },
        { status: 400 }
      );
    }

    if (Array.isArray(body.budgetRange) && body.budgetRange.length === 2) {
      const minB = Math.max(50, Number(body.budgetRange[0]));
      const maxB = Math.max(minB, Number(body.budgetRange[1]));
      user.preferences.budgetRange = [minB, maxB];
    }
    if (typeof body.spiceLevel === 'string') {
      user.preferences.spiceLevel = body.spiceLevel as SpiceLevel;
    }
    if (Array.isArray(body.dietary) && body.dietary.length > 0) {
      user.preferences.dietary = body.dietary as Dietary[];
    }
    const selectedCuisines: Cuisine[] =
      Array.isArray(body.selectedCuisines) && body.selectedCuisines.length > 0
        ? (body.selectedCuisines as Cuisine[])
        : targetWindow.cuisines.slice(0, 2);

    const avgOrderValue = Math.round(
      (user.preferences.budgetRange[0] + user.preferences.budgetRange[1]) / 2
    );

    targetWindow.participants.push({
      userId: user.id,
      name: user.name,
      hostelClusterId: cluster?.id ?? 'default',
      hostelName: cluster?.name ?? user.preferences.hostelLocation,
      avatar: user.avatar,
      joinedAt: new Date().toISOString(),
      estimatedOrderValue: avgOrderValue,
      selectedCuisines,
      dietary: user.preferences.dietary,
    });

    await writeDb(db);

    const costBreakdown = calculateWindowDeliveryCost(
      targetWindow,
      db.restaurants,
      campus,
      db.deliveryConfig,
      cluster?.id
    );

    return NextResponse.json({
      alreadyJoined: false,
      window: targetWindow,
      costBreakdown,
      db: buildScopedClientView(db, user),
      demand: computeCampusDemandSummary(db, user.campusId, user.mode),
    });
  } catch (err) {
    console.error('POST /api/windows/[id]/join failed:', err);
    return NextResponse.json({ error: 'Failed to join Meal Window.' }, { status: 500 });
  }
}
