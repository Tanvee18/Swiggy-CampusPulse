import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { computeCampusDemandSummary } from '@/lib/demand-engine';

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const db = await readDb();

    if (typeof body.campusId === 'string') {
      const campus = db.campuses.find((c) => c.id === body.campusId);
      if (!campus) {
        return NextResponse.json({ error: 'Invalid campus ID.' }, { status: 400 });
      }
      db.currentUser.campusId = campus.id;
      // Ensure hostel cluster belongs to selected campus
      const hasCluster = campus.clusters.some(
        (cl) => cl.id === db.currentUser.preferences.hostelClusterId
      );
      if (!hasCluster && campus.clusters.length > 0) {
        db.currentUser.preferences.hostelClusterId = campus.clusters[0].id;
        db.currentUser.preferences.hostelLocation = `${campus.clusters[0].name}, ${campus.name}`;
      }
    }

    if (body.preferences && typeof body.preferences === 'object') {
      const prefs = body.preferences;
      if (typeof prefs.hostelClusterId === 'string') {
        const activeCampus =
          db.campuses.find((c) => c.id === db.currentUser.campusId) ?? db.campuses[0];
        const cluster = activeCampus.clusters.find((cl) => cl.id === prefs.hostelClusterId);
        if (cluster) {
          db.currentUser.preferences.hostelClusterId = cluster.id;
          db.currentUser.preferences.hostelLocation = `${cluster.name}, ${activeCampus.name}`;
        }
      }
      if (Array.isArray(prefs.budgetRange) && prefs.budgetRange.length === 2) {
        const min = Math.max(50, Number(prefs.budgetRange[0]));
        const max = Math.max(min, Number(prefs.budgetRange[1]));
        db.currentUser.preferences.budgetRange = [min, max];
      }
      if (Array.isArray(prefs.preferredCuisines)) {
        db.currentUser.preferences.preferredCuisines = prefs.preferredCuisines;
      }
      if (typeof prefs.spiceLevel === 'string') {
        db.currentUser.preferences.spiceLevel = prefs.spiceLevel;
      }
      if (Array.isArray(prefs.dietary)) {
        db.currentUser.preferences.dietary = prefs.dietary;
      }
      if (typeof prefs.notificationsEnabled === 'boolean') {
        db.currentUser.preferences.notificationsEnabled = prefs.notificationsEnabled;
      }
      if (typeof prefs.darkMode === 'boolean') {
        db.currentUser.preferences.darkMode = prefs.darkMode;
      }
    }

    await writeDb(db);

    return NextResponse.json({
      db,
      demand: computeCampusDemandSummary(db, db.currentUser.campusId),
    });
  } catch (err) {
    console.error('PATCH /api/preferences failed:', err);
    return NextResponse.json({ error: 'Failed to update preferences.' }, { status: 500 });
  }
}
