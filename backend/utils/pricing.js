const calculateCharge = require('./charge');

// Extras on top of the paper's charge rule, which stays untouched in `charge`
const DISTANCE_RATE_PER_KM = 0.25; // ₹ per road km
const EXPRESS_DISTANCE_MULTIPLIER = 1.5;
const HANDLE_WITH_CARE_FEE = 100; // ₹ flat, for fragile items such as glass

function priceBreakdown({ weightKg, serviceType, fragile, distanceKm }) {
  const charge = calculateCharge(weightKg, serviceType);
  const multiplier = serviceType === 'express' ? EXPRESS_DISTANCE_MULTIPLIER : 1;
  const distanceFee = Math.round(distanceKm * DISTANCE_RATE_PER_KM * multiplier);
  const handlingFee = fragile ? HANDLE_WITH_CARE_FEE : 0;
  return { charge, distanceFee, handlingFee, totalCharge: charge + distanceFee + handlingFee };
}

module.exports = { priceBreakdown, DISTANCE_RATE_PER_KM, HANDLE_WITH_CARE_FEE };
