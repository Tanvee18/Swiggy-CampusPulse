import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { computeCampusDemandSummary } from '@/lib/demand-engine';
import type { Cuisine, SmartMealWindow } from '@/types';

function generateDeterministicInviteCode(existingCount: number, campusShort: string): string {
  const suffix = String(100 + existingCount * 7).slice(-3);
  return `${campusShort.toUpperCase().slice(0, 4)}${suffix}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = String(body.title ?? '').trim();
    const description = String(body.description ?? '').trim();
    const cuisines = Array.isArray(body.cuisines) ? (body.cuisines as Cuisine[]) : [];
    const minParticipants = Number(body.minParticipants);
    const maxParticipants = Number(body.maxParticipants);
    const durationMinutes = Number(body.durationMinutes);
    const isPrivate = Boolean(body.isPrivate);
    const campusId = String(body.campusId ?? '').trim();
    const hostelClusterIds = Array.isArray(body.hostelClusterIds)
      ? (body.hostelClusterIds as string[])
      : [];

    if (title.length < 3) {
      return NextResponse.json(
        { error: 'Please provide a window title (at least 3 characters).' },
        { status: 400 }
      );
    }
    if (cuisines.length === 0) {
      return NextResponse.json(
        { error: 'Select at least one cuisine.' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(minParticipants) || minParticipants < 2 || minParticipants > 50) {
      return NextResponse.json(
        { error: 'Minimum participants must be between 2 and 50.' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 240) {
      return NextResponse.json(
        { error: 'Duration must be between 15 and 240 minutes.' },
        { status: 400 }
      );
    }

    const db = await readDb();
    const campus = db.campuses.find((c) => c.id === campusId) ?? db.campuses[0];
    const clusterId = hostelClusterIds[0] || db.currentUser.preferences.hostelClusterId;
    const cluster =
      campus.clusters.find((cl) => cl.id === clusterId) ?? campus.clusters[0];

    // Match restaurants serving the campus and requested cuisines
    let matchedRestaurants = db.restaurants
      .filter(
        (r) =>
          r.campusIds.includes(campus.id) &&
          r.cuisines.some((c) => cuisines.includes(c))
      )
      .slice(0, 3);
    if (matchedRestaurants.length === 0) {
      matchedRestaurants = db.restaurants.filter((r) => r.campusIds.includes(campus.id)).slice(0, 2);
    }

    const restaurantIds = matchedRestaurants.map((r) => r.id);
    const popularItems = db.menuItems
      .filter((item) => restaurantIds.includes(item.restaurantId))
      .slice(0, 4)
      .map((item) => item.id);

    const startTime = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const endTime = new Date(Date.now() + (10 + durationMinutes) * 60 * 1000).toISOString();

    const avgBudget = Math.round(
      (db.currentUser.preferences.budgetRange[0] + db.currentUser.preferences.budgetRange[1]) / 2
    );

    const newWindow: SmartMealWindow = {
      id: `mw-user-${Date.now()}`,
      campusId: campus.id,
      hostelClusterIds: hostelClusterIds.length > 0 ? hostelClusterIds : [cluster.id],
      title,
      description:
        description ||
        `Student-coordinated batch for ${cluster.name}. Join to split delivery costs across campus.`,
      startTime,
      endTime,
      participatingRestaurants: restaurantIds,
      popularItems,
      participants: [
        {
          userId: db.currentUser.id,
          name: db.currentUser.name,
          hostelClusterId: cluster.id,
          hostelName: cluster.name,
          avatar: db.currentUser.avatar,
          joinedAt: new Date().toISOString(),
          estimatedOrderValue: avgBudget,
          selectedCuisines: cuisines,
          dietary: db.currentUser.preferences.dietary,
        },
      ],
      minParticipants,
      maxParticipants: Math.max(minParticipants + 4, Number.isFinite(maxParticipants) ? maxParticipants : minParticipants * 2),
      cuisines,
      tags: [isPrivate ? 'Private' : 'Campus Open', `${cluster.name}`],
      createdBy: db.currentUser.name,
      isPrivate,
      inviteCode: isPrivate
        ? generateDeterministicInviteCode(db.mealWindows.length + 1, campus.shortName)
        : undefined,
      dataSource: 'user',
    };

    db.mealWindows.unshift(newWindow);
    await writeDb(db);

    return NextResponse.json(
      {
        window: newWindow,
        db,
        demand: computeCampusDemandSummary(db, campus.id),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/windows failed:', err);
    return NextResponse.json({ error: 'Failed to create meal window.' }, { status: 500 });
  }
}
