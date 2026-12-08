export const STRENGTH_LEVELS = ['Easy', 'Medium', 'Hard', 'Extreme'];

const CHECKS = [
  (p) => p.length >= 8,
  (p) => p.length >= 12,
  (p) => /[a-z]/.test(p) && /[A-Z]/.test(p),
  (p) => /\d/.test(p),
  (p) => /[^A-Za-z0-9]/.test(p),
];

// Returns 0 (Easy) to 3 (Extreme): one point per check passed, out of 5
export function passwordStrength(password) {
  const score = CHECKS.filter((check) => check(password)).length;
  if (score <= 2) return 0;
  if (score === 3) return 1;
  if (score === 4) return 2;
  return 3;
}
