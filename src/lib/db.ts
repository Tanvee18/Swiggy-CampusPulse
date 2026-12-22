
import { promises as fs } from 'fs';
import path from 'path';
import { Pool } from 'pg';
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

let pool: Pool | null = null;

function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured.');
  }

  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 1,
    });
  }

  return pool;
}

export function isProductionServerlessWithoutDb(): boolean {
  return process.env.VERCEL === '1' && !process.env.DATABASE_URL;
}

function assertWritableBackend(): void {
  if (isProductionServerlessWithoutDb()) {
    throw new Error(
      'STORAGE_BACKEND_MISSING: Configure DATABASE_URL in Vercel.'
    );
  }
}

async function readLocalDb(): Promise<CampusPulseDatabase> {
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
    // Seed database if the local file is missing or invalid.
  }

  const seeded = createSeedDatabase();
  await writeLocalDb(seeded);
  return seeded;
}

async function writeLocalDb(db: CampusPulseDatabase): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tempPath = `${DB_PATH}.tmp`;

  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  await fs.rename(tempPath, DB_PATH);
}

async function readNeonDb(): Promise<CampusPulseDatabase> {
  const client = getPool();

  const result = await client.query(
    'SELECT data FROM campuscrave_state WHERE id = 1'
  );

  if (result.rows.length > 0) {
    return result.rows[0].data as CampusPulseDatabase;
  }

  const seeded = createSeedDatabase();

  await client.query(
    `INSERT INTO campuscrave_state (id, data, updated_at)
     VALUES (1, $1::jsonb, NOW())
     ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify(seeded)]
  );

  // Read again in case another request initialized the row first.
  const finalResult = await client.query(
    'SELECT data FROM campuscrave_state WHERE id = 1'
  );

  if (finalResult.rows.length === 0) {
    throw new Error('Could not initialize the Neon database.');
  }

  return finalResult.rows[0].data as CampusPulseDatabase;
}

async function writeNeonDb(db: CampusPulseDatabase): Promise<void> {
  const client = getPool();

  await client.query(
    `INSERT INTO campuscrave_state (id, data, updated_at)
     VALUES (1, $1::jsonb, NOW())
     ON CONFLICT (id)
     DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
    [JSON.stringify(db)]
  );
}

export async function readDb(): Promise<CampusPulseDatabase> {
  assertWritableBackend();

  if (process.env.DATABASE_URL) {
    return readNeonDb();
  }

  return readLocalDb();
}

export async function writeDb(db: CampusPulseDatabase): Promise<void> {
  assertWritableBackend();

  if (process.env.DATABASE_URL) {
    await writeNeonDb(db);
    return;
  }

  await writeLocalDb(db);
}

/**
 * Resets ONLY demo-mode records.
 * Manual-mode records are preserved.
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

  const demoUsers = createSeedDemoUsers();

  const keptSessions = current.sessions.filter(
    (s) =>
      manualUserIds.has(s.userId) ||
      demoUsers.some((du) => du.id === s.userId)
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
