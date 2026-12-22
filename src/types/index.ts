/**
 * Centralized type definitions for Swiggy CampusCrave
 * Multi-tenant, dual-mode (Demo + Manual) schema shared across API, engines, and UI.
 */

export type AppMode = 'demo' | 'manual';
export type UserRole = 'student' | 'restaurant_partner' | 'campus_admin';

export type Cuisine =
  | 'North Indian'
  | 'South Indian'
  | 'Chinese'
  | 'Italian'
  | 'Mexican'
  | 'Thai'
  | 'Japanese'
  | 'Continental'
  | 'Biryani'
  | 'Fast Food'
  | 'Desserts'
  | 'Beverages'
  | 'Healthy'
  | 'Street Food'
  | 'Mughlai'
  | 'Tiffin'
  | 'Asian'
  | 'American'
  | 'Salads'
  | 'Smoothies'
  | 'Tibetan'
  | 'Rolls';

export type SpiceLevel = 'Mild' | 'Medium' | 'Hot' | 'Extra Hot';
export type Dietary = 'Vegetarian' | 'Vegan' | 'Halal' | 'Jain' | 'Gluten-Free' | 'Keto' | 'None';

export type HostelCluster = {
  id: string;
  campusId: string;
  name: string;
  zone: string;
  distanceFromGateKm: number;
  studentCapacity: number;
  mapX: number;
  mapY: number;
};

export type Campus = {
  id: string;
  name: string;
  shortName: string;
  location: string;
  studentCount: number;
  timezone: string;
  occasionNote?: string;
  departments?: string[];
  clusters: HostelCluster[];
  mode: AppMode;
  createdByUserId?: string;
};

export type Restaurant = {
  id: string;
  name: string;
  campusIds: string[];
  ownerUserId?: string;
  image: string;
  cuisines: Cuisine[];
  rating: number;
  reviewCount: number;
  avgPrepMinutes: number;
  distanceToCampusKm: Record<string, number>;
  baseDeliveryFee: number;
  perKmRate: number;
  minOrder: number;
  maxBatchCapacity: number;
  isOpen: boolean;
  tags: string[];
  location: string;
  mode: AppMode;
  dataSource: 'demo' | 'manual' | 'mcp';
};

export type MenuItem = {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  cuisine: Cuisine;
  spiceLevel: SpiceLevel;
  dietary: Dietary[];
  isVeg: boolean;
  isPopular: boolean;
  tags: string[];
  mode: AppMode;
};

export type WindowParticipant = {
  userId: string;
  name: string;
  hostelClusterId: string;
  hostelName: string;
  avatar?: string;
  joinedAt: string;
  estimatedOrderValue: number;
  selectedCuisines: Cuisine[];
  dietary: Dietary[];
};

export type DeliveryCostConfig = {
  baseDispatchFee: number;
  perKmRate: number;
  perOrderHandlingFee: number;
  clusterDiscountFactor: number;
  riderBatchCapacity: number;
  platformFeePerOrder: number;
  minCoordinatedFeePerStudent: number;
};

export type DeliveryCostBreakdown = {
  individualEstimatedFee: number;
  coordinatedEstimatedFee: number;
  savingsPerStudent: number;
  totalEstimatedSavings: number;
  savingsPercent: number;
  riderTripsIndividual: number;
  riderTripsCoordinated: number;
  riderTripsSaved: number;
  avgDistanceKm: number;
  participantCount: number;
  isEstimate: true;
  formulaSummary: string;
};

export type SmartMealWindow = {
  id: string;
  campusId: string;
  mode: AppMode;
  hostelClusterIds: string[];
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  participatingRestaurants: string[];
  popularItems: string[];
  participants: WindowParticipant[];
  minParticipants: number;
  maxParticipants: number;
  cuisines: Cuisine[];
  tags: string[];
  createdByUserId?: string;
  createdBy?: string;
  isPrivate: boolean;
  inviteCode?: string;
  dataSource: 'demo' | 'user';
};

export type UserPreferences = {
  budgetRange: [number, number];
  preferredCuisines: Cuisine[];
  spiceLevel: SpiceLevel;
  dietary: Dietary[];
  hostelClusterId: string;
  hostelLocation: string;
  notificationsEnabled: boolean;
  darkMode: boolean;
};

export type HistoricalOrder = {
  id: string;
  userId: string;
  campusId: string;
  mode: AppMode;
  hostelClusterId: string;
  restaurantId: string;
  windowId?: string;
  items: { itemId: string; cuisine: Cuisine; price: number; quantity: number }[];
  totalAmount: number;
  deliveryFee: number;
  createdAt: string;
};

/**
 * Persistent authenticated account stored server-side.
 * NEVER send `passwordHash` to clients — always use `SafeUser`.
 */
export type UserAccount = {
  id: string;
  name: string;
  email: string;
  passwordHash: string; // scrypt:<saltHex>:<hashHex>
  role: UserRole;
  campusId: string;
  mode: AppMode;
  restaurantId?: string; // Owned restaurant ID for restaurant_partner
  avatar?: string;
  preferences: UserPreferences;
  savedItems: string[];
  isDemoSeed: boolean;
  createdAt: string;
};

export type SafeUser = Omit<UserAccount, 'passwordHash'>;

export type SessionRecord = {
  tokenHash: string; // SHA-256 hex digest of cookie token
  userId: string;
  createdAt: string;
  expiresAt: string;
};

export type StudentProfile = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  campusId: string;
  mode: AppMode;
  hostelClusterId: string;
  preferences: Omit<
    UserPreferences,
    'hostelClusterId' | 'hostelLocation' | 'notificationsEnabled' | 'darkMode'
  >;
  isDemoSeed: boolean;
};

export type User = SafeUser;

export type DemandFactor = {
  label: string;
  weight: number;
  rawSignal: string;
  contribution: number;
  isAvailable?: boolean;
};

export type CuisineDemandScore = {
  cuisine: Cuisine;
  score: number;
  interestedStudents: number;
  activeParticipants: number;
  historicalOrders: number;
  factors: DemandFactor[];
};

export type MealPeriodForecast = {
  id: string;
  label: string;
  startHour: number;
  endHour: number;
  predictedOrders: number;
  demandLevel: 'low' | 'medium' | 'high' | 'very_high';
  topCuisine: Cuisine | null;
};

export type ClusterDemandBreakdown = {
  clusterId: string;
  clusterName: string;
  zone: string;
  activeParticipants: number;
  interestedStudents: number;
  demandScore: number;
  mapX: number;
  mapY: number;
};

export type CampusDemandSummary = {
  campusId: string;
  mode: AppMode;
  computedAt: string;
  modelType: 'rule-based-weighted';
  modelDisclaimer: string;
  historicalDataAvailable: boolean;
  overallDemand: 'low' | 'medium' | 'high' | 'very_high';
  overallScore: number;
  topCuisines: CuisineDemandScore[];
  highDemandPeriods: MealPeriodForecast[];
  activeWindowCount: number;
  upcomingWindowCount: number;
  totalActiveParticipants: number;
  totalCampusStudents: number;
  averageEstimatedDeliveryFee: number;
  averageEstimatedSavings: number;
  clusterDistribution: ClusterDemandBreakdown[];
  peakPeriodLabel: string;
};

export type WindowRecommendation = {
  windowId: string;
  matchScore: number;
  reasons: string[];
  budgetFit: boolean;
  cuisineOverlap: Cuisine[];
  dietaryFit: boolean;
  clusterMatch: boolean;
};

export type RestaurantPrepCommitment = {
  restaurantId: string;
  campusId: string;
  mode: AppMode;
  windowId: string;
  committedByUserId?: string;
  committedAt: string;
  batchQuantities: { itemId: string; quantity: number }[];
};

export type RestaurantForecast = {
  restaurantId: string;
  campusId: string;
  actualActiveParticipants: number;
  actualJoinedOrderValue: number;
  forecastedOrders: number;
  forecastedRevenue: number;
  historicalDataAvailable: boolean;
  upcomingWindows: {
    windowId: string;
    title: string;
    startTime: string;
    endTime: string;
    status: 'upcoming' | 'live' | 'expired';
    currentParticipants: number;
    expectedParticipants: number;
  }[];
  hourlyDemand: { hour: number; label: string; orders: number; isActualHeavy: boolean }[];
  suggestedPrep: { itemId: string; name: string; price: number; quantity: number; basis: string }[];
  isCommitted: boolean;
  forecastNote: string;
};

export type CampusPulseDatabase = {
  version: number;
  seededAt: string;
  deliveryConfig: DeliveryCostConfig;
  campuses: Campus[];
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  students: StudentProfile[];
  users: UserAccount[];
  sessions: SessionRecord[];
  mealWindows: SmartMealWindow[];
  historicalOrders: HistoricalOrder[];
  prepCommitments: RestaurantPrepCommitment[];
};

/**
 * Sanitized slice of DB returned to an authenticated user (scoped to their campus & mode).
 */
export type ClientDatabaseView = {
  version: number;
  mode: AppMode;
  isDemoData: boolean;
  deliveryConfig: DeliveryCostConfig;
  campuses: Campus[]; // Only campuses in user's mode
  restaurants: Restaurant[]; // Only restaurants in user's campus & mode
  menuItems: MenuItem[];
  students: StudentProfile[]; // Scoped to user's campus & mode
  currentUser: SafeUser;
  mealWindows: SmartMealWindow[]; // Scoped to user's campus & mode
  historicalOrders: HistoricalOrder[]; // Scoped to user's campus & mode
  prepCommitments: RestaurantPrepCommitment[];
};

export type McpIntegrationStatus = {
  configured: boolean;
  live: boolean;
  provider: 'swiggy-mcp';
  activeDataSource: 'demo' | 'manual' | 'mcp';
  message: string;
  missingRequirements: string[];
  checkedAt: string;
};
