import type {
  AppMode,
  Campus,
  CampusDemandSummary,
  CampusPulseDatabase,
  ClientDatabaseView,
  ClusterDemandBreakdown,
  Cuisine,
  CuisineDemandScore,
  DemandFactor,
  HistoricalOrder,
  MealPeriodForecast,
  MenuItem,
  Restaurant,
  RestaurantForecast,
  SmartMealWindow,
  StudentProfile,
  User,
  WindowRecommendation,
} from '@/types';
import { calculateWindowDeliveryCost } from '@/lib/delivery-cost';

type DemandDbInput = CampusPulseDatabase | ClientDatabaseView;

/**
 * Transparent Rule-Based Weighted Demand Intelligence Engine for CampusCrave.
 *
 * Weights (preserved across both Demo Mode and Manual Mode):
 *   - 30% Student Preferences
 *   - 35% Active Meal Window Participation
 *   - 20% Historical Orders
 *   - 15% Meal Timing & Campus Context
 *
 * IMPORTANT: When `historicalOrders` is empty (e.g. a newly created Manual Mode campus),
 * the engine NEVER fabricates history. It marks the factor `isAvailable: false`,
 * contributes 0 pts for history, and sets `historicalDataAvailable: false`.
 */

export const DEMAND_WEIGHTS = {
  studentPreferences: 0.3,
  activeParticipation: 0.35,
  historicalOrders: 0.2,
  timingAndOccasion: 0.15,
} as const;

export type DerivedWindowStatus = 'upcoming' | 'live' | 'expired';

export function getWindowStatus(w: SmartMealWindow, nowMs: number = Date.now()): DerivedWindowStatus {
  const start = new Date(w.startTime).getTime();
  const end = new Date(w.endTime).getTime();
  if (nowMs >= end) return 'expired';
  if (nowMs >= start && nowMs < end) return 'live';
  return 'upcoming';
}

export function getWindowProgressPercent(w: SmartMealWindow): number {
  if (w.minParticipants <= 0) return 100;
  return Math.min(100, Math.round((w.participants.length / w.minParticipants) * 100));
}

function classifyDemandLevel(score: number): 'low' | 'medium' | 'high' | 'very_high' {
  if (score >= 78) return 'very_high';
  if (score >= 58) return 'high';
  if (score >= 35) return 'medium';
  return 'low';
}

export function computeCuisineDemandScores(
  campus: Campus,
  students: StudentProfile[],
  windows: SmartMealWindow[],
  historicalOrders: HistoricalOrder[],
  now: Date = new Date()
): CuisineDemandScore[] {
  const mode: AppMode = campus.mode;
  const campusStudents = students.filter((s) => s.campusId === campus.id && s.mode === mode);
  const campusWindows = windows.filter(
    (w) => w.campusId === campus.id && w.mode === mode && getWindowStatus(w, now.getTime()) !== 'expired'
  );
  const campusOrders = historicalOrders.filter((o) => o.campusId === campus.id && o.mode === mode);
  const hasHistory = campusOrders.length > 0;

  const cuisineSet = new Set<Cuisine>();
  campusStudents.forEach((s) => s.preferences.preferredCuisines.forEach((c) => cuisineSet.add(c)));
  campusWindows.forEach((w) => w.cuisines.forEach((c) => cuisineSet.add(c)));
  campusOrders.forEach((o) => o.items.forEach((i) => cuisineSet.add(i.cuisine)));

  const cuisines = Array.from(cuisineSet);
  if (cuisines.length === 0) return [];

  const maxPrefCount = Math.max(
    1,
    ...cuisines.map(
      (c) => campusStudents.filter((s) => s.preferences.preferredCuisines.includes(c)).length
    )
  );
  const maxActiveCount = Math.max(
    1,
    ...cuisines.map((c) =>
      campusWindows.reduce((sum, w) => {
        if (!w.cuisines.includes(c)) return sum;
        const explicitCount = w.participants.filter((p) => p.selectedCuisines.includes(c)).length;
        return sum + Math.max(explicitCount, Math.round(w.participants.length * 0.5));
      }, 0)
    )
  );
  const maxHistoricalCount = hasHistory
    ? Math.max(
        1,
        ...cuisines.map((c) =>
          campusOrders.reduce(
            (sum, o) =>
              sum + o.items.filter((i) => i.cuisine === c).reduce((s, i) => s + i.quantity, 0),
            0
          )
        )
      )
    : 1;

  const hour = now.getHours();
  const isWeekend = now.getDay() === 0 || now.getDay() === 6;
  const occasionBoost = campus.occasionNote ? 0.2 : 0;

  const scores: CuisineDemandScore[] = cuisines.map((cuisine) => {
    const interestedStudents = campusStudents.filter((s) =>
      s.preferences.preferredCuisines.includes(cuisine)
    ).length;

    const activeParticipants = campusWindows.reduce((sum, w) => {
      if (!w.cuisines.includes(cuisine)) return sum;
      const explicitCount = w.participants.filter((p) => p.selectedCuisines.includes(cuisine)).length;
      return sum + (explicitCount > 0 ? explicitCount : Math.round(w.participants.length * 0.4));
    }, 0);

    const historicalCount = hasHistory
      ? campusOrders.reduce(
          (sum, o) =>
            sum + o.items.filter((i) => i.cuisine === cuisine).reduce((s, i) => s + i.quantity, 0),
          0
        )
      : 0;

    const prefNormalized = campusStudents.length > 0 ? interestedStudents / maxPrefCount : 0;
    const activeNormalized = campusWindows.length > 0 ? activeParticipants / maxActiveCount : 0;
    const histNormalized = hasHistory ? historicalCount / maxHistoricalCount : 0;

    let timingAffinity = 0.45;
    if (hour >= 11 && hour <= 15 && ['Biryani', 'North Indian', 'South Indian', 'Chinese'].includes(cuisine)) {
      timingAffinity = 0.85;
    } else if (hour >= 16 && hour <= 18 && ['Street Food', 'Fast Food', 'Beverages'].includes(cuisine)) {
      timingAffinity = 0.85;
    } else if (hour >= 19 && hour <= 23 && ['Biryani', 'Chinese', 'Italian', 'Healthy', 'Fast Food'].includes(cuisine)) {
      timingAffinity = 0.9;
    }
    if (isWeekend && ['Biryani', 'Italian', 'Fast Food', 'Desserts'].includes(cuisine)) {
      timingAffinity = Math.min(1, timingAffinity + 0.15);
    }
    timingAffinity = Math.min(1, timingAffinity + occasionBoost);

    const factors: DemandFactor[] = [
      {
        label: 'Student Preferences',
        weight: DEMAND_WEIGHTS.studentPreferences,
        rawSignal:
          campusStudents.length > 0
            ? `${interestedStudents}/${campusStudents.length} registered students prefer ${cuisine}`
            : 'No student preference records yet',
        contribution: Math.round(prefNormalized * DEMAND_WEIGHTS.studentPreferences * 100),
        isAvailable: campusStudents.length > 0,
      },
      {
        label: 'Active Window Participation',
        weight: DEMAND_WEIGHTS.activeParticipation,
        rawSignal:
          campusWindows.length > 0
            ? `${activeParticipants} active participant signal${activeParticipants === 1 ? '' : 's'}`
            : 'No active Meal Windows yet',
        contribution: Math.round(activeNormalized * DEMAND_WEIGHTS.activeParticipation * 100),
        isAvailable: campusWindows.length > 0,
      },
      {
        label: 'Historical Orders',
        weight: DEMAND_WEIGHTS.historicalOrders,
        rawSignal: hasHistory
          ? `${historicalCount} recorded past item${historicalCount === 1 ? '' : 's'}`
          : 'No historical orders available — estimate uses other signals',
        contribution: hasHistory ? Math.round(histNormalized * DEMAND_WEIGHTS.historicalOrders * 100) : 0,
        isAvailable: hasHistory,
      },
      {
        label: 'Timing & Campus Context',
        weight: DEMAND_WEIGHTS.timingAndOccasion,
        rawSignal: campus.occasionNote
          ? `${hour}:00 meal slot + ${campus.occasionNote}`
          : `${hour}:00 meal slot${isWeekend ? ' (weekend)' : ' (weekday)'}`,
        contribution: Math.round(timingAffinity * DEMAND_WEIGHTS.timingAndOccasion * 100),
        isAvailable: true,
      },
    ];

    const totalScore = Math.min(
      100,
      factors.reduce((sum, f) => sum + f.contribution, 0)
    );

    return {
      cuisine,
      score: totalScore,
      interestedStudents,
      activeParticipants,
      historicalOrders: historicalCount,
      factors,
    };
  });

  return scores.sort((a, b) => b.score - a.score);
}

function computeMealPeriods(
  campusWindows: SmartMealWindow[],
  campusOrders: HistoricalOrder[]
): MealPeriodForecast[] {
  const buckets = [
    { id: 'lunch', label: 'Lunch (12–3 PM)', startHour: 12, endHour: 15 },
    { id: 'evening', label: 'Evening (4–7 PM)', startHour: 16, endHour: 19 },
    { id: 'dinner', label: 'Dinner (7–10 PM)', startHour: 19, endHour: 22 },
    { id: 'late', label: 'Late Night (10 PM–2 AM)', startHour: 22, endHour: 26 },
  ];

  const forecasts: MealPeriodForecast[] = buckets.map((b) => {
    const matchingWindows = campusWindows.filter((w) => {
      const h = new Date(w.startTime).getHours();
      const adjH = h < 4 ? h + 24 : h;
      return adjH >= b.startHour && adjH < b.endHour;
    });
    const windowParticipants = matchingWindows.reduce((s, w) => s + w.participants.length, 0);

    const matchingOrders = campusOrders.filter((o) => {
      const h = new Date(o.createdAt).getHours();
      const adjH = h < 4 ? h + 24 : h;
      return adjH >= b.startHour && adjH < b.endHour;
    }).length;

    const predictedOrders = windowParticipants + matchingOrders * 2;
    const cuisineCounts = new Map<Cuisine, number>();
    matchingWindows.forEach((w) =>
      w.cuisines.forEach((c) => cuisineCounts.set(c, (cuisineCounts.get(c) ?? 0) + w.participants.length))
    );
    const topCuisine =
      Array.from(cuisineCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    return {
      id: b.id,
      label: b.label,
      startHour: b.startHour,
      endHour: b.endHour,
      predictedOrders,
      demandLevel: classifyDemandLevel(Math.min(100, predictedOrders * 3)),
      topCuisine,
    };
  });

  return forecasts.sort((a, b) => b.predictedOrders - a.predictedOrders);
}

export function computeCampusDemandSummary(
  db: DemandDbInput,
  campusId: string,
  mode?: AppMode,
  now: Date = new Date()
): CampusDemandSummary {
  const campus =
    db.campuses.find((c) => c.id === campusId && (!mode || c.mode === mode)) ??
    db.campuses.find((c) => !mode || c.mode === mode) ??
    db.campuses[0];
  const resolvedMode: AppMode = campus.mode;

  const campusStudents = db.students.filter(
    (s) => s.campusId === campus.id && s.mode === resolvedMode
  );
  const campusWindows = db.mealWindows.filter(
    (w) => w.campusId === campus.id && w.mode === resolvedMode
  );
  const activeOrUpcoming = campusWindows.filter((w) => getWindowStatus(w, now.getTime()) !== 'expired');
  const liveWindows = activeOrUpcoming.filter((w) => getWindowStatus(w, now.getTime()) === 'live');
  const upcomingWindows = activeOrUpcoming.filter(
    (w) => getWindowStatus(w, now.getTime()) === 'upcoming'
  );
  const campusOrders = db.historicalOrders.filter(
    (o) => o.campusId === campus.id && o.mode === resolvedMode
  );
  const historicalDataAvailable = campusOrders.length > 0;

  const topCuisines = computeCuisineDemandScores(
    campus,
    db.students,
    db.mealWindows,
    db.historicalOrders,
    now
  );
  const highDemandPeriods = computeMealPeriods(activeOrUpcoming, campusOrders);

  const uniqueParticipantIds = new Set<string>();
  activeOrUpcoming.forEach((w) => w.participants.forEach((p) => uniqueParticipantIds.add(p.userId)));

  const costBreakdowns = activeOrUpcoming.map((w) =>
    calculateWindowDeliveryCost(w, db.restaurants, campus, db.deliveryConfig)
  );
  const averageEstimatedDeliveryFee =
    costBreakdowns.length > 0
      ? Math.round(
          costBreakdowns.reduce((s, c) => s + c.coordinatedEstimatedFee, 0) / costBreakdowns.length
        )
      : 0;
  const averageEstimatedSavings =
    costBreakdowns.length > 0
      ? Math.round(
          costBreakdowns.reduce((s, c) => s + c.savingsPerStudent, 0) / costBreakdowns.length
        )
      : 0;

  const maxClusterParticipants = Math.max(
    1,
    ...campus.clusters.map((cl) =>
      activeOrUpcoming.reduce(
        (sum, w) => sum + w.participants.filter((p) => p.hostelClusterId === cl.id).length,
        0
      )
    )
  );
  const clusterDistribution: ClusterDemandBreakdown[] = campus.clusters.map((cl) => {
    const activeParticipants = activeOrUpcoming.reduce(
      (sum, w) => sum + w.participants.filter((p) => p.hostelClusterId === cl.id).length,
      0
    );
    const interestedStudents = campusStudents.filter((s) => s.hostelClusterId === cl.id).length;
    const demandScore = Math.min(
      100,
      Math.round((activeParticipants / maxClusterParticipants) * 70 + interestedStudents * 6)
    );
    return {
      clusterId: cl.id,
      clusterName: cl.name,
      zone: cl.zone,
      activeParticipants,
      interestedStudents,
      demandScore,
      mapX: cl.mapX,
      mapY: cl.mapY,
    };
  });

  const overallScore =
    topCuisines.length > 0
      ? Math.round(
          topCuisines.slice(0, 3).reduce((s, c) => s + c.score, 0) /
            Math.min(3, topCuisines.length)
        )
      : 0;

  return {
    campusId: campus.id,
    mode: resolvedMode,
    computedAt: now.toISOString(),
    modelType: 'rule-based-weighted',
    modelDisclaimer: historicalDataAvailable
      ? 'Transparent rule-based weighted scoring model (preferences 30%, active windows 35%, order history 20%, timing/occasion 15%). Not an ML model.'
      : 'No historical orders exist for this campus yet. Scores are transparent rule-based estimates using only available preferences, active windows, and timing context (history contributes 0 pts).',
    historicalDataAvailable,
    overallDemand: classifyDemandLevel(overallScore),
    overallScore,
    topCuisines,
    highDemandPeriods,
    activeWindowCount: liveWindows.length,
    upcomingWindowCount: upcomingWindows.length,
    totalActiveParticipants: uniqueParticipantIds.size,
    totalCampusStudents: campusStudents.length,
    averageEstimatedDeliveryFee,
    averageEstimatedSavings,
    clusterDistribution,
    peakPeriodLabel:
      highDemandPeriods[0]?.predictedOrders > 0
        ? highDemandPeriods[0].label
        : 'Awaiting Window Activity',
  };
}

export function scoreWindowRecommendation(
  w: SmartMealWindow,
  user: User,
  students: StudentProfile[],
  menuItems: MenuItem[],
  nowMs: number = Date.now()
): WindowRecommendation {
  const prefs = user.preferences;
  const reasons: string[] = [];

  const cuisineOverlap = w.cuisines.filter((c) => prefs.preferredCuisines.includes(c));
  const cuisineScore =
    prefs.preferredCuisines.length > 0
      ? Math.min(40, Math.round((cuisineOverlap.length / Math.max(1, Math.min(2, prefs.preferredCuisines.length))) * 40))
      : 20;

  const windowItems = menuItems.filter((item) => w.popularItems.includes(item.id));
  const affordableItems = windowItems.filter(
    (item) => item.price >= prefs.budgetRange[0] * 0.6 && item.price <= prefs.budgetRange[1]
  );
  const budgetFit = windowItems.length === 0 || affordableItems.length > 0;
  const budgetScore = budgetFit ? 25 : 5;

  const activeDietary = prefs.dietary.filter((d) => d !== 'None');
  const dietaryFit =
    activeDietary.length === 0 ||
    windowItems.some((item) =>
      activeDietary.every((d) => (d === 'Vegetarian' ? item.isVeg : item.dietary.includes(d)))
    );
  const dietaryScore = dietaryFit ? 15 : 0;

  const clusterMatch =
    w.hostelClusterIds.length === 0 || w.hostelClusterIds.includes(prefs.hostelClusterId);
  const clusterParticipants = w.participants.filter(
    (p) => p.hostelClusterId === prefs.hostelClusterId
  ).length;
  const clusterScore = clusterMatch ? 20 : 8;

  const campusClusterInterested = students.filter(
    (s) =>
      s.campusId === w.campusId &&
      s.mode === w.mode &&
      cuisineOverlap.some((c) => s.preferences.preferredCuisines.includes(c))
  ).length;

  if (cuisineOverlap.length > 0 && campusClusterInterested > 0) {
    reasons.push(
      `${campusClusterInterested} student${campusClusterInterested === 1 ? '' : 's'} on your campus also prefer ${cuisineOverlap[0]}.`
    );
  }
  if (budgetFit && affordableItems.length > 0) {
    reasons.push(
      `${affordableItems.length} popular item${affordableItems.length === 1 ? '' : 's'} fit within your ₹${prefs.budgetRange[0]}–₹${prefs.budgetRange[1]} budget.`
    );
  }
  if (clusterParticipants > 0) {
    reasons.push(
      `${clusterParticipants} student${clusterParticipants === 1 ? '' : 's'} from your hostel cluster already joined.`
    );
  }
  const minsToClose = Math.round((new Date(w.endTime).getTime() - nowMs) / 60000);
  if (minsToClose > 0 && minsToClose <= 90) {
    reasons.push(`Window closes in ${minsToClose} minutes.`);
  }
  if (activeDietary.length > 0 && dietaryFit) {
    reasons.push(`Includes options matching ${activeDietary.join(', ')}.`);
  }

  return {
    windowId: w.id,
    matchScore: Math.min(100, cuisineScore + budgetScore + dietaryScore + clusterScore),
    reasons,
    budgetFit,
    cuisineOverlap,
    dietaryFit,
    clusterMatch,
  };
}

export function computeRestaurantForecast(
  db: DemandDbInput,
  restaurantId: string,
  campusId: string,
  now: Date = new Date()
): RestaurantForecast {
  const restaurant = db.restaurants.find((r) => r.id === restaurantId);
  const mode = restaurant?.mode;
  const relevantWindows = db.mealWindows.filter(
    (w) =>
      w.campusId === campusId &&
      (!mode || w.mode === mode) &&
      w.participatingRestaurants.includes(restaurantId)
  );
  const activeWindows = relevantWindows.filter((w) => getWindowStatus(w, now.getTime()) !== 'expired');

  const actualParticipants = activeWindows.reduce((sum, w) => sum + w.participants.length, 0);
  const actualAttributedParticipants = activeWindows.reduce((sum, w) => {
    const share = 1 / Math.max(1, w.participatingRestaurants.length);
    return sum + Math.round(w.participants.length * share);
  }, 0);

  const actualJoinedOrderValue = activeWindows.reduce((sum, w) => {
    const share = 1 / Math.max(1, w.participatingRestaurants.length);
    const val = w.participants.reduce((s, p) => s + p.estimatedOrderValue, 0);
    return sum + Math.round(val * share);
  }, 0);

  const restItems = db.menuItems.filter((item) => item.restaurantId === restaurantId);
  const avgPrice =
    restItems.length > 0
      ? Math.round(restItems.reduce((s, i) => s + i.price, 0) / restItems.length)
      : 200;

  const interestedStudents = db.students.filter(
    (s) =>
      s.campusId === campusId &&
      (!mode || s.mode === mode) &&
      restaurant &&
      s.preferences.preferredCuisines.some((c) => restaurant.cuisines.includes(c))
  ).length;
  const historicalCount = db.historicalOrders.filter(
    (o) => o.campusId === campusId && (!mode || o.mode === mode) && o.restaurantId === restaurantId
  ).length;
  const historicalDataAvailable = historicalCount > 0;

  const forecastedOrders = Math.max(
    actualAttributedParticipants,
    actualAttributedParticipants + Math.round(interestedStudents * 0.45) + historicalCount
  );
  const forecastedRevenue =
    actualJoinedOrderValue +
    Math.max(0, forecastedOrders - actualAttributedParticipants) * avgPrice;

  const hours = [12, 13, 14, 17, 19, 20, 21];
  const hourlyDemand = hours.map((h) => {
    const winOrders = activeWindows
      .filter((w) => new Date(w.startTime).getHours() <= h && new Date(w.endTime).getHours() >= h)
      .reduce(
        (sum, w) =>
          sum + Math.round(w.participants.length / Math.max(1, w.participatingRestaurants.length)),
        0
      );
    const histOrders = db.historicalOrders.filter(
      (o) =>
        o.campusId === campusId &&
        (!mode || o.mode === mode) &&
        o.restaurantId === restaurantId &&
        new Date(o.createdAt).getHours() === h
    ).length;

    const label = h >= 12 ? `${h === 12 ? 12 : h - 12}p` : `${h}a`;
    return {
      hour: h,
      label,
      orders: winOrders + histOrders * 2,
      isActualHeavy: winOrders > 0,
    };
  });

  const popularItems = restItems.filter((i) => i.isPopular).slice(0, 3);
  const totalPop = Math.max(1, popularItems.length);
  const suggestedPrep = (popularItems.length > 0 ? popularItems : restItems.slice(0, 3)).map(
    (item, idx) => {
      const share = idx === 0 ? 0.45 : idx === 1 ? 0.35 : Math.max(0.2, 1 / totalPop);
      const quantity = Math.max(1, Math.round(forecastedOrders * share));
      return {
        itemId: item.id,
        name: item.name,
        price: item.price,
        quantity,
        basis: `${Math.round(share * 100)}% of ${forecastedOrders} estimated orders`,
      };
    }
  );

  const isCommitted = db.prepCommitments.some(
    (c) => c.restaurantId === restaurantId && c.campusId === campusId
  );

  return {
    restaurantId,
    campusId,
    actualActiveParticipants: actualParticipants,
    actualJoinedOrderValue,
    forecastedOrders,
    forecastedRevenue,
    historicalDataAvailable,
    upcomingWindows: activeWindows.map((w) => ({
      windowId: w.id,
      title: w.title,
      startTime: w.startTime,
      endTime: w.endTime,
      status: getWindowStatus(w, now.getTime()),
      currentParticipants: w.participants.length,
      expectedParticipants: Math.min(
        w.maxParticipants,
        w.participants.length + Math.round(interestedStudents * 0.3)
      ),
    })),
    hourlyDemand,
    suggestedPrep,
    isCommitted,
    forecastNote: historicalDataAvailable
      ? 'Forecast combines actual joined Meal Window participants with seeded/recorded preference and order-history signals.'
      : 'No historical orders exist yet for this restaurant. Estimates rely only on active Meal Window participants and available student preferences.',
  };
}

export function getRestaurantsMatchingCampus(
  restaurants: Restaurant[],
  campusId: string
): Restaurant[] {
  return restaurants.filter((r) => r.campusIds.includes(campusId));
}
