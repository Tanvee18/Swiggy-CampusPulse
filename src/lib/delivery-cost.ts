import type {
  DeliveryCostBreakdown,
  DeliveryCostConfig,
  Restaurant,
  SmartMealWindow,
  Campus,
} from '@/types';

/**
 * Default configurable parameters for the prototype delivery cost estimator.
 * IMPORTANT: These are transparent prototype estimates, NOT actual Swiggy delivery quotations.
 */
export const DEFAULT_DELIVERY_CONFIG: DeliveryCostConfig = {
  baseDispatchFee: 22, // INR rider base dispatch
  perKmRate: 6, // INR per km
  perOrderHandlingFee: 4, // INR per order handling inside a batch
  clusterDiscountFactor: 0.18, // 18% route efficiency gain when dropping to same hostel cluster
  riderBatchCapacity: 5, // default orders per batched rider trip
  platformFeePerOrder: 5, // INR
  minCoordinatedFeePerStudent: 6, // minimum realistic floor
};

export function roundINR(value: number): number {
  return Math.max(0, Math.round(value));
}

/**
 * Computes average delivery distance (km) from participating restaurants to target hostel cluster(s).
 */
export function getAverageWindowDistanceKm(
  w: SmartMealWindow,
  restaurants: Restaurant[],
  campus?: Campus,
  hostelClusterId?: string
): number {
  const matchedRestaurants = restaurants.filter((r) => w.participatingRestaurants.includes(r.id));
  const restaurantAvg =
    matchedRestaurants.length > 0
      ? matchedRestaurants.reduce(
          (sum, r) => sum + (r.distanceToCampusKm[w.campusId] ?? 3.2),
          0
        ) / matchedRestaurants.length
      : 3.2;

  let gateToHostel = 0.7;
  if (campus) {
    const cluster = hostelClusterId
      ? campus.clusters.find((c) => c.id === hostelClusterId)
      : w.hostelClusterIds.length > 0
      ? campus.clusters.find((c) => w.hostelClusterIds.includes(c.id))
      : undefined;

    if (cluster) {
      gateToHostel = cluster.distanceFromGateKm;
    } else if (campus.clusters.length > 0) {
      gateToHostel =
        campus.clusters.reduce((s, c) => s + c.distanceFromGateKm, 0) / campus.clusters.length;
    }
  }

  return Number((restaurantAvg + gateToHostel).toFixed(2));
}

/**
 * Calculates individual vs. coordinated delivery cost for a Smart Meal Window.
 * Never returns fake flat savings — every value derives from config, distance, capacity, and participants.
 */
export function calculateWindowDeliveryCost(
  w: SmartMealWindow,
  restaurants: Restaurant[],
  campus?: Campus,
  config: DeliveryCostConfig = DEFAULT_DELIVERY_CONFIG,
  hostelClusterId?: string
): DeliveryCostBreakdown {
  const participants = Math.max(1, w.participants.length);
  const avgDistanceKm = getAverageWindowDistanceKm(w, restaurants, campus, hostelClusterId);

  const matchedRestaurants = restaurants.filter((r) => w.participatingRestaurants.includes(r.id));
  const batchCapacity =
    matchedRestaurants.length > 0
      ? Math.max(
          2,
          Math.min(
            ...matchedRestaurants.map((r) => r.maxBatchCapacity || config.riderBatchCapacity)
          )
        )
      : config.riderBatchCapacity;

  // Individual delivery cost for one student ordering solo
  const individualEstimatedFee = roundINR(
    config.baseDispatchFee + avgDistanceKm * config.perKmRate + config.platformFeePerOrder
  );

  // Coordinated batch trips required to serve all participants
  const riderTripsIndividual = participants;
  const riderTripsCoordinated = Math.ceil(participants / batchCapacity);
  const riderTripsSaved = Math.max(0, riderTripsIndividual - riderTripsCoordinated);

  // Determine cluster density ratio (same hostel cluster = fewer drop stops)
  const sameClusterShare =
    participants <= 1
      ? 0
      : (() => {
          const counts: Record<string, number> = {};
          for (const p of w.participants) {
            counts[p.hostelClusterId] = (counts[p.hostelClusterId] || 0) + 1;
          }
          const largest = Math.max(...Object.values(counts));
          return largest / participants;
        })();

  const clusterMultiplier = 1 - config.clusterDiscountFactor * sameClusterShare;

  // Total dispatch + distance cost across coordinated rider trips, plus per-order handling
  const totalTripCost =
    riderTripsCoordinated * (config.baseDispatchFee + avgDistanceKm * config.perKmRate * 1.12);
  const totalHandlingAndPlatform =
    participants * (config.perOrderHandlingFee + Math.round(config.platformFeePerOrder * 0.6));

  const rawCoordinatedPerStudent =
    ((totalTripCost + totalHandlingAndPlatform) * clusterMultiplier) / participants;

  // Coordinated fee can never exceed individual fee meaningfully; floor at configured min
  const coordinatedEstimatedFee = Math.min(
    individualEstimatedFee,
    Math.max(config.minCoordinatedFeePerStudent, roundINR(rawCoordinatedPerStudent))
  );

  const savingsPerStudent = Math.max(0, individualEstimatedFee - coordinatedEstimatedFee);
  const totalEstimatedSavings = savingsPerStudent * participants;
  const savingsPercent =
    individualEstimatedFee > 0
      ? Math.round((savingsPerStudent / individualEstimatedFee) * 100)
      : 0;

  return {
    individualEstimatedFee,
    coordinatedEstimatedFee,
    savingsPerStudent,
    totalEstimatedSavings,
    savingsPercent,
    riderTripsIndividual,
    riderTripsCoordinated,
    riderTripsSaved,
    avgDistanceKm,
    participantCount: participants,
    isEstimate: true,
    formulaSummary: `${avgDistanceKm} km avg distance · ${participants} orders across ${riderTripsCoordinated} rider trip${riderTripsCoordinated === 1 ? '' : 's'} (cap ${batchCapacity}/trip) · ${Math.round(sameClusterShare * 100)}% cluster overlap`,
  };
}
