import { test } from "node:test";
import assert from "node:assert/strict";
import {
  swings,
  harmonics,
  volumeProfile,
  volumeExpectation,
  analyze,
  confluence,
} from "../js/sophonics.js";

// Candles walking in straight lines through the given turning prices.
function path(points, barsPerLeg = 5, volume = () => 100) {
  const rows = [];
  let t = 1;
  for (let k = 0; k < points.length - 1; k++) {
    for (let j = 0; j < barsPerLeg; j++) {
      const a = points[k] + ((points[k + 1] - points[k]) * j) / barsPerLeg;
      const b =
        points[k] + ((points[k + 1] - points[k]) * (j + 1)) / barsPerLeg;
      rows.push({
        time: t,
        open: a,
        close: b,
        high: Math.max(a, b),
        low: Math.min(a, b),
        volume: volume(t),
      });
      t++;
    }
  }
  return rows;
}

test("swings alternate and find each turn", () => {
  const rows = path([1, 2, 1.5, 2.5, 2]);
  const piv = swings(rows, 10);
  assert.deepEqual(
    piv.map((p) => p.kind),
    ["low", "high", "low", "high", "low"],
  );
  assert.deepEqual(
    piv.map((p) => +p.price.toFixed(3)),
    [1, 2, 1.5, 2.5, 2],
  );
  assert.equal(piv.at(-1).open, true);
  assert.equal(swings(rows, 200).length, 0);
});

test("a bullish Gartley is found complete and while forming", () => {
  // X=1, A=2, B=2-0.618, C=B+0.618*0.618 (BC 61.8%), D=2-0.786.
  const B = 2 - 0.618;
  const C = B + 0.618 * 0.618;
  const D = 2 - 0.786;
  const full = harmonics(swings(path([1, 2, B, C, D, D + 0.4]), 8).slice(0, 5));
  const g = full.find((p) => p.name === "Gartley");
  assert.ok(g && g.complete && g.bullish);
  const forming = harmonics(
    swings(path([1, 2, B, C, C - 0.05]), 8).slice(0, 4),
  );
  const f = forming.find((p) => p.name === "Gartley");
  assert.ok(f && !f.complete);
  assert.ok(Math.abs(f.prz - D) < 1e-9);
});

test("volume profile puts the point of control where volume traded", () => {
  const rows = [
    { time: 1, open: 1, close: 1.1, high: 1.1, low: 1, volume: 10 },
    { time: 2, open: 1.9, close: 2, high: 2, low: 1.9, volume: 1000 },
    { time: 3, open: 1.5, close: 1.5, high: 1.55, low: 1.45, volume: 10 },
  ];
  const vp = volumeProfile(rows, 10);
  assert.ok(vp.poc >= 1.8 && vp.poc <= 2);
  assert.ok(vp.vaHigh >= vp.poc && vp.vaLow <= vp.poc);
  assert.ok(vp.near(1.95) > 0.9);
  assert.ok(vp.near(1.05) < 0.1);
  assert.equal(volumeProfile([]), null);
});

test("volume expectation follows the trend", () => {
  const flat = path([1, 2, 1], 10);
  const e = volumeExpectation(flat);
  assert.equal(e.expected, 100);
  assert.ok(!e.rising && !e.falling);
  const rising = path([1, 2, 1], 10, (t) => (t > 15 ? 400 : 100));
  assert.ok(volumeExpectation(rising).rising);
  assert.equal(volumeExpectation(flat.slice(0, 3)), null);
});

test("analyze returns fib, time zones, AB=CD and a confluence score", () => {
  const rows = path([1, 2, 1.5, 1.6], 5);
  const a = analyze(rows, { swingPct: 10 });
  assert.ok(a.fib);
  assert.equal(a.fib.up, false); // last leg 2 -> 1.5 runs down
  const fib50 = a.fib.retrace.find((f) => f.r === 0.5).price;
  assert.ok(Math.abs(fib50 - 1.75) < 1e-9);
  assert.ok(a.abcd);
  assert.ok(Math.abs(a.abcd.target - 2.5) < 1e-9);
  assert.ok(a.timeZones.next > a.timeZones.barsSince);
  const c = confluence(a, fib50, 1);
  assert.ok(c.hits.includes("Fib 50.0%"));
  assert.equal(c.score, c.hits.length * 25);
  assert.equal(confluence(a, 0).score, 0);
});

test("multi-level: timeframes vote, weigh levels and find double solutions", async () => {
  const { multiLevel, trendOf, MTF_LADDER } =
    await import("../js/sophonics.js");
  const up = path([1, 2, 1.5, 2.2], 6);
  const down = path([2.2, 1.5, 2, 1], 6);
  assert.equal(trendOf(up), "up");
  assert.equal(trendOf(down), "down");
  assert.equal(trendOf(up.slice(0, 2)), null);
  const frames = MTF_LADDER.map((f) => ({ ...f, rows: up }));
  const m = multiLevel(frames, up.at(-1).close);
  assert.equal(m.total, 4);
  assert.equal(m.agree, "up");
  // The same candles on every timeframe: each level is found four times.
  assert.ok(m.doubles.length > 0 && m.doubles[0].tfs.length === 4);
  assert.ok(m.score > 0 && m.score <= 100);
  const mixed = multiLevel(
    [
      { tf: "5m", w: 1, rows: up },
      { tf: "1h", w: 4, rows: down },
    ],
    1.5,
  );
  assert.equal(mixed.agree, "mixed");
  assert.equal(
    multiLevel([{ tf: "5m", w: 1, rows: up.slice(0, 2) }], 1).agree,
    "none",
  );
});
