// Profit lock for practice stops: the higher a trade has climbed, the closer
// the stop follows the peak, so most of a win is kept when it turns.
// Each step: once the peak is up `at` (fraction), the stop sits `trail`
// below the peak, and never below `floor` × entry.
export const LOCK_STEPS = [
  { at: 0.05, trail: null, floor: 1.01 }, // +5%: stop to break even (+1% for fees)
  { at: 0.1, trail: 0.08, floor: 1.02 },
  { at: 0.25, trail: 0.06, floor: 1.1 },
  { at: 0.5, trail: 0.05, floor: 1.3 },
  { at: 1, trail: 0.04, floor: 1.7 },
];

// -> stop price from the profit lock, or 0 when the trade hasn't climbed yet.
export function lockLevel(entry, peak, steps = LOCK_STEPS) {
  if (!(entry > 0) || !(peak > 0)) return 0;
  const gain = peak / entry - 1;
  let level = 0;
  for (const s of steps) {
    if (gain < s.at) break;
    const byTrail = s.trail == null ? 0 : peak * (1 - s.trail);
    level = Math.max(level, byTrail, entry * s.floor);
  }
  // Never above the peak itself.
  return Math.min(level, peak * 0.999);
}
