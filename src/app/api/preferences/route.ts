import { NextRequest, NextResponse } from 'next/server';
import { writeDb } from '@/lib/db';
import { getAuthenticatedContext } from '@/lib/auth';
import { buildScopedClientView } from '@/lib/scope';
import { computeCampusDemandSummary } from '@/lib/demand-engine';

export async function PATCH(request: NextRequest) {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const { db, user } = ctx;
    const body = await request.json();

    // Note: Role and mode can NEVER be changed by the client.
    // Campus switching is allowed only within Demo Mode (to explore demo campuses);
    // Manual Mode users remain strictly isolated to their registered campus.
    if (typeof body.campusId === 'string' && body.campusId !== user.campusId) {
      if (user.mode !== 'demo') {
        return NextResponse.json(
          { error: 'Forbidden: Manual Mode users cannot switch to another campus.' },
          { status: 403 }
        );
      }
      const campus = db.campuses.find((c) => c.id === body.campusId && c.mode === 'demo');
      if (!campus) {
        return NextResponse.json({ error: 'Invalid demo campus ID.' }, { status: 400 });
      }
      user.campusId = campus.id;
      const hasCluster = campus.clusters.some(
        (cl) => cl.id === user.preferences.hostelClusterId
      );
      if (!hasCluster && campus.clusters.length > 0) {
        user.preferences.hostelClusterId = campus.clusters[0].id;
        user.preferences.hostelLocation = `${campus.clusters[0].name}, ${campus.name}`;
      }
    }

    if (body.preferences && typeof body.preferences === 'object') {
      const prefs = body.preferences;
      const activeCampus = db.campuses.find(
        (c) => c.id === user.campusId && c.mode === user.mode
      );

      if (typeof prefs.hostelClusterId === 'string' && activeCampus) {
        const cluster = activeCampus.clusters.find((cl) => cl.id === prefs.hostelClusterId);
        if (cluster) {
          user.preferences.hostelClusterId = cluster.id;
          user.preferences.hostelLocation = `${cluster.name}, ${activeCampus.name}`;
        }
      }
      if (Array.isArray(prefs.budgetRange) && prefs.budgetRange.length === 2) {
        const min = Math.max(50, Number(prefs.budgetRange[0]));
        const max = Math.max(min, Number(prefs.budgetRange[1]));
        user.preferences.budgetRange = [min, max];
      }
      if (Array.isArray(prefs.preferredCuisines)) {
        user.preferences.preferredCuisines = prefs.preferredCuisines;
      }
      if (typeof prefs.spiceLevel === 'string') {
        user.preferences.spiceLevel = prefs.spiceLevel;
      }
      if (Array.isArray(prefs.dietary)) {
        user.preferences.dietary = prefs.dietary;
      }
      if (typeof prefs.notificationsEnabled === 'boolean') {
        user.preferences.notificationsEnabled = prefs.notificationsEnabled;
      }
      if (typeof prefs.darkMode === 'boolean') {
        user.preferences.darkMode = prefs.darkMode;
      }

      // Sync student profile record for demand calculations
      const st = db.students.find((s) => s.id === user.id);
      if (st) {
        st.campusId = user.campusId;
        st.hostelClusterId = user.preferences.hostelClusterId;
        st.preferences.budgetRange = user.preferences.budgetRange;
        st.preferences.preferredCuisines = user.preferences.preferredCuisines;
        st.preferences.spiceLevel = user.preferences.spiceLevel;
        st.preferences.dietary = user.preferences.dietary;
      }
    }

    await writeDb(db);

    return NextResponse.json({
      db: buildScopedClientView(db, user),
      demand: computeCampusDemandSummary(db, user.campusId, user.mode),
    });
  } catch (err) {
    console.error('PATCH /api/preferences failed:', err);
    return NextResponse.json({ error: 'Failed to update preferences.' }, { status: 500 });
  }
}
