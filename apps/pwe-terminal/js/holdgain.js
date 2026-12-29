// 💎 Hold the gain (Eugenius, 2026-12-29, about FRPANDA: "left money on the
// table ... after tp gained it should of held the trade by closing when the
// trailing stop should of tighened its gain", then "i want buy and sell to be
// activated at the medium color shade every time").
//
//   targets  reaching TP1 no longer sells parts. It starts the hold.
//   trail    from then on the stop keeps a share of the best gain, and a
//            bigger share with every target reached, so it tightens.
//   color    a closed red candle of shade 3 of 7 or deeper sells everything.
//   limits   break even after TP1, TP1 after TP2, TP2 after TP3.
//
// The stop loss, the rug alarm and a snipe's time limit are not touched. A coin
// that is rugged in one go falls straight through any stop, and with nothing
// sold on the way up the whole trade goes with it.
//
// The candles are 5-second ones built from the prices the terminal sees, for
// every held coin, on the chart or not. On recorded real coins 1-second
// candles sold too early (tools/holdgain-test.mjs).
// Pure functions, unit tested.

import { targetLock } from "./guardrail.js";
import { SHADE_TRADE, candleUp, momentumSeries, shadeLevel } from "./shades.js";

// Share of the best gain that may be given back after TP1, TP2, TP3 and TP4.
export const GIVE = [0.4, 0.3, 0.2, 0.12];
export const BAR_S = 5;

// Targets the best price has reached, 0 to 4.
export function reached(peak, tps = [], tp4 = null) {
  const all = [...tps.slice(0, 3), tp4].filter((x) => x > 0);
  return all.filter((x) => peak >= x).length;
}

// The tightening stop, or 0 before TP1.
export function holdStop(
  { entry, peak, tps, tp4 = null, evenUp = 1 },
  give = GIVE,
) {
  if (!(entry > 0) || !tps?.length) return 0;
  const hit = reached(peak, tps, tp4);
  if (!hit) return 0;
  const g = give[Math.min(hit, give.length) - 1];
  // Strategies with fewer than three targets lock break even only.
  const lock =
    tps.length >= 3 ? targetLock({ entry, tps, hit, evenUp }) : entry * evenUp;
  return Math.max(peak - (peak - entry) * g, lock);
}

// The third color step from white (SHADE_TRADE), green to buy and red to sell.
// It was the medium shade, 4 of 7, for a few hours. rows: closed candles.
const shadeAt = (rows, up) =>
  rows.length > 3 && candleUp(rows, rows.length - 1) === up
    ? shadeLevel(up, momentumSeries(rows).at(-1))
    : -1;
export const mediumRed = (rows = [], min = SHADE_TRADE) =>
  shadeAt(rows, false) >= min;
export const mediumGreen = (rows = [], min = SHADE_TRADE) =>
  shadeAt(rows, true) >= min;
// A white candle turning up: the palest shade, after a red candle.
const whiteUp = (rows) => {
  const last = rows.at(-1);
  const before = rows.at(-2);
  return (
    shadeAt(rows, true) === 0 &&
    !candleUp(rows, rows.length - 2) &&
    (last.close > last.open || last.close > before.close)
  );
};
// The buy: "fire the buy even it is white and 3rd shade on green as a entry
// also" (Eugenius, 2026-12-29). rows: candles, the last one still forming.
//   white  counts at once, while it forms: waiting for its close is a green
//   green  counts closed, from SHADE_TRADE on
// Auto looks at a coin every few seconds, and 1-second candles come and go in
// between, so the newest of these in the past ten seconds counts. A red candle
// of SHADE_TRADE after it cancels it, and so does a price back under it.
export const GREEN_S = 10;
export function entryNow(rows = [], white = true) {
  const px = rows.at(-1)?.close;
  const end = rows.at(-1)?.time;
  for (let n = rows.length; n > 3; n--) {
    if (n < rows.length - 1 && end - rows[n - 1].time > GREEN_S) break;
    const c = rows.slice(Math.max(0, n - 40), n);
    const forming = n === rows.length;
    if (!forming && mediumRed(c)) return "";
    const hit =
      white && whiteUp(c) ? "white" : !forming && mediumGreen(c) ? "green" : "";
    if (hit) return px >= c.at(-1).open ? hit : "";
  }
  return "";
}

// 💸 Beat the fees (Eugenius, 2026-12-29: "we should not be taking small wins
// with fees ... concentrate on lesser trades"). A coin that hardly moves can't
// earn the costs back: the last five minutes have to span three times them, and
// 9% at least. On recorded real coins that left a third of the buys, 45 won in
// 100 instead of 20, and no loss a trade instead of 1.6%.
export const MOVE_MIN = 0.09;
export const MOVE_COSTS = 3;
export const MOVE_S = 300;
export function moved(rows = []) {
  const from = (rows.at(-1)?.time ?? 0) - MOVE_S;
  let hi = 0;
  let lo = Infinity;
  for (const r of rows)
    if (r.time >= from) {
      hi = Math.max(hi, r.high);
      lo = Math.min(lo, r.low);
    }
  return lo > 0 && hi > 0 && lo < Infinity ? hi / lo - 1 : 0;
}
// costPct holds the usual 3% and what the trade's own size moves the price. The
// second part is added once: three times it kept every small launch out.
export const moveNeeded = (costPct = 0) =>
  MOVE_MIN + Math.max(0, costPct - (MOVE_MIN * 100) / MOVE_COSTS) / 100;

// ⏳ A longer hold (Eugenius, 2026-12-29: "find out if the trade is credible
// enough to continue on hold"). When a snipe's ten minutes are over it stays
// open, up to half an hour, while the coin is credible: the price is not under
// the buy, people still trade it, buyers aren't outnumbered and none of the
// five checks warns. What couldn't be read doesn't count as credible.
export const LONG_S = 1800;
export function credible({ entry, px, flow = null, warning = "" }) {
  const n = (flow?.buys || 0) + (flow?.sells || 0);
  const why = warning
    ? warning
    : !(px >= entry)
      ? "price under the buy"
      : n < 5
        ? "hardly anyone trades it"
        : flow.buys / n < 0.45
          ? `sellers lead, ${Math.round((flow.buys / n) * 100)}% buyers`
          : "";
  return { ok: !why, why };
}

// Adds a price to a coin's own candles. Quiet spells make no candle, like on
// the chart. Returns the same array, at most `keep` long.
export function addPrice(rows, t, px, barS = BAR_S, keep = 40) {
  if (!(px > 0)) return rows;
  const time = Math.floor(t / barS) * barS;
  const last = rows[rows.length - 1];
  if (last && time <= last.time) {
    last.high = Math.max(last.high, px);
    last.low = Math.min(last.low, px);
    last.close = px;
  } else if (!last || px !== last.close) {
    const open = last ? last.close : px;
    rows.push({
      time,
      open,
      high: Math.max(open, px),
      low: Math.min(open, px),
      close: px,
    });
    if (rows.length > keep) rows.shift();
  }
  return rows;
}
