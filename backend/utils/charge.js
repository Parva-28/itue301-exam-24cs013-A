// charge = 50 + 20 x weightKg, x1.5 for express, rounded to the nearest rupee
function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? base * 1.5 : base;
  // toFixed removes floating point noise (109.49999999999999 -> 109.5) before rounding
  return Math.round(Number(total.toFixed(6)));
}

module.exports = calculateCharge;
