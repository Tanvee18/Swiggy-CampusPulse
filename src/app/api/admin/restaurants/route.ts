import { NextRequest, NextResponse } from 'next/server';
import { writeDb } from '@/lib/db';
import { getAuthenticatedContext, hasRole } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import type { Cuisine, Restaurant } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { db, user } = ctx;
    if (!hasRole(user, ['campus_admin'])) {
      return NextResponse.json(
        { error: 'Forbidden: Campus Administrator role required.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = String(body.name ?? '').trim();
    const location = String(body.location ?? '').trim();
    const cuisines: Cuisine[] =
      Array.isArray(body.cuisines) && body.cuisines.length > 0
        ? (body.cuisines as Cuisine[])
        : ['South Indian', 'Biryani'];

    if (name.length < 2) {
      return NextResponse.json({ error: 'Restaurant name is required.' }, { status: 400 });
    }

    const newRestaurant: Restaurant = {
      id: `rest-${Date.now()}`,
      name,
      campusIds: [user.campusId],
      image:
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=300&fit=crop',
      cuisines,
      rating: 0,
      reviewCount: 0,
      avgPrepMinutes: Math.max(5, Number(body.avgPrepMinutes) || 20),
      distanceToCampusKm: { [user.campusId]: Math.max(0.2, Number(body.distanceKm) || 2.0) },
      baseDeliveryFee: 25,
      perKmRate: 6,
      minOrder: 100,
      maxBatchCapacity: Math.max(2, Number(body.maxBatchCapacity) || 6),
      isOpen: true,
      tags: ['Admin Added'],
      location: location || 'Near Campus Gate',
      mode: user.mode,
      dataSource: user.mode === 'demo' ? 'demo' : 'manual',
    };

    db.restaurants.push(newRestaurant);
    await writeDb(db);

    return NextResponse.json(
      {
        restaurant: newRestaurant,
        db: buildScopedClientView(db, user),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/admin/restaurants failed:', err);
    return NextResponse.json({ error: 'Failed to add restaurant.' }, { status: 500 });
  }
}
