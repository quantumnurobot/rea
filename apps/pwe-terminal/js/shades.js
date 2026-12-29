// 🎨 Momentum shades: each candle gets one of 7 shades, white → green for up
// candles and white → red for down candles. The shade follows how strong the
// move is at that candle, so a trend starts pale, deepens as it builds and
// fades back toward white as it runs out. It reads past candles only.

export const GREEN = [
  "#f0fdf4",
  "#bbf7d0",
  "#86efac",
  "#4ade80",
  "#22c55e",
  "#16a34a",
  "#15803d",
];
export const RED = [
  "#fef2f2",
  "#fecaca",
  "#fca5a5",
  "#f87171",
  "#ef4444",
  "#dc2626",
  "#b91c1c",
];

// Momentum at each candle, −1 … +1: the last k closes against 3× the average
// candle range of the last 10 candles (the same reading as the hummingbird).
//
// The top three shades (from 4/7 up) also read the candle itself (Eugenius,
// 2026-12-29: "be vigilint from the color of the candle ... 7 levels of color
// ... for more accuracy of shades changing"). On a straight climb the plain
// reading sat at its maximum, so every candle had the same dark green and the
// climb slowing down didn't show. Now a candle smaller than the last ten goes
// one or two shades lighter. Below 4/7 nothing changed, so white, "shade 3 or
// deeper" and "mid green" mean what they always did.
const DEEP = 4 / 7;
const PACE_LO = 0.35;
const PACE_HI = 1;
const OWN = 1.5; // how much the candle's own size counts
export function momentumSeries(rows, k = 5) {
  const out = new Array(rows.length).fill(0);
  let sum = 0;
  // A one-trade seconds candle has no body or wick (open = high = low =
  // close): its move from the last close counts as its range.
  const step = (i) => (i ? Math.abs(rows[i].close - rows[i - 1].close) : 0);
  const span = (i) => Math.max(rows[i].high - rows[i].low, step(i));
  let steps = 0;
  for (let i = 0; i < rows.length; i++) {
    sum += span(i);
    steps += step(i);
    if (i >= 10) {
      sum -= span(i - 10);
      steps -= step(i - 10);
    }
    const n = Math.min(i + 1, 10);
    const range = sum / n || rows[i].close * 0.01;
    const j = Math.max(0, i - k);
    if (i === j || !(range > 0)) continue;
    const m = (rows[i].close - rows[j].close) / (range * 3);
    const size = Math.abs(m);
    if (size < DEEP) {
      out[i] = m;
      continue;
    }
    // 1 = every candle of the last k went the whole way in one direction.
    const trend = Math.min(1, (size * 3) / k);
    const own = Math.min(1.5, step(i) / (steps / Math.min(i, 10) || 1));
    const pace = (trend * own ** OWN - PACE_LO) / (PACE_HI - PACE_LO);
    out[i] =
      Math.sign(m) * (DEEP + (1 - DEEP) * Math.max(0, Math.min(1, pace)));
  }
  return out;
}

// Shade level 0 … 6 for one candle: an up candle uses up-momentum strength,
// a down candle down-momentum strength; against the trend it stays pale.
export function shadeLevel(up, m) {
  const s = up ? m : -m;
  if (!(s > 0)) return 0;
  return Math.min(6, Math.floor(s * 7));
}

// Up or down: the body, or for a flat (one-trade) candle the move from the
// last close.
export function candleUp(rows, i) {
  const r = rows[i];
  if (r.close !== r.open) return r.close > r.open;
  return i ? r.close >= rows[i - 1].close : true;
}

export function shadeColors(rows) {
  const m = momentumSeries(rows);
  return rows.map((r, i) => {
    const up = candleUp(rows, i);
    const c = (up ? GREEN : RED)[shadeLevel(up, m[i])];
    return {
      color: c,
      borderColor: c,
      wickColor: c,
      level: shadeLevel(up, m[i]),
    };
  });
}

// The last closed candle's shade, for Auto's rules: green or red, level
// 0 (palest) … 6 (deepest). A forming last candle is skipped.
export function shadeRead(rows) {
  if (!rows || rows.length < 8) return null;
  const m = momentumSeries(rows);
  const i = rows.length - 2;
  const up = candleUp(rows, i);
  const level = shadeLevel(up, m[i]);
  return { dir: up ? "green" : "red", level, of: 7 };
}
export const SHADE_BUY_MIN = 2; // buy on green shade 3 of 7 or deeper
export const SHADE_SELL_MIN = 1; // ⚡ SELL closes on red shade 2 of 7 or deeper

// ⚪→🔴 Exit hold (Eugenius, 2026-12-19: "do not close the trade until the
// candle turns white and to red"): the last closed candle is red (shade 2/7
// or deeper) and one of the `lookback` closed candles before it was white
// (shade 1/7, the palest, either way). Reads closed candles only.
export function whiteThenRed(rows, lookback = 4) {
  if (!rows || rows.length < 9) return false;
  const m = momentumSeries(rows);
  const i = rows.length - 2;
  const lvl = (j) => shadeLevel(candleUp(rows, j), m[j]);
  if (candleUp(rows, i) || lvl(i) < SHADE_SELL_MIN) return false;
  for (let j = Math.max(1, i - lookback); j < i; j++)
    if (lvl(j) === 0) return true;
  return false;
}

// 🟩 Mid green getting darker (Eugenius, 2026-12-21: "when trading new coins
// only buy when mid green color is showing and it gets darker ... in a micro
// level"): the shade is the middle green (4 of 7) or deeper and deeper than
// the candle before. Read on the last closed candle, or on the forming candle
// when it is already deeper than the closed one (the earliest micro entry).
export const SHADE_MID = 3; // 4th of 7 shades (#4ade80)
// Where Auto buys (green) and a held gain is sold (red). "At 3 color change
// from white to green and to red" (Eugenius, 2026-12-29), hours after "the
// medium color shade", which was 4 of 7.
export const SHADE_TRADE = 2; // 3rd of 7 shades
export function greenDeepening(rows) {
  if (!rows || rows.length < 8)
    return { ok: false, why: `only ${rows?.length || 0} candles` };
  const m = momentumSeries(rows);
  const lvl = (j) => (candleUp(rows, j) ? shadeLevel(true, m[j]) : -1);
  const f = rows.length - 1;
  const c = f - 1;
  const show = (l) => (l < 0 ? "red" : `green ${l + 1}/7`);
  if (lvl(c) >= SHADE_MID && lvl(c) > lvl(c - 1))
    return {
      ok: true,
      level: lvl(c),
      why: `${show(lvl(c - 1))} → ${show(lvl(c))} (closed candle)`,
    };
  if (lvl(f) >= SHADE_MID && lvl(f) > lvl(c))
    return {
      ok: true,
      level: lvl(f),
      why: `${show(lvl(c))} → ${show(lvl(f))} (forming candle)`,
    };
  return {
    ok: false,
    level: lvl(f),
    why:
      lvl(f) < SHADE_MID && lvl(c) < SHADE_MID
        ? `${show(Math.max(lvl(c), lvl(f)))}, needs mid green 4/7+`
        : `green not getting darker (${show(lvl(c))} → ${show(lvl(f))})`,
  };
}
