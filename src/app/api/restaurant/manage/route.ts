import { NextRequest, NextResponse } from 'next/server';
import { writeDb } from '@/lib/db';
import { getAuthenticatedContext, hasRole } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import type { Cuisine, Dietary, MenuItem, SpiceLevel } from '@/types';

/**
 * Allows a Restaurant Partner to manage ONLY their own restaurant details & menu items
 * (or a Campus Admin within the same campus to update a restaurant).
 */
export async function PATCH(request: NextRequest) {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { db, user } = ctx;
    if (!hasRole(user, ['restaurant_partner', 'campus_admin'])) {
      return NextResponse.json(
        { error: 'Forbidden: Restaurant Partner or Campus Admin role required.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const restaurantId = String(body.restaurantId ?? user.restaurantId ?? '').trim();
    const restaurant = db.restaurants.find(
      (r) => r.id === restaurantId && r.mode === user.mode && r.campusIds.includes(user.campusId)
    );
    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found in your campus.' }, { status: 404 });
    }

    if (
      user.role === 'restaurant_partner' &&
      restaurant.id !== user.restaurantId &&
      restaurant.ownerUserId !== user.id
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only manage your own restaurant.' },
        { status: 403 }
      );
    }

    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      restaurant.name = body.name.trim();
    }
    if (typeof body.location === 'string' && body.location.trim().length >= 2) {
      restaurant.location = body.location.trim();
    }
    if (typeof body.avgPrepMinutes === 'number' && body.avgPrepMinutes >= 5 && body.avgPrepMinutes <= 120) {
      restaurant.avgPrepMinutes = Math.round(body.avgPrepMinutes);
    }
    if (typeof body.isOpen === 'boolean') {
      restaurant.isOpen = body.isOpen;
    }
    if (Array.isArray(body.cuisines) && body.cuisines.length > 0) {
      restaurant.cuisines = body.cuisines as Cuisine[];
    }

    // Add a new menu item to this owned restaurant
    if (body.newItem && typeof body.newItem === 'object') {
      const ni = body.newItem;
      const itemName = String(ni.name ?? '').trim();
      const price = Number(ni.price);
      if (itemName.length < 2 || !Number.isFinite(price) || price <= 0) {
        return NextResponse.json(
          { error: 'Menu item requires a valid name and positive price.' },
          { status: 400 }
        );
      }
      const newItem: MenuItem = {
        id: `item-${Date.now()}`,
        restaurantId: restaurant.id,
        name: itemName,
        description: String(ni.description ?? 'Partner-added dish').trim(),
        price: Math.round(price),
        image:
          restaurant.image ||
          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop',
        cuisine: (ni.cuisine as Cuisine) || restaurant.cuisines[0] || 'South Indian',
        spiceLevel: (ni.spiceLevel as SpiceLevel) || 'Medium',
        dietary: (Array.isArray(ni.dietary) ? ni.dietary : ['None']) as Dietary[],
        isVeg: Boolean(ni.isVeg),
        isPopular: true,
        tags: ['Partner Menu'],
        mode: user.mode,
      };
      db.menuItems.push(newItem);
    }

    await writeDb(db);

    return NextResponse.json({
      restaurant,
      db: buildScopedClientView(db, user),
    });
  } catch (err) {
    console.error('PATCH /api/restaurant/manage failed:', err);
    return NextResponse.json({ error: 'Failed to update restaurant.' }, { status: 500 });
  }
}
