import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/db';
import type { AppMode } from '@/types';

/**
 * Public campus catalog for registration & onboarding ONLY.
 * Returns non-sensitive campus names and hostel cluster labels.
 */
export async function GET(request: NextRequest) {
  try {
    const modeParam = request.nextUrl.searchParams.get('mode') as AppMode | null;
    const db = await readDb();
    const campuses = db.campuses
      .filter((c) => !modeParam || c.mode === modeParam)
      .map((c) => ({
        id: c.id,
        name: c.name,
        shortName: c.shortName,
        location: c.location,
        mode: c.mode,
        clusters: c.clusters.map((cl) => ({ id: cl.id, name: cl.name, zone: cl.zone })),
      }));
    return NextResponse.json({ campuses });
  } catch (err) {
    console.error('GET /api/campuses failed:', err);
    return NextResponse.json({ error: 'Failed to load campuses.' }, { status: 500 });
  }
}
