// 💎 Hold the gain (Eugenius, 2026-12-29, about FRPANDA: "left money on the
// table ... after tp gained it should of held the trade by closing when the
// trailing stop should of tighened its gain", then "i want buy and sell to be
// activated at the medium color shade every time").
//
//   targets  reaching TP1 no longer sells parts. It starts the hold.
//   trail    from then on the stop keeps a share of the best gain, and a
//            bigger share with every target reached, so it tightens.
//   color    a closed red candle of the sell shade or deeper sells everything.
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

import { targetLock } from "./guardrail.js?v=52bb0a10";
import { emaSeries } from "./scalpi.js?v=52bb0a10";
import { volumeProfile } from "./sophonics.js?v=52bb0a10";
import { candleUp, momentumSeries, shadeLevel } from "./shades.js?v=52bb0a10";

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

// The shades he trades by, 1 (white) to 7 (darkest): green to buy, red to sell.
export const shadePick = (v, otherwise) =>
  Number.isInteger(v) && v >= 1 && v <= 7 ? v : otherwise;
// rows: closed candles.
const shadeAt = (rows, up) =>
  rows.length > 3 && candleUp(rows, rows.length - 1) === up
    ? shadeLevel(up, momentumSeries(rows).at(-1)) + 1
    : 0;
export const redAt = (rows = [], shade = 3) => shadeAt(rows, false) >= shade;
export const greenAt = (rows = [], shade = 2) => shadeAt(rows, true) >= shade;
// A white candle turning up: the palest shade, after a red candle.
const whiteUp = (rows) => {
  const last = rows.at(-1);
  const before = rows.at(-2);
  return (
    shadeAt(rows, true) === 1 &&
    !candleUp(rows, rows.length - 2) &&
    (last.close > last.open || last.close > before.close)
  );
};
// The buy, on a closed green candle of the buy shade. At shade 1 a white candle
// turning up counts at once, while it is still forming ("fire the buy even it is
// white", Eugenius, 2026-12-29). rows: candles, the last one still forming.
// Auto looks at a coin every few seconds, and 1-second candles come and go in
// between, so the newest one of the past ten seconds counts. A red candle of
// 3/7 after it cancels it, and so does a price back under it.
export const GREEN_S = 10;
export function entryNow(rows = [], shade = 2) {
  const px = rows.at(-1)?.close;
  const end = rows.at(-1)?.time;
  for (let n = rows.length; n > 3; n--) {
    if (n < rows.length - 1 && end - rows[n - 1].time > GREEN_S) break;
    const c = rows.slice(Math.max(0, n - 40), n);
    const forming = n === rows.length;
    if (!forming && redAt(c)) return false;
    if (forming ? shade === 1 && whiteUp(c) : greenAt(c, shade))
      return px >= c.at(-1).open;
  }
  return false;
}

// 📈 Above EMA 20 and EMA 50 (Eugenius, 2026-12-29: "the candle must be above
// close candle afer ema 20 to 50"): the last closed candle closed over both
// lines. Like the other EMA rules it needs 12 candles, so a young coin's lines
// start at its first one. rows: candles, the last one still forming.
export const EMA_LENS = [20, 50];
export const EMA_ROWS = 12;
// 📈 Which two lines (Eugenius, 2026-12-31: "add another ema that would be 10
// and 20 ema ... closing of course"): a close over EMA 10 and 20, or 20 and 50.
export const EMA_PAIRS = { "10/20": [10, 20], "20/50": [20, 50] };
export const EMA_PAIR = "10/20";
export const emaLensOf = (pair) => EMA_PAIRS[pair] || EMA_PAIRS[EMA_PAIR];
export const emaWaitText = (lens = EMA_LENS) =>
  `waiting for a close above EMA ${lens[0]} and EMA ${lens[1]}`;
export function aboveEmas(rows = [], lens = EMA_LENS) {
  const closes = rows.slice(0, -1).map((r) => r.close);
  if (closes.length < EMA_ROWS) return false;
  return lens.every((n) => closes.at(-1) > emaSeries(closes, n).at(-1));
}

// 🧲 Above the point of control (Eugenius, 2026-12-29: "start a buying position
// above the point of control (POC)"): the last closed candle closed over the
// price where most of the coin was traded, in the candles there are. Without
// volumes it is the price with the most candles. It waits for 12 of them too.
export function abovePoc(rows = []) {
  const closed = rows.slice(0, -1);
  if (closed.length < EMA_ROWS) return false;
  const some = closed.some((r) => r.volume > 0);
  const p = volumeProfile(
    some ? closed : closed.map((r) => ({ ...r, volume: 1 })),
  );
  return !!p && closed.at(-1).close > p.poc;
}

// The same entry rules on closed one-minute candles, for 📋 Terminal offer
// setting. on: { shade (0 = off), emas, poc }. "" when it may buy.
export function minuteEntry(
  closed = [],
  { shade = 1, emas = true, poc = true, lens = EMA_LENS },
) {
  const rows = [...closed, closed.at(-1)]; // nothing is forming here
  if (shade && !greenAt(closed, shade))
    return `waiting for a green candle of ${shade}/7 or deeper`;
  if (emas && !aboveEmas(rows, lens)) return emaWaitText(lens);
  if (poc && !abovePoc(rows)) return "waiting for a close above the POC";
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
export function addPrice(rows, t, px, barS = BAR_S, keep = 40, vol = 0) {
  if (!(px > 0)) return rows;
  const time = Math.floor(t / barS) * barS;
  const last = rows[rows.length - 1];
  if (last && time <= last.time) {
    last.high = Math.max(last.high, px);
    last.low = Math.min(last.low, px);
    last.close = px;
    if (vol) last.volume = (last.volume || 0) + vol;
  } else if (!last || px !== last.close) {
    const open = last ? last.close : px;
    rows.push({
      time,
      open,
      high: Math.max(open, px),
      low: Math.min(open, px),
      close: px,
      ...(vol ? { volume: vol } : {}),
    });
    if (rows.length > keep) rows.shift();
  }
  return rows;
}
