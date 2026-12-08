// Same rule as the server. The server's value is the one that gets saved.
export function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(Number(total.toFixed(6)));
}
