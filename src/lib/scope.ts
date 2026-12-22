import type { CampusPulseDatabase, ClientDatabaseView, UserAccount } from '@/types';
import { sanitizeUser } from '@/lib/auth';

/**
 * Multi-tenant projection helper.
 * Ensures every API response only exposes records belonging to the authenticated
 * user's mode and campus (and restaurant ownership for partner private actions).
 */
export function buildScopedClientView(
  db: CampusPulseDatabase,
  user: UserAccount
): ClientDatabaseView {
  const mode = user.mode;
  const campusId = user.campusId;

  const campuses = db.campuses.filter((c) => c.mode === mode);
  const restaurants = db.restaurants.filter(
    (r) => r.mode === mode && r.campusIds.includes(campusId)
  );
  const restaurantIds = new Set(restaurants.map((r) => r.id));

  const menuItems = db.menuItems.filter(
    (m) => m.mode === mode && restaurantIds.has(m.restaurantId)
  );
  const students = db.students.filter((s) => s.mode === mode && s.campusId === campusId);
  const mealWindows = db.mealWindows.filter((w) => w.mode === mode && w.campusId === campusId);
  const historicalOrders = db.historicalOrders.filter(
    (o) => o.mode === mode && o.campusId === campusId
  );
  const prepCommitments = db.prepCommitments.filter(
    (p) => p.mode === mode && p.campusId === campusId
  );

  return {
    version: db.version,
    mode,
    isDemoData: mode === 'demo',
    deliveryConfig: db.deliveryConfig,
    campuses,
    restaurants,
    menuItems,
    students,
    currentUser: sanitizeUser(user),
    mealWindows,
    historicalOrders,
    prepCommitments,
  };
}
