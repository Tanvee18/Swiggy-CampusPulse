import { promises as fs } from 'fs';
import path from 'path';
import type { CampusPulseDatabase } from '@/types';
import {
  createSeedDatabase,
  createSeedDemoOrders,
  createSeedDemoUsers,
  createSeedDemoWindows,
  seededDemoCampuses,
  seededDemoMenuItems,
  seededDemoRestaurants,
  seededDemoStudents,
} from '@/lib/seed-data';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'campuspulse-db.json');

/**
 * Persistent JSON database store for the local Next.js prototype.
 * Preserves existing file path (`data/campuspulse-db.json`) and upgrades v1 -> v2 cleanly.
 */
async function ensureDbExists(): Promise<CampusPulseDatabase> {
  await fs.mkdir(DB_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as CampusPulseDatabase;
    if (
      parsed &&
      parsed.version === 2 &&
      Array.isArray(parsed.users) &&
      Array.isArray(parsed.sessions) &&
      Array.isArray(parsed.mealWindows)
    ) {
      return parsed;
    }
  } catch {
    // Missing or older v1 schema — re-seed cleanly
  }
  const seeded = createSeedDatabase();
  await writeDb(seeded);
  return seeded;
}

export async function readDb(): Promise<CampusPulseDatabase> {
  return ensureDbExists();
}

export async function writeDb(db: CampusPulseDatabase): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tempPath = `${DB_PATH}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  await fs.rename(tempPath, DB_PATH);
}

/**
 * Resets ONLY `mode === 'demo'` records back to the seeded baseline.
 * Manual-mode campuses, users, sessions, restaurants, menus, windows, and prep
 * commitments are NEVER modified or deleted.
 */
export async function resetDemoDataOnly(): Promise<CampusPulseDatabase> {
  const current = await readDb();

  const manualCampuses = current.campuses.filter((c) => c.mode === 'manual');
  const manualRestaurants = current.restaurants.filter((r) => r.mode === 'manual');
  const manualMenuItems = current.menuItems.filter((m) => m.mode === 'manual');
  const manualStudents = current.students.filter((s) => s.mode === 'manual');
  const manualUsers = current.users.filter((u) => u.mode === 'manual');
  const manualUserIds = new Set(manualUsers.map((u) => u.id));
  const manualWindows = current.mealWindows.filter((w) => w.mode === 'manual');
  const manualOrders = current.historicalOrders.filter((o) => o.mode === 'manual');
  const manualPrep = current.prepCommitments.filter((p) => p.mode === 'manual');

  // Preserve active sessions for manual users and current demo admins so the caller isn't needlessly broken
  const demoUsers = createSeedDemoUsers();
  const keptSessions = current.sessions.filter(
    (s) => manualUserIds.has(s.userId) || demoUsers.some((du) => du.id === s.userId)
  );

  const nextDb: CampusPulseDatabase = {
    version: 2,
    seededAt: new Date().toISOString(),
    deliveryConfig: current.deliveryConfig,
    campuses: [...seededDemoCampuses, ...manualCampuses],
    restaurants: [...seededDemoRestaurants, ...manualRestaurants],
    menuItems: [...seededDemoMenuItems, ...manualMenuItems],
    students: [...seededDemoStudents, ...manualStudents],
    users: [...demoUsers, ...manualUsers],
    sessions: keptSessions,
    mealWindows: [...createSeedDemoWindows(), ...manualWindows],
    historicalOrders: [...createSeedDemoOrders(), ...manualOrders],
    prepCommitments: [...manualPrep],
  };

  await writeDb(nextDb);
  return nextDb;
}
