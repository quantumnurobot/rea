// 🪂 Skydive: the reverse market. Coins in freefall (sellers in control,
// price dropping fast), the support floors under each one, and whether it
// is still falling or the parachute opened (a bounce off the low).
// Describes moves that already happened. Candidates for practice paper
// shorts only (real DEX coins can't be shorted); not a forecast or advice.

import { pivots } from "./patterns.js?v=begin1222";

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);

// Share of trades that were sells, 5m if busy enough, else 1h.
export function sellShare(p) {
  const pick = (t) => (t ? (t.buys ?? 0) + (t.sells ?? 0) : 0);
  const t = pick(p?.txns?.m5) >= 10 ? p.txns.m5 : p?.txns?.h1;
  const n = pick(t);
  return n >= 10 ? t.sells / n : null;
}

// Coins falling now: 5m down at least `m5` %, or 1h down at least `h1` %
// with sellers at least `sells` of trades. Deepest fall first.
export function freefall(
  pools,
  { m5 = -5, h1 = -15, sells = 0.55, minLiq = 5_000 } = {},
) {
  const out = [];
  for (const p of pools || []) {
    if (!p?.change || p.placeholder || p.pweWatch) continue;
    if ((p.liquidity ?? 0) < minLiq) continue;
    const c5 = num(p.change.m5);
    const c1 = num(p.change.h1);
    const ss = sellShare(p);
    const fast = c5 !== null && c5 <= m5;
    const heavy = c1 !== null && c1 <= h1 && (ss ?? 0) >= sells;
    if (!fast && !heavy) continue;
    const depth = -((c5 ?? 0) * 2 + (c1 ?? 0) * 0.5) + ((ss ?? 0.5) - 0.5) * 40;
    out.push({ p, m5: c5, h1: c1, sellShare: ss, depth: +depth.toFixed(1) });
  }
  return out.sort((a, b) => b.depth - a.depth);
}

// The jump: high of the last `look` candles to now, the floors (pivot lows
// under the price, at least 2% apart), and the fall state.
export function jump(rows, { look = 24 } = {}) {
  if (!rows || rows.length < 8) return null;
  const r = rows.slice(-Math.max(look, 8));
  const last = r[r.length - 1];
  const px = last.close;
  const top = Math.max(...r.map((x) => x.high));
  const low = Math.min(...r.slice(-6).map((x) => x.low));
  const drop = top > 0 ? (1 - px / top) * 100 : 0;
  // Floors: past pivot lows under the price, and the 50 / 61.8 / 78.6 /
  // 100% retracements of the climb to the top (from the low before it).
  const all = rows.slice(-120);
  const topAt = all.findIndex((x) => x.high === top);
  const before = topAt > 0 ? all.slice(0, topAt) : [];
  const base = before.length ? Math.min(...before.map((x) => x.low)) : null;
  const fibs =
    base > 0 && base < top
      ? [0.5, 0.618, 0.786, 1].map((r) => top - (top - base) * r)
      : [];
  const floors = [];
  const lows = [
    ...pivots(all, 2)
      .filter((v) => v.type === "L")
      .map((v) => v.price),
    ...fibs,
  ]
    .filter((v) => v > 0 && v < px)
    .sort((a, b) => b - a);
  for (const f of lows)
    if (!floors.length || floors[floors.length - 1] / f > 1.02) floors.push(f);
  const bounce = low > 0 ? (px / low - 1) * 100 : 0;
  const green = last.close > last.open;
  const lowerLows =
    r.length >= 3 &&
    r[r.length - 1].low < r[r.length - 2].low &&
    r[r.length - 2].low < r[r.length - 3].low;
  const state =
    bounce >= 3 && green
      ? "parachute"
      : lowerLows || !green
        ? "falling"
        : "gliding";
  return {
    top,
    px,
    low,
    drop: +drop.toFixed(1),
    bounce: +bounce.toFixed(1),
    floors: floors.slice(0, 4),
    nextFloor: floors[0] ?? null,
    toFloor: floors[0] ? +((1 - floors[0] / px) * 100).toFixed(1) : null,
    state,
  };
}

// Where in the lane (0 = top, 1 = bottom) a price sits, between the jump's
// top and its lowest floor (or the recent low).
export function laneY(price, j) {
  const bottom = Math.min(j.low, ...(j.floors.length ? [j.floors.at(-1)] : []));
  const lo = Math.log(bottom * 0.98);
  const hi = Math.log(j.top);
  if (!(hi > lo)) return 0.5;
  return Math.max(0, Math.min(1, (hi - Math.log(price)) / (hi - lo)));
}
