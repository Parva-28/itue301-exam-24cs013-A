import { calculateCharge } from './charge.js';
import { distanceKm } from './geo.js';

// Mirrors backend/utils/pricing.js. The server recalculates and its numbers are the ones saved.
export const DISTANCE_RATE_PER_KM = 0.25;
export const EXPRESS_DISTANCE_MULTIPLIER = 1.5;
export const HANDLE_WITH_CARE_FEE = 100;
const ROAD_FACTOR = 1.25; // roads are longer than the straight line
const MIN_DISTANCE_KM = 10;

export function roadDistanceKm(from, to) {
  return Math.max(MIN_DISTANCE_KM, Math.round(distanceKm([from.lat, from.lng], [to.lat, to.lng]) * ROAD_FACTOR));
}

export function priceBreakdown({ weightKg, serviceType, fragile, distance }) {
  const charge = calculateCharge(weightKg, serviceType);
  const multiplier = serviceType === 'express' ? EXPRESS_DISTANCE_MULTIPLIER : 1;
  const distanceFee = Math.round(distance * DISTANCE_RATE_PER_KM * multiplier);
  const handlingFee = fragile ? HANDLE_WITH_CARE_FEE : 0;
  return { charge, distanceFee, handlingFee, totalCharge: charge + distanceFee + handlingFee };
}
