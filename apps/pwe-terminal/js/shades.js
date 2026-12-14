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
export function momentumSeries(rows, k = 5) {
  const out = new Array(rows.length).fill(0);
  let sum = 0;
  for (let i = 0; i < rows.length; i++) {
    sum += rows[i].high - rows[i].low;
    if (i >= 10) sum -= rows[i - 10].high - rows[i - 10].low;
    const range = sum / Math.min(i + 1, 10) || rows[i].close * 0.01;
    const j = Math.max(0, i - k);
    if (i === j || !(range > 0)) continue;
    out[i] = Math.max(
      -1,
      Math.min(1, (rows[i].close - rows[j].close) / (range * 3)),
    );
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

export function shadeColors(rows) {
  const m = momentumSeries(rows);
  return rows.map((r, i) => {
    const up = r.close >= r.open;
    const c = (up ? GREEN : RED)[shadeLevel(up, m[i])];
    return {
      color: c,
      borderColor: c,
      wickColor: c,
      level: shadeLevel(up, m[i]),
    };
  });
}
