// 📋 The order a trade plan is made in (Eugenius, 2026-12-26): "First work out
// the entry, target one, target two and target three, and confirm the trade is
// profitable. Then set the stop loss last."
//
//   1. Entry.   2. Targets 1-3.   3. Do the targets pay after costs?
//   4. Only then the stop loss: where the chart puts it, never past the safety
//      cap, and never risking more than the targets can pay for.
//
// A plan that doesn't pay gets no stop, because it shouldn't be traded.
// Pure functions, unit tested. For practice, not advice: targets are often
// not reached.

import { atr } from "./signals.js?v=a617e5d9";
import { impactOf } from "./safety.js?v=a617e5d9";

export const SHARES = [0.5, 0.25, 0.25]; // sold at targets 1, 2 and 3
export const COST_PCT = 2; // buying and selling once: about 1% each way
export const MIN_REWARD = 1.5; // the targets pay at least 1.5x the risk
const MIN_STOP_PCT = 3; // closer than this, one ordinary candle sells it
const GUIDE_ROWS = 60;
const SWING_ROWS = 20;

const isNum = (v) => Number.isFinite(v) && v > 0;

// Percent gained when all three targets are reached, after costs.
export const netGain = (entry, tps, costPct = COST_PCT) =>
  tps.reduce((t, v, i) => t + SHARES[i] * (v / entry - 1) * 100, 0) - costPct;

// Fees plus what the trade's own size moves the price: all of it on the buy,
// and about 0.4 of it on the three smaller sells.
// On a real coin the trade meets only half of the listed liquidity, so the move
// is about twice as large (safety.js impactOf).
export const costOf = (usd, liquidity, { real = false } = {}) =>
  usd > 0 && liquidity > 0
    ? COST_PCT +
      Math.min(90, real ? impactOf(usd, liquidity) : (usd / liquidity) * 100) *
        1.4
    : COST_PCT;

// chartStop: the strategy's or the chart's own level. noisePct: the coin's
// normal swing. fixed: the strategy has its own stop rule, so keep it.
// -> { ok, why, gainPct, stop, riskPct, reward }
export function finishPlan({
  entry,
  tps = [],
  chartStop = null,
  capPct = 20,
  noisePct = 0,
  costPct = COST_PCT,
  fixed = false,
  minReward = MIN_REWARD,
}) {
  const no = (why, gainPct = null) => ({
    ok: false,
    why,
    gainPct,
    costPct,
    stop: null,
    riskPct: null,
    reward: null,
  });
  if (!isNum(entry) || tps.length < 3 || !tps.every((v) => v > entry))
    return no("the targets aren't above the entry");
  const gainPct = netGain(entry, tps, costPct);
  if ((tps[0] / entry - 1) * 100 <= costPct || gainPct <= 0)
    return no(
      `target 1 doesn't pay for the costs (about ${costPct.toFixed(1)}%)`,
      gainPct,
    );
  const wanted =
    isNum(chartStop) && chartStop < entry
      ? (1 - chartStop / entry) * 100
      : capPct;
  let riskPct = wanted;
  if (!fixed) {
    const floor = Math.max(MIN_STOP_PCT, noisePct);
    const most = Math.min(capPct, gainPct / minReward);
    if (most < floor)
      return no(
        "the targets are too small for the coin's normal swings",
        gainPct,
      );
    riskPct = Math.min(most, Math.max(floor, wanted));
  }
  return {
    ok: true,
    why: "",
    gainPct,
    costPct,
    stop: entry * (1 - riskPct / 100),
    riskPct,
    reward: gainPct / riskPct,
  };
}

// Normal swing of the coin: 1.5 average candles, in percent.
export function noiseOf(rows) {
  const last = rows.at(-1)?.close;
  const a = atr(rows, 14).at(-1);
  return isNum(last) && a > 0 ? (1.5 * a * 100) / last : 0;
}

// A plan for buying now when the strategy has no setup yet: targets at half,
// one and one and a half times the range of the last 60 candles, stop under
// the last swing low.
export function guidePlan(
  rows,
  { price, capPct = 20, costPct = COST_PCT } = {},
) {
  const seen = rows.slice(-GUIDE_ROWS);
  const entry = price ?? seen.at(-1)?.close;
  if (seen.length < SWING_ROWS || !isNum(entry)) return null;
  const high = Math.max(...seen.map((r) => r.high));
  const low = Math.min(...seen.map((r) => r.low));
  const range = high - low;
  if (!(range > 0)) return null;
  const tps = [0.5, 1, 1.5].map((k) => entry + k * range);
  const swing = Math.min(...seen.slice(-SWING_ROWS).map((r) => r.low));
  const check = finishPlan({
    entry,
    tps,
    chartStop: swing * 0.995,
    capPct,
    costPct,
    noisePct: noiseOf(rows),
  });
  return {
    entry,
    tp1: tps[0],
    tp2: tps[1],
    tp3: tps[2],
    stop: check.stop,
    high,
    low,
    check,
    guide: true,
  };
}
