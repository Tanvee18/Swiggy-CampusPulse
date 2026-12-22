import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import {
  attachSessionCookie,
  createSessionRecord,
  hashPassword,
  isValidEmail,
  sanitizeUser,
} from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary } from '@/lib/demand-engine';
import type {
  AppMode,
  Campus,
  Cuisine,
  HostelCluster,
  Restaurant,
  StudentProfile,
  UserAccount,
  UserRole,
} from '@/types';

const VALID_MODES: AppMode[] = ['demo', 'manual'];
const VALID_ROLES: UserRole[] = ['student', 'restaurant_partner', 'campus_admin'];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const role = body.role as UserRole;
    const mode = body.mode as AppMode;

    if (name.length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters.' }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }
    if (!VALID_MODES.includes(mode)) {
      return NextResponse.json({ error: 'Invalid mode selected.' }, { status: 400 });
    }
    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Invalid role selected.' }, { status: 400 });
    }

    // Never allow public self-registration as a Demo Mode Campus Administrator
    if (mode === 'demo' && role === 'campus_admin') {
      return NextResponse.json(
        {
          error:
            'Demo Mode administrator accounts are pre-seeded. Please sign in with admin@amrita.demo or register in Manual Mode to administer your own campus.',
        },
        { status: 403 }
      );
    }

    const db = await readDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const userId = `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    let targetCampus: Campus | undefined;

    // Manual Mode Campus Admin creates a new campus during registration
    if (mode === 'manual' && role === 'campus_admin') {
      const campusName = String(body.campusName ?? '').trim();
      const campusLocation = String(body.campusLocation ?? '').trim();
      const rawHostels = String(body.hostels ?? '')
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean);
      const rawDepartments = String(body.departments ?? '')
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean);

      if (campusName.length < 3 || campusLocation.length < 2) {
        return NextResponse.json(
          { error: 'Campus name and location are required to create a Manual Mode campus.' },
          { status: 400 }
        );
      }

      const slug = campusName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 28);
      const campusId = `m-${slug}-${Date.now().toString().slice(-4)}`;
      const shortName = campusName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 6) || 'CMP';

      const hostelNames = rawHostels.length > 0 ? rawHostels : ['Main Hostel Block'];
      const clusters: HostelCluster[] = hostelNames.map((hName, idx) => ({
        id: `${campusId}-cl-${idx + 1}`,
        campusId,
        name: hName,
        zone: `Zone ${idx + 1}`,
        distanceFromGateKm: Number((0.5 + idx * 0.2).toFixed(1)),
        studentCapacity: 500,
        mapX: 25 + ((idx * 23) % 55),
        mapY: 30 + ((idx * 19) % 45),
      }));

      targetCampus = {
        id: campusId,
        name: campusName,
        shortName,
        location: campusLocation,
        studentCount: Number(body.studentCount) || 1000,
        timezone: 'Asia/Kolkata',
        departments: rawDepartments,
        clusters,
        mode: 'manual',
        createdByUserId: userId,
      };
      db.campuses.push(targetCampus);
    } else {
      const requestedCampusId = String(body.campusId ?? '').trim();
      targetCampus = db.campuses.find(
        (c) => c.id === requestedCampusId && c.mode === mode
      );
      if (!targetCampus) {
        return NextResponse.json(
          {
            error:
              mode === 'manual'
                ? 'No matching Manual Mode campus found. A Campus Administrator must create the campus first.'
                : 'Selected campus was not found in Demo Mode.',
          },
          { status: 400 }
        );
      }
    }

    const requestedClusterId = String(body.hostelClusterId ?? '').trim();
    const cluster =
      targetCampus.clusters.find((cl) => cl.id === requestedClusterId) ??
      targetCampus.clusters[0];

    let ownedRestaurantId: string | undefined;
    if (role === 'restaurant_partner') {
      const restName = String(body.restaurantName ?? '').trim();
      if (restName.length < 2) {
        return NextResponse.json(
          { error: 'Restaurant name is required for Restaurant Partner registration.' },
          { status: 400 }
        );
      }
      const restCuisines: Cuisine[] =
        Array.isArray(body.cuisines) && body.cuisines.length > 0
          ? (body.cuisines as Cuisine[])
          : ['South Indian', 'Biryani'];
      ownedRestaurantId = `rest-${Date.now()}`;
      const newRest: Restaurant = {
        id: ownedRestaurantId,
        name: restName,
        campusIds: [targetCampus.id],
        ownerUserId: userId,
        image:
          'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=300&fit=crop',
        cuisines: restCuisines,
        rating: 0,
        reviewCount: 0,
        avgPrepMinutes: Number(body.avgPrepMinutes) || 20,
        distanceToCampusKm: { [targetCampus.id]: Number(body.distanceKm) || 2.0 },
        baseDeliveryFee: 25,
        perKmRate: 6,
        minOrder: 100,
        maxBatchCapacity: 6,
        isOpen: true,
        tags: ['Partner Managed'],
        location: String(body.restaurantLocation ?? targetCampus.location).trim(),
        mode,
        dataSource: mode === 'demo' ? 'demo' : 'manual',
      };
      db.restaurants.push(newRest);
    }

    const preferredCuisines: Cuisine[] =
      Array.isArray(body.preferredCuisines) && body.preferredCuisines.length > 0
        ? (body.preferredCuisines as Cuisine[])
        : ['Biryani', 'South Indian'];

    const newUser: UserAccount = {
      id: userId,
      name,
      email,
      passwordHash: hashPassword(password),
      role,
      campusId: targetCampus.id,
      mode,
      restaurantId: ownedRestaurantId,
      preferences: {
        budgetRange: [100, 300],
        preferredCuisines,
        spiceLevel: 'Medium',
        dietary: ['None'],
        hostelClusterId: cluster.id,
        hostelLocation: `${cluster.name}, ${targetCampus.name}`,
        notificationsEnabled: true,
        darkMode: false,
      },
      savedItems: [],
      isDemoSeed: false,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);

    // Keep students cohort table in sync for demand calculations
    if (role === 'student') {
      const studentRecord: StudentProfile = {
        id: userId,
        name,
        email,
        campusId: targetCampus.id,
        mode,
        hostelClusterId: cluster.id,
        preferences: {
          budgetRange: [100, 300],
          preferredCuisines,
          spiceLevel: 'Medium',
          dietary: ['None'],
        },
        isDemoSeed: false,
      };
      db.students.push(studentRecord);
    }

    const { rawToken, record } = createSessionRecord(userId);
    db.sessions.push(record);
    await writeDb(db);

    const response = NextResponse.json(
      {
        user: sanitizeUser(newUser),
        db: buildScopedClientView(db, newUser),
        demand: computeCampusDemandSummary(db, newUser.campusId, newUser.mode),
      },
      { status: 201 }
    );
    attachSessionCookie(response, rawToken);
    return response;
  } catch (err) {
    console.error('POST /api/auth/register failed:', err);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
