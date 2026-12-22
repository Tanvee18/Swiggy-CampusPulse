import { create } from 'zustand';
import type {
  AppMode,
  Campus,
  CampusDemandSummary,
  ClientDatabaseView,
  Cuisine,
  DeliveryCostBreakdown,
  Dietary,
  McpIntegrationStatus,
  RestaurantForecast,
  SafeUser,
  SmartMealWindow,
  SpiceLevel,
  UserPreferences,
  UserRole,
  WindowRecommendation,
} from '@/types';
import {
  computeCampusDemandSummary,
  computeRestaurantForecast,
  getWindowStatus,
  scoreWindowRecommendation,
} from '@/lib/demand-engine';
import { calculateWindowDeliveryCost } from '@/lib/delivery-cost';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  mode: AppMode;
  campusId?: string;
  hostelClusterId?: string;
  // Manual mode admin campus creation
  campusName?: string;
  campusLocation?: string;
  hostels?: string;
  departments?: string;
  studentCount?: number;
  // Restaurant partner onboarding
  restaurantName?: string;
  restaurantLocation?: string;
  cuisines?: Cuisine[];
  avgPrepMinutes?: number;
  distanceKm?: number;
  // Student onboarding
  preferredCuisines?: Cuisine[];
}

interface CreateWindowPayload {
  title: string;
  description: string;
  cuisines: Cuisine[];
  minParticipants: number;
  maxParticipants: number;
  durationMinutes: number;
  isPrivate: boolean;
  hostelClusterIds: string[];
}

interface JoinWindowPayload {
  budgetRange?: [number, number];
  selectedCuisines?: Cuisine[];
  spiceLevel?: SpiceLevel;
  dietary?: Dietary[];
}

interface AppState {
  db: ClientDatabaseView | null;
  demand: CampusDemandSummary | null;
  mcpStatus: McpIntegrationStatus | null;
  authChecked: boolean;
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  isDarkMode: boolean;

  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ ok: boolean; user?: SafeUser; error?: string }>;
  register: (payload: RegisterPayload) => Promise<{ ok: boolean; user?: SafeUser; error?: string }>;
  logout: () => Promise<void>;

  selectCampus: (campusId: string) => Promise<void>;
  selectHostelCluster: (clusterId: string) => Promise<void>;
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<void>;
  joinWindow: (
    windowId: string,
    payload?: JoinWindowPayload
  ) => Promise<{ ok: boolean; error?: string; costBreakdown?: DeliveryCostBreakdown; alreadyJoined?: boolean }>;
  leaveWindow: (windowId: string) => Promise<{ ok: boolean; error?: string }>;
  createWindow: (
    payload: CreateWindowPayload
  ) => Promise<{ ok: boolean; window?: SmartMealWindow; error?: string }>;
  togglePrepCommitment: (
    restaurantId: string,
    windowId: string,
    batchQuantities: { itemId: string; quantity: number }[]
  ) => Promise<{ ok: boolean; error?: string }>;
  updateRestaurant: (payload: {
    restaurantId: string;
    name?: string;
    location?: string;
    avgPrepMinutes?: number;
    isOpen?: boolean;
    cuisines?: Cuisine[];
    newItem?: { name: string; price: number; description?: string; cuisine?: Cuisine; isVeg?: boolean };
  }) => Promise<{ ok: boolean; error?: string }>;
  updateCampusAdmin: (payload: {
    name?: string;
    location?: string;
    occasionNote?: string;
    departments?: string[];
    newCluster?: { name: string; zone?: string; distanceFromGateKm?: number; studentCapacity?: number };
  }) => Promise<{ ok: boolean; error?: string }>;
  addAdminRestaurant: (payload: {
    name: string;
    location?: string;
    cuisines?: Cuisine[];
    avgPrepMinutes?: number;
    distanceKm?: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  resetDemoData: () => Promise<void>;
  toggleDarkMode: () => void;

  getCurrentCampus: () => Campus | null;
  getCampusWindows: () => SmartMealWindow[];
  getWindowById: (id: string) => SmartMealWindow | undefined;
  getWindowCost: (w: SmartMealWindow) => DeliveryCostBreakdown | null;
  getWindowRecommendation: (w: SmartMealWindow) => WindowRecommendation | null;
  getJoinedWindows: () => SmartMealWindow[];
  getTotalDeliverySavings: () => number;
  getRestaurantForecast: (restaurantId: string) => RestaurantForecast | null;
}

export const useAppStore = create<AppState>()((set, get) => ({
  db: null,
  demand: null,
  mcpStatus: null,
  authChecked: false,
  isLoading: false,
  isSyncing: false,
  error: null,
  isDarkMode: false,

  hydrate: async () => {
    set({ isLoading: !get().db, error: null });
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (res.status === 401) {
        set({
          db: null,
          demand: null,
          mcpStatus: null,
          authChecked: true,
          isLoading: false,
        });
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load CampusCrave data');
      set({
        db: data.db,
        demand: data.demand,
        mcpStatus: data.mcpStatus,
        authChecked: true,
        isLoading: false,
        isDarkMode: Boolean(data.db?.currentUser?.preferences?.darkMode),
      });
    } catch (err) {
      set({
        authChecked: true,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Network error loading data.',
      });
    }
  },

  login: async (email, password) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({
        db: data.db,
        demand: data.demand,
        authChecked: true,
        isSyncing: false,
        isDarkMode: Boolean(data.user?.preferences?.darkMode),
      });
      return { ok: true, user: data.user };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  register: async (payload) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({
        db: data.db,
        demand: data.demand,
        authChecked: true,
        isSyncing: false,
      });
      return { ok: true, user: data.user };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  logout: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      set({ db: null, demand: null, error: null, authChecked: true });
    }
  },

  selectCampus: async (campusId) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campusId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to switch campus');
      set({ db: data.db, demand: data.demand, isSyncing: false });
    } catch (err) {
      set({
        isSyncing: false,
        error: err instanceof Error ? err.message : 'Failed to switch campus.',
      });
    }
  },

  selectHostelCluster: async (hostelClusterId) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: { hostelClusterId } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update hostel cluster');
      set({ db: data.db, demand: data.demand, isSyncing: false });
    } catch (err) {
      set({
        isSyncing: false,
        error: err instanceof Error ? err.message : 'Failed to update hostel cluster.',
      });
    }
  },

  updatePreferences: async (preferences) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save preferences');
      set({ db: data.db, demand: data.demand, isSyncing: false });
    } catch (err) {
      set({
        isSyncing: false,
        error: err instanceof Error ? err.message : 'Failed to save preferences.',
      });
    }
  },

  joinWindow: async (windowId, payload = {}) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch(`/api/windows/${encodeURIComponent(windowId)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({ db: data.db, demand: data.demand, isSyncing: false });
      return {
        ok: true,
        costBreakdown: data.costBreakdown,
        alreadyJoined: data.alreadyJoined,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to join window.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  leaveWindow: async (windowId) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch(`/api/windows/${encodeURIComponent(windowId)}/leave`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({ db: data.db, demand: data.demand, isSyncing: false });
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to leave window.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  createWindow: async (payload) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/windows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({ db: data.db, demand: data.demand, isSyncing: false });
      return { ok: true, window: data.window };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create window.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  togglePrepCommitment: async (restaurantId, windowId, batchQuantities) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/restaurant/prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurantId, windowId, batchQuantities }),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({ db: data.db, isSyncing: false });
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update prep schedule.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  updateRestaurant: async (payload) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/restaurant/manage', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({ db: data.db, isSyncing: false });
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update restaurant.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  updateCampusAdmin: async (payload) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/admin/campus', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({ db: data.db, demand: data.demand, isSyncing: false });
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update campus.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  addAdminRestaurant: async (payload) => {
    set({ isSyncing: true, error: null });
    try {
      const res = await fetch('/api/admin/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        set({ isSyncing: false, error: data.error });
        return { ok: false, error: data.error };
      }
      set({ db: data.db, isSyncing: false });
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add restaurant.';
      set({ isSyncing: false, error: message });
      return { ok: false, error: message };
    }
  },

  resetDemoData: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset demo data');
      set({
        db: data.db,
        demand: data.demand,
        mcpStatus: data.mcpStatus,
        isLoading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Reset failed.';
      set({ isLoading: false, error: message });
      throw new Error(message);
    }
  },

  toggleDarkMode: () => {
    const next = !get().isDarkMode;
    set({ isDarkMode: next });
    if (get().db) {
      get().updatePreferences({ darkMode: next });
    }
  },

  getCurrentCampus: () => {
    const db = get().db;
    if (!db) return null;
    return db.campuses.find((c) => c.id === db.currentUser.campusId) ?? db.campuses[0] ?? null;
  },

  getCampusWindows: () => {
    const db = get().db;
    const campus = get().getCurrentCampus();
    if (!db || !campus) return [];
    return db.mealWindows
      .filter((w) => w.campusId === campus.id)
      .sort((a, b) => {
        const order = { live: 0, upcoming: 1, expired: 2 };
        const diff = order[getWindowStatus(a)] - order[getWindowStatus(b)];
        if (diff !== 0) return diff;
        return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      });
  },

  getWindowById: (id) => get().db?.mealWindows.find((w) => w.id === id),

  getWindowCost: (w) => {
    const db = get().db;
    if (!db) return null;
    const campus = db.campuses.find((c) => c.id === w.campusId);
    return calculateWindowDeliveryCost(
      w,
      db.restaurants,
      campus,
      db.deliveryConfig,
      db.currentUser.preferences.hostelClusterId
    );
  },

  getWindowRecommendation: (w) => {
    const db = get().db;
    if (!db) return null;
    return scoreWindowRecommendation(w, db.currentUser, db.students, db.menuItems);
  },

  getJoinedWindows: () => {
    const db = get().db;
    if (!db) return [];
    return db.mealWindows.filter((w) =>
      w.participants.some((p) => p.userId === db.currentUser.id)
    );
  },

  getTotalDeliverySavings: () => {
    const db = get().db;
    if (!db) return 0;
    return get()
      .getJoinedWindows()
      .reduce((sum, w) => {
        const cost = get().getWindowCost(w);
        return sum + (cost?.savingsPerStudent ?? 0);
      }, 0);
  },

  getRestaurantForecast: (restaurantId) => {
    const db = get().db;
    const campus = get().getCurrentCampus();
    if (!db || !campus) return null;
    return computeRestaurantForecast(db, restaurantId, campus.id);
  },
}));

export { computeCampusDemandSummary };
