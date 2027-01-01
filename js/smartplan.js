// 🎯 Entry check and targets 1-3 measured on real coins (Eugenius, 2026-12-28:
// "learn and get better to increase the win rate and accuracy of entry and
// target points 1, 2 and 3").
//
// Tuned on half of the Solana coins recorded on 2026-12-25 and checked on the
// other half (tools/smartplan-test.mjs):
//   - the biggest loser was buying a coin that had already run, so Auto leaves
//     those alone;
//   - targets sized by the coin's own candle swings are reached more often than
//     the strategies' levels.
// It loses less than before. It has not been shown to make money after costs.
// Pure functions on one-minute candles, unit tested.

import { atr } from "./signals.js?v=10b6c9e6";
import { COST_PCT, finishPlan } from "./planorder.js?v=10b6c9e6";

export const LIMITS = {
  minRows: 25, // one-minute candles before the check can say anything
  emaGap: 0.02, // EMA 9 at most 2% over EMA 21
  h1: 0.15, // log gain over the last hour
  m15: 0.07, // log gain over the last 15 minutes
  minSwing: 0.01, // quieter than this, no target pays for the costs
  maxSwing: 0.08, // wilder than this, ordinary candles hit any stop
};
// In normal swings (1.5 average one-minute candles) from the entry.
export const TARGETS = [1.5, 2.5, 4];
export const STOP = 2;
// 🛑 "Too wild" judged against his stop (Eugenius, 2026-12-31: 40%): a coin
// is left alone only when two normal swings would reach that stop.
export function limitsFor(stopPct) {
  if (!(stopPct > 0)) return LIMITS;
  return { ...LIMITS, maxSwing: stopPct / 100 / STOP, stopPct };
}
export const SELL_PARTS = [2n, 2n, 1n]; // planorder.js SHARES, as 1/n of what is left
const SWING_RANGE = [0.03, 0.12]; // targets are never set closer or wider

// Candles of any length -> one-minute candles, or null when they are longer.
export function toMinutes(rows = []) {
  const out = [];
  let step = Infinity;
  let before = null;
  for (const r of rows) {
    if (!(r.close > 0)) continue;
    if (before !== null) step = Math.min(step, r.time - before);
    before = r.time;
    const t = Math.floor(r.time / 60) * 60;
    const last = out.at(-1);
    if (last?.time === t) {
      last.high = Math.max(last.high, r.high);
      last.low = Math.min(last.low, r.low);
      last.close = r.close;
    } else out.push({ ...r, time: t });
  }
  return step > 60 ? null : out;
}

// The coin's normal swing, as a fraction of the price.
export function swingOf(minutes) {
  const last = minutes?.at(-1)?.close;
  const a = minutes ? atr(minutes, 14).at(-1) : null;
  return last > 0 && a > 0 ? (1.5 * a) / last : null;
}

function ema(values, n) {
  const k = 2 / (n + 1);
  return values.reduce((e, v) => v * k + e * (1 - k));
}

// minutes: closed one-minute candles, oldest first.
// -> { ok, known, why }. known false: too little history, so it says nothing.
export function entryCheck(minutes, cfg = LIMITS) {
  if (!minutes || minutes.length < cfg.minRows)
    return { ok: true, known: false, why: "too few candles to check" };
  const now = minutes.at(-1);
  const gain = (min) => {
    const from =
      minutes.findLast((r) => now.time - r.time >= min * 60) ?? minutes[0];
    return Math.log(now.close / from.close);
  };
  const close = minutes.map((r) => r.close);
  const pct = (log) => `+${((Math.exp(log) - 1) * 100).toFixed(0)}%`;
  const no = (why) => ({ ok: false, known: true, why });
  const swing = swingOf(minutes) ?? 0;
  if (gain(60) >= cfg.h1)
    return no(`already ${pct(gain(60))} in the last hour`);
  if (gain(15) >= cfg.m15)
    return no(`already ${pct(gain(15))} in the last 15 minutes`);
  if (ema(close, 9) / ema(close, 21) - 1 >= cfg.emaGap)
    return no("price has run away from its average");
  if (swing < cfg.minSwing) return no("too quiet for a target to pay");
  if (swing >= cfg.maxSwing)
    return no(
      cfg.stopPct
        ? `swings too wild for a ${cfg.stopPct}% stop loss`
        : "swings too wild for a stop loss",
    );
  return { ok: true, known: true, why: "calm, not chasing" };
}

// Targets 1-3 from the coin's own swings; the stop loss is still set last.
export function smartPlan({ entry, minutes, capPct = 20, costPct = COST_PCT }) {
  const swing = swingOf(minutes);
  if (!(entry > 0) || minutes.length < LIMITS.minRows || !swing) return null;
  const s = Math.min(SWING_RANGE[1], Math.max(SWING_RANGE[0], swing));
  const tps = TARGETS.map((k) => entry * (1 + k * s));
  const check = finishPlan({
    entry,
    tps,
    chartStop: entry * (1 - STOP * s),
    capPct,
    costPct,
    minReward: 1,
  });
  const recent = minutes.slice(-60);
  return {
    entry,
    tp1: tps[0],
    tp2: tps[1],
    tp3: tps[2],
    stop: check.stop,
    high: Math.max(...recent.map((r) => r.high)),
    low: Math.min(...recent.map((r) => r.low)),
    check,
    smart: true,
  };
}
