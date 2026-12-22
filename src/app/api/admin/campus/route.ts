import { NextRequest, NextResponse } from 'next/server';
import { writeDb } from '@/lib/db';
import { getAuthenticatedContext, hasRole } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary } from '@/lib/demand-engine';

/**
 * Campus Administrator configuration endpoint.
 * Strictly scoped to the authenticated admin's own campus and mode.
 */
export async function PATCH(request: NextRequest) {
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

    const campus = db.campuses.find((c) => c.id === user.campusId && c.mode === user.mode);
    if (!campus) {
      return NextResponse.json({ error: 'Campus not found.' }, { status: 404 });
    }

    const body = await request.json();

    if (typeof body.name === 'string' && body.name.trim().length >= 3) {
      campus.name = body.name.trim();
    }
    if (typeof body.location === 'string' && body.location.trim().length >= 2) {
      campus.location = body.location.trim();
    }
    if (typeof body.occasionNote === 'string') {
      campus.occasionNote = body.occasionNote.trim() || undefined;
    }
    if (Array.isArray(body.departments)) {
      campus.departments = body.departments
        .map((d: unknown) => String(d).trim())
        .filter(Boolean);
    }

    // Add a hostel / residential delivery cluster to this campus
    if (body.newCluster && typeof body.newCluster === 'object') {
      const nc = body.newCluster;
      const clName = String(nc.name ?? '').trim();
      if (clName.length < 2) {
        return NextResponse.json(
          { error: 'Hostel/cluster name must be at least 2 characters.' },
          { status: 400 }
        );
      }
      const idx = campus.clusters.length;
      campus.clusters.push({
        id: `${campus.id}-cl-${Date.now().toString().slice(-5)}`,
        campusId: campus.id,
        name: clName,
        zone: String(nc.zone ?? `Zone ${idx + 1}`).trim(),
        distanceFromGateKm: Math.max(0.1, Number(nc.distanceFromGateKm) || 0.7),
        studentCapacity: Math.max(50, Number(nc.studentCapacity) || 500),
        mapX: 20 + ((idx * 21) % 60),
        mapY: 25 + ((idx * 17) % 50),
      });
    }

    await writeDb(db);

    return NextResponse.json({
      campus,
      db: buildScopedClientView(db, user),
      demand: computeCampusDemandSummary(db, user.campusId, user.mode),
    });
  } catch (err) {
    console.error('PATCH /api/admin/campus failed:', err);
    return NextResponse.json({ error: 'Failed to update campus configuration.' }, { status: 500 });
  }
}
