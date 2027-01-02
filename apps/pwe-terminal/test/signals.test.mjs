import { test } from "node:test";
import assert from "node:assert/strict";
import { atr, candlesFromTrades, detect, zoneFor } from "../js/signals.js";

// Candle helper: o/h/l/c, time in steps of 5 s.
const series = (list) =>
  list.map(([o, h, l, c], i) => ({
    time: 1000 + i * 5,
    open: o,
    high: h,
    low: l,
    close: c,
  }));

// Flat at 1.00, burst to 2.00 (+100%), ATR peaks, then pulls back.
const flat = Array.from({ length: 6 }, () => [1, 1.01, 0.99, 1]);
const burst = [
  [1, 1.3, 1, 1.28],
  [1.28, 1.7, 1.27, 1.68],
  [1.68, 2, 1.66, 1.95],
];
const cool = [[1.95, 1.96, 1.9, 1.92]]; // small range: ATR falls, top confirmed at 2.00

test("zone is 32.8% to 62.6% of the move down from the top", () => {
  const z = zoneFor(1, 2, 32.8, 62.6);
  assert.ok(Math.abs(z.top - 1.672) < 1e-9);
  assert.ok(Math.abs(z.bottom - 1.374) < 1e-9);
});

test("ATR rises through a burst and falls after it", () => {
  const a = atr(series([...flat, ...burst, ...cool]), 3);
  assert.equal(a[1], null);
  assert.ok(a[8] > a[7] && a[7] > a[6], "rising during burst");
  assert.ok(a[9] < a[8], "falls after the burst");
});

test("a pullback into the zone after the ATR peak gives one buy signal", () => {
  const rows = series([
    ...flat,
    ...burst,
    ...cool,
    [1.92, 1.93, 1.75, 1.78],
    [1.78, 1.8, 1.6, 1.65],
    [1.65, 1.7, 1.6, 1.68],
  ]);
  const found = detect(rows);
  assert.equal(found.length, 1, "the same move is not reported twice");
  const [s] = found;
  assert.equal(s.status, "signal");
  assert.equal(s.low, 0.99);
  assert.equal(s.high, 2);
  assert.equal(s.atrPeakTime, rows[8].time);
  assert.equal(
    s.signal.time,
    rows[11].time,
    "first candle to reach the zone top",
  );
  assert.ok(s.signal.price <= s.zoneTop && s.signal.price >= s.zoneBottom);
});

test("a close below 62.6% cancels the setup", () => {
  const rows = series([...flat, ...burst, ...cool, [1.92, 1.92, 1.2, 1.25]]);
  const [s] = detect(rows);
  assert.equal(s.status, "cancelled");
  assert.equal(s.signal, null);
});

test("no signal while ATR is still rising, and none below the impulse threshold", () => {
  const building = detect(series([...flat, ...burst]));
  assert.equal(building[0].status, "building");
  const small = series([
    ...flat,
    [1, 1.2, 1, 1.18],
    [1.18, 1.3, 1.17, 1.28],
    ...cool.map(() => [1.28, 1.29, 1.27, 1.28]),
  ]);
  assert.deepEqual(detect(small), []);
  assert.equal(
    detect(small, { impulsePct: 20 }).length,
    1,
    "threshold is adjustable",
  );
});

test("5-second candles from trades", () => {
  const t0 = Date.parse("2026-12-12T00:00:00Z");
  const iso = (ms) => new Date(t0 + ms).toISOString();
  const c = candlesFromTrades([
    { time: iso(1000), priceUsd: 1, usd: 10 },
    { time: iso(3000), priceUsd: 1.5, usd: 5 },
    { time: iso(4000), priceUsd: 1.2, usd: 1 },
    { time: iso(6000), priceUsd: 0.9, usd: 2 },
    { time: iso(7000), priceUsd: NaN },
  ]);
  assert.deepEqual(c, [
    { time: t0 / 1000, open: 1, high: 1.5, low: 1, close: 1.2, volume: 16 },
    {
      time: t0 / 1000 + 5,
      open: 0.9,
      high: 0.9,
      low: 0.9,
      close: 0.9,
      volume: 2,
    },
  ]);
});
