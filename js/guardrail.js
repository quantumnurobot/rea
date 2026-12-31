// 🛤 Guard rail (Eugenius, 2026-12-29: "put up a guard rail of offering entry,
// tp1, tp2, and tp3 - tp4 as a extented and loosen the trailing stop if the
// candle continues upward with proper momentum").
//
//   TP4     the extended target. Target 3 still closes the trade, unless
//           momentum is strong: then half of what is left stays on for TP4.
//   trail   while closed candles keep rising with strong momentum the trailing
//           stop hangs further under the top, and goes back when that ends.
//   limits  the looser stop never goes under the planned stop loss, a target
//           lock (break even after TP1, TP1 after TP2, TP2 after TP3), the
//           profit lock's own floor, or MAX_BACK under the top.
//
// It decides how a trade is held. It can't tell how far a coin goes.
// Pure functions, unit tested.

import { birdMomentum } from "./bird.js?v=289f7384";

export const EXTEND = 1.625; // TP4 is this many times as far as TP3 (4 -> 6.5 swings)
export const LOOSER = 1.6; // 23.6% of the wave becomes about 38.2%
export const MAX_BACK = 0.2;

export const momentumStrong = (mo) => !!mo && mo.m >= 0.3 && mo.delta > -0.15;

// TP4 for targets 1-3, or null when they aren't a rising set above the entry.
export function extendedTarget(entry, tps = []) {
  const [a, b, c] = tps;
  if (!(entry > 0 && a > entry && b > a && c > b)) return null;
  return entry + (c - entry) * EXTEND;
}

// rows: CLOSED candles only, so one dip inside a candle doesn't end it.
export function risingWell(rows = []) {
  const n = rows.length;
  if (n < 6) return false;
  const [x, y, z] = rows.slice(-3);
  return (
    z.close > z.open &&
    z.close > y.close &&
    z.close > x.close &&
    momentumStrong(birdMomentum(rows))
  );
}

// The level the stop never goes under once targets have been reached.
export function targetLock({ entry, tps = [], hit = 0, evenUp = 1 }) {
  if (hit >= 3) return tps[1];
  if (hit >= 2) return tps[0];
  return hit >= 1 ? entry * evenUp : 0;
}

// level: the normal trailing stop. floor: the highest of the limits above.
export function looserTrail({ level, peak, floor = 0 }) {
  if (!(level > 0) || !(peak > level)) return level;
  const wide = Math.max(
    peak - (peak - level) * LOOSER,
    peak * (1 - MAX_BACK),
    floor,
  );
  return Math.min(level, wide);
}
