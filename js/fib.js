// 📐 Fibonacci on the last swing: retracements of the climb for the entry
// zone, extensions above the swing high for take-profits. Levels are drawn
// from past candles only; they describe the chart, not a forecast.

export const RETRACE = [0.236, 0.382, 0.5, 0.618, 0.786];
export const EXTEND = [1.272, 1.618, 2.618];
export const ENTRY_ZONE = [0.5, 0.786]; // golden pocket and a bit deeper
export const STOP_AT = 0.886;

// Swing low → swing high over the last `look` candles (the high after the low).
export function swing(rows, look = 120) {
  const r = (rows || []).slice(-look);
  if (r.length < 6) return null;
  let lo = 0;
  for (let i = 1; i < r.length; i++) if (r[i].low < r[lo].low) lo = i;
  let hi = lo;
  for (let i = lo; i < r.length; i++) if (r[i].high > r[hi].high) hi = i;
  // The climb has to be a real one: at least 5 candles' worth of range.
  const low = r[lo].low;
  const high = r[hi].high;
  if (!(high > low * 1.02) || hi === lo) return null;
  return { low, high, lowTime: r[lo].time, highTime: r[hi].time };
}

// -> { low, high, levels: [{ k, price, kind }], zone: [lo, hi], stop, tps }
export function fibPlan(rows, look = 120) {
  const s = swing(rows, look);
  if (!s) return null;
  const d = s.high - s.low;
  const at = (k) => s.high - d * k; // retracement k of the climb
  const ext = (k) => s.low + d * k; // extension k (1 = the swing high)
  const levels = [
    { k: 0, price: s.high, kind: "high" },
    ...RETRACE.map((k) => ({ k, price: at(k), kind: "retrace" })),
    { k: 1, price: s.low, kind: "low" },
    ...EXTEND.map((k) => ({ k, price: ext(k), kind: "extend" })),
  ];
  return {
    ...s,
    levels,
    zone: [at(ENTRY_ZONE[1]), at(ENTRY_ZONE[0])],
    stop: at(STOP_AT),
    // TP1 back at the swing high, TP2 1.272, TP3 1.618.
    tps: [s.high, ext(1.272), ext(1.618)],
  };
}

export const inZone = (plan, px) =>
  !!plan && px >= plan.zone[0] && px <= plan.zone[1];

// 📐 0.786 entry (Eugenius, 2026-12-20: "enter the trade upon a fibonacci of
// .785"): after the swing high, price dipped to the 0.786 retracement (within
// `tol`), never broke the 0.886 stop, and the last candle closes green back
// at or above 0.786. -> { level, stop, touched, ready } or null.
export function touch786(rows, plan, tol = 0.01) {
  if (!plan || !rows?.length) return null;
  const d = plan.high - plan.low;
  const level = plan.high - d * 0.786;
  const stop = plan.high - d * STOP_AT;
  const after = rows.filter((r) => r.time > plan.highTime);
  if (!after.length) return { level, stop, touched: false, ready: false };
  const dip = Math.min(...after.map((r) => r.low));
  const touched = dip <= level * (1 + tol) && dip > stop;
  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  // 1s candles are often one trade (open = close): green = up on the last.
  const green =
    last.close > last.open ||
    (last.close === last.open && !!prev && last.close > prev.close);
  const ready =
    touched &&
    last.time > plan.highTime &&
    green &&
    last.close >= level &&
    last.close <= level * 1.05;
  return { level, stop, touched, ready, dip };
}
