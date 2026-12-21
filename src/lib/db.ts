import { promises as fs } from 'fs';
import path from 'path';
import type { CampusPulseDatabase } from '@/types';
import { createSeedDatabase } from '@/lib/seed-data';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'campuspulse-db.json');

/**
 * Simple persistent JSON file store for the local Next.js prototype.
 * Ensures student & restaurant dashboards share the exact same persisted state
 * across page refreshes, route transitions, and server restarts.
 */
async function ensureDbExists(): Promise<CampusPulseDatabase> {
  await fs.mkdir(DB_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as CampusPulseDatabase;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.mealWindows)) {
      return parsed;
    }
  } catch {
    // Missing or invalid file — seed fresh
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

export async function resetDb(): Promise<CampusPulseDatabase> {
  const seeded = createSeedDatabase();
  await writeDb(seeded);
  return seeded;
}
