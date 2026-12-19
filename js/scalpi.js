// ⚡ PWE Scalpi Pro (Eugenius's Pakwone desk strategy, rebuilt for the
// terminal 2026-12-19). Four checks on every candle, long side shown (short
// mirrors it):
//   1. trend: EMA 34 at or above EMA 89
//   2. VWAP: close at or above the volume-weighted average price of the
//      candles on screen (price-weighted when there is no volume)
//   3. opening range: close breaks above the high of the first 12 candles,
//      or the candle closes higher while above VWAP
//   4. delta: the close is at or above the previous close
// A signal is when one side reaches 3 of 4 on a candle after a candle where
// it had fewer. Pure functions, unit tested. A chart reading, not advice.

export const SCALPI = { fast: 34, slow: 89, orBars: 12, need: 3, minBars: 20 };

export function emaSeries(values, len) {
  const out = [];
  const k = 2 / (len + 1);
  let e = null;
  for (const v of values) {
    e = e === null ? v : v * k + e * (1 - k);
    out.push(e);
  }
  return out;
}

export function scalpi(rows, cfg = SCALPI) {
  const n = rows?.length || 0;
  if (n < cfg.minBars) return null;
  const close = rows.map((r) => r.close);
  const e34 = emaSeries(close, cfg.fast);
  const e89 = emaSeries(close, cfg.slow);
  const vwap = [];
  let pv = 0;
  let vol = 0;
  for (const r of rows) {
    const typ = (r.high + r.low + r.close) / 3;
    const v = Number(r.volume) > 0 ? Number(r.volume) : 1;
    pv += typ * v;
    vol += v;
    vwap.push(pv / vol);
  }
  const orN = Math.min(cfg.orBars, Math.floor(n / 3));
  const orSlice = rows.slice(0, orN);
  const orHigh = Math.max(...orSlice.map((r) => r.high));
  const orLow = Math.min(...orSlice.map((r) => r.low));
  const bars = [];
  const signals = [];
  let prevLong = 0;
  let prevShort = 0;
  for (let i = 0; i < n; i++) {
    const c = close[i];
    const prev = i ? close[i - 1] : c;
    const up = e34[i] >= e89[i];
    const above = c >= vwap[i];
    const long = [
      up,
      above,
      c > orHigh || (c > prev && above),
      c >= prev,
    ].filter(Boolean).length;
    const short = [
      !up,
      !above,
      c < orLow || (c < prev && !above),
      c <= prev,
    ].filter(Boolean).length;
    bars.push({ time: rows[i].time, long, short });
    if (i >= orN) {
      if (long >= cfg.need && prevLong < cfg.need && long > short)
        signals.push({ time: rows[i].time, side: "buy", price: c });
      else if (short >= cfg.need && prevShort < cfg.need && short > long)
        signals.push({ time: rows[i].time, side: "sell", price: c });
    }
    prevLong = long;
    prevShort = short;
  }
  const last = bars[n - 1];
  const lc = close[n - 1];
  return {
    e34,
    e89,
    vwap,
    orHigh,
    orLow,
    bars,
    signals,
    now: {
      long: last.long,
      short: last.short,
      side:
        last.long >= cfg.need && last.long > last.short
          ? "long"
          : last.short >= cfg.need && last.short > last.long
            ? "short"
            : "wait",
      text: `VWAP ${lc >= vwap[n - 1] ? "↑" : "↓"} · OR ${lc > orHigh ? "break↑" : lc < orLow ? "break↓" : "inside"} · EMA ${e34[n - 1] >= e89[n - 1] ? "34>89" : "34<89"}`,
    },
  };
}
