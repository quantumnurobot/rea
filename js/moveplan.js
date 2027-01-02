// 🎯 The trade plan drawn where a move starts (Eugenius, 2026-12-28: "entry and
// tp1, tp2, and tp3 is showing up way too late").
//
// Before, the plan was worked out again at the current price each time target 1
// was passed, so on a rising coin the entry line climbed with the price. Here
// the start is found candle by candle, using only what was known at that
// candle, and the plan stays there until the move is over.
//
//   point 0   the lowest price since the last move ended
//   start     the first close one average candle above point 0: the entry
//   over      a close under point 0, or HALF of the rise given back
//
// It shows where a rise began. It can't tell how far it goes.
// Pure functions, unit tested.

import { atr } from "./signals.js?v=fe97d538";
import { COST_PCT, finishPlan } from "./planorder.js?v=fe97d538";
import { STOP, TARGETS, swingOf, toMinutes } from "./smartplan.js?v=fe97d538";

const WARM = 5; // candles before a start can be called
const START = 1; // in average candles: 1.5 to 3 drew it later and reached no more targets
const MIN_START = 0.015; // never on a move smaller than 1.5%
const HALF = 0.5;
const SWING_RANGE = [0.03, 0.12];

// rows: candles, oldest first. -> the move that is on now, or null:
// { zero, zeroTime, entry, time, index, peak }
export function moveStart(rows = []) {
  if (rows.length <= WARM) return null;
  const range = atr(rows, 14);
  let sum = 0;
  let zero = rows[0];
  let move = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    sum += r.high - r.low;
    if (move) {
      move.peak = Math.max(move.peak, r.high);
      // Judged from the entry's own size, so one dip just after the start
      // isn't the end of it.
      const back = move.peak - (move.peak - move.zero) * HALF;
      const ran = move.peak >= move.entry + (move.entry - move.zero);
      if (r.close < move.zero || (ran && r.close < back)) {
        move = null;
        zero = r;
      }
      continue;
    }
    if (r.low <= zero.low) zero = r;
    const a = range[i] ?? sum / (i + 1);
    const need = Math.max(START * a, zero.low * MIN_START);
    if (i >= WARM && r.close > r.open && r.close >= zero.low + need)
      move = {
        zero: zero.low,
        zeroTime: zero.time,
        entry: r.close,
        time: r.time,
        index: i,
        peak: r.high,
      };
  }
  return move;
}

// Candles shorter or longer than a minute, scaled to a one-minute swing.
function swingAt(rows) {
  const minutes = toMinutes(rows);
  if (minutes?.length >= 25) return swingOf(minutes);
  const steps = rows.slice(1).map((r, i) => r.time - rows[i].time);
  const step = Math.min(...steps.filter((s) => s > 0));
  const last = rows.at(-1).close;
  const a =
    atr(rows, 14).at(-1) ??
    rows.reduce((s, r) => s + r.high - r.low, 0) / rows.length;
  return Number.isFinite(step) && last > 0
    ? ((1.5 * a) / last) * Math.sqrt(60 / step)
    : null;
}

// The plan of the move that is on now, made only from candles up to its start.
// hit: how many targets the price has reached since.
export function movePlan(rows, { capPct = 20, costPct = COST_PCT } = {}) {
  const m = moveStart(rows);
  if (!m) return null;
  const known = rows.slice(0, m.index + 1);
  const swing = swingAt(known);
  if (!(swing > 0)) return null;
  const s = Math.min(SWING_RANGE[1], Math.max(SWING_RANGE[0], swing));
  const tps = TARGETS.map((k) => m.entry * (1 + k * s));
  const check = finishPlan({
    entry: m.entry,
    tps,
    chartStop: m.entry * (1 - STOP * s),
    capPct,
    costPct,
    minReward: 1,
  });
  const recent = known.slice(-60);
  return {
    entry: m.entry,
    entryTime: m.time,
    tp1: tps[0],
    tp2: tps[1],
    tp3: tps[2],
    stop: check.stop,
    high: Math.max(...recent.map((r) => r.high)),
    low: m.zero,
    check,
    hit: tps.filter((t) => m.peak >= t).length,
    peak: m.peak,
    move: true,
  };
}

// Is a plan drawn earlier still the one to show? Seconds candles only reach
// back a few minutes, so the start itself may have left the chart.
export function stillOn(plan, rows = []) {
  if (!plan) return false;
  let peak = plan.peak ?? plan.entry;
  for (const r of rows) {
    if (r.time < plan.entryTime) continue;
    peak = Math.max(peak, r.high);
    const ran = peak >= 2 * plan.entry - plan.low;
    if (
      r.close < plan.low ||
      (ran && r.close < peak - (peak - plan.low) * HALF)
    )
      return false;
  }
  plan.peak = peak;
  plan.hit = [plan.tp1, plan.tp2, plan.tp3].filter((t) => peak >= t).length;
  return true;
}
