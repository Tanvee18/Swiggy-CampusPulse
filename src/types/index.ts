/**
 * Centralized type definitions for Swiggy CampusPulse
 * Shared across backend API, demand engine, delivery model, and UI.
 */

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
  // Normalized coordinates (0-100) for simulated campus map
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
  occasionNote?: string; // e.g., "Mid-sem exam week"
  clusters: HostelCluster[];
};

export type Restaurant = {
  id: string;
  name: string;
  campusIds: string[];
  image: string;
  cuisines: Cuisine[];
  rating: number;
  reviewCount: number;
  avgPrepMinutes: number;
  distanceToCampusKm: Record<string, number>; // campusId -> km
  baseDeliveryFee: number;
  perKmRate: number;
  minOrder: number;
  maxBatchCapacity: number; // orders a single rider trip can carry
  isOpen: boolean;
  tags: string[];
  location: string;
  dataSource: 'demo' | 'mcp';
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
};

export type WindowParticipant = {
  userId: string;
  name: string;
  hostelClusterId: string;
  hostelName: string;
  avatar?: string;
  joinedAt: string; // ISO string
  estimatedOrderValue: number;
  selectedCuisines: Cuisine[];
  dietary: Dietary[];
};

export type DeliveryCostConfig = {
  baseDispatchFee: number; // INR fixed rider dispatch cost
  perKmRate: number; // INR per km
  perOrderHandlingFee: number; // INR packaging/drop handling per order
  clusterDiscountFactor: number; // 0-0.35 discount when same hostel cluster
  riderBatchCapacity: number; // max orders per batched rider trip
  platformFeePerOrder: number; // INR
  minCoordinatedFeePerStudent: number; // safety floor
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
  hostelClusterIds: string[]; // target delivery clusters (empty = all campus)
  title: string;
  description: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  participatingRestaurants: string[];
  popularItems: string[];
  participants: WindowParticipant[];
  minParticipants: number;
  maxParticipants: number;
  cuisines: Cuisine[];
  tags: string[];
  createdBy?: string;
  isPrivate: boolean;
  inviteCode?: string;
  dataSource: 'demo' | 'user';
};

export type UserPreferences = {
  budgetRange: [number, number]; // [min, max] in INR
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
  hostelClusterId: string;
  restaurantId: string;
  windowId?: string;
  items: { itemId: string; cuisine: Cuisine; price: number; quantity: number }[];
  totalAmount: number;
  deliveryFee: number;
  createdAt: string; // ISO string
};

export type StudentProfile = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  campusId: string;
  hostelClusterId: string;
  preferences: Omit<
    UserPreferences,
    'hostelClusterId' | 'hostelLocation' | 'notificationsEnabled' | 'darkMode'
  >;
  isDemoSeed: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  campusId: string;
  preferences: UserPreferences;
  savedItems: string[];
};

export type DemandFactor = {
  label: string;
  weight: number; // 0-1
  rawSignal: string;
  contribution: number; // 0-100 points contributed
};

export type CuisineDemandScore = {
  cuisine: Cuisine;
  score: number; // 0-100 normalized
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
  computedAt: string;
  modelType: 'rule-based-weighted';
  modelDisclaimer: string;
  overallDemand: 'low' | 'medium' | 'high' | 'very_high';
  overallScore: number;
  topCuisines: CuisineDemandScore[];
  highDemandPeriods: MealPeriodForecast[];
  activeWindowCount: number;
  upcomingWindowCount: number;
  totalActiveParticipants: number;
  totalCampusDemoStudents: number;
  averageEstimatedDeliveryFee: number;
  averageEstimatedSavings: number;
  clusterDistribution: ClusterDemandBreakdown[];
  peakPeriodLabel: string;
};

export type WindowRecommendation = {
  windowId: string;
  matchScore: number; // 0-100
  reasons: string[];
  budgetFit: boolean;
  cuisineOverlap: Cuisine[];
  dietaryFit: boolean;
  clusterMatch: boolean;
};

export type RestaurantPrepCommitment = {
  restaurantId: string;
  campusId: string;
  windowId: string;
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
  isDemoData: true;
  deliveryConfig: DeliveryCostConfig;
  campuses: Campus[];
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  students: StudentProfile[];
  currentUser: User;
  mealWindows: SmartMealWindow[];
  historicalOrders: HistoricalOrder[];
  prepCommitments: RestaurantPrepCommitment[];
};

export type McpIntegrationStatus = {
  configured: boolean;
  live: boolean;
  provider: 'swiggy-mcp';
  activeDataSource: 'demo' | 'mcp';
  message: string;
  checkedAt: string;
};
