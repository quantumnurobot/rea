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

// Looser steps (Eugenius, 2026-12-20: "loosen the trailing stop"): used with
// his rules on 1s candles, where the tight steps closed trades on noise.
export const LOOSE_LOCK_STEPS = [
  { at: 0.1, trail: null, floor: 1.01 }, // +10%: stop to break even
  { at: 0.25, trail: 0.15, floor: 1.03 },
  { at: 0.5, trail: 0.12, floor: 1.15 },
  { at: 1, trail: 0.1, floor: 1.5 },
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

// The part of the profit lock that never gives way: the highest `floor` passed.
export function lockFloor(entry, peak, steps = LOCK_STEPS) {
  if (!(entry > 0) || !(peak > 0)) return 0;
  const passed = steps.filter((s) => peak / entry - 1 >= s.at).at(-1);
  return passed ? Math.min(entry * passed.floor, peak * 0.999) : 0;
}
