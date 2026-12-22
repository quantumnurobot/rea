// Chart types and Quantum flash signals. Pure functions, unit tested.
//
// Heikin Ashi smooths candles so trends read clearly. Renko draws a brick
// only when price moves a full brick size, ignoring time and small noise.
// A Quantum flash fires when Renko reverses (two bricks against a run of two
// or more) and the Heikin Ashi candle at that moment agrees with the new
// direction. For study and practice, not advice.

import { atr } from "./signals.js?v=begin1222";

export function heikinAshi(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const close = (r.open + r.high + r.low + r.close) / 4;
    const open = i
      ? (out[i - 1].open + out[i - 1].close) / 2
      : (r.open + r.close) / 2;
    out.push({
      time: r.time,
      open,
      high: Math.max(r.high, open, close),
      low: Math.min(r.low, open, close),
      close,
      volume: r.volume,
    });
  }
  return out;
}

// Brick size: a percent of the last close, or the 14-candle ATR when pct is 0.
export function brickSize(rows, pct = 0) {
  if (!rows.length) return 0;
  const last = rows[rows.length - 1].close;
  if (pct > 0) return (last * pct) / 100;
  const a = atr(rows, Math.min(14, rows.length)).filter(Number.isFinite);
  return a.length ? a[a.length - 1] : last * 0.02;
}

// Renko bricks from closes. Each brick keeps the time of the candle that
// completed it (nudged forward a second when several finish in one candle)
// and `src`, that candle's original time.
export function renko(rows, size) {
  if (!rows.length || !(size > 0)) return [];
  const out = [];
  let base = rows[0].close;
  let dir = 0;
  let lastTime = -Infinity;
  for (const r of rows) {
    for (;;) {
      const up = dir >= 0 ? base + size : base + 2 * size;
      const down = dir <= 0 ? base - size : base - 2 * size;
      let open, close;
      if (r.close >= up) {
        open = dir >= 0 ? base : base + size;
        close = open + size;
        dir = 1;
      } else if (r.close <= down && down > 0) {
        open = dir <= 0 ? base : base - size;
        close = open - size;
        dir = -1;
      } else break;
      base = close;
      const time = Math.max(r.time, lastTime + 1);
      lastTime = time;
      out.push({
        time,
        src: r.time,
        open,
        close,
        high: Math.max(open, close),
        low: Math.min(open, close),
        volume: 0,
        up: dir === 1,
      });
    }
  }
  return out;
}

// 〰 Renko micro-trend line for any candle chart: at each candle, the close of
// the latest Renko brick and whether bricks are rising. It moves only when price
// travels a whole brick, so it filters noise on every timeframe.
export function renkoTrend(rows, size) {
  const bricks = renko(rows, size);
  if (!bricks.length) return [];
  const out = [];
  let k = 0;
  let cur = null;
  for (const r of rows) {
    while (k < bricks.length && bricks[k].src <= r.time) cur = bricks[k++];
    if (cur) out.push({ time: r.time, value: cur.close, up: cur.up });
  }
  return out;
}

// Quantum flash events: Renko reversals confirmed by the Heikin Ashi colour.
export function quantumFlashes(rows, pct = 0) {
  const bricks = renko(rows, brickSize(rows, pct));
  const ha = new Map(heikinAshi(rows).map((c) => [c.time, c]));
  const events = [];
  let run = 0; // signed length of the current brick run
  let prevRun = 0;
  for (const b of bricks) {
    const d = b.up ? 1 : -1;
    if (Math.sign(run) === d) run += d;
    else {
      prevRun = run;
      run = d;
    }
    if (Math.abs(run) === 2 && Math.abs(prevRun) >= 2) {
      const c = ha.get(b.src);
      const agrees = c && (b.up ? c.close > c.open : c.close < c.open);
      if (agrees)
        events.push({
          time: b.src,
          side: b.up ? "buy" : "sell",
          price: b.close,
        });
    }
  }
  return events;
}
