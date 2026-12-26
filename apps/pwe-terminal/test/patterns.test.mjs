import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PATTERNS,
  FITS,
  pivots,
  detect,
  replay,
  learned,
  describe,
} from "../js/patterns.js";

// Candles that walk through the given closes, linearly, `per` candles per leg.
function path(points, per = 5) {
  const closes = [];
  for (let s = 0; s < points.length - 1; s++)
    for (let j = 0; j < per; j++)
      closes.push(points[s] + ((points[s + 1] - points[s]) * j) / per);
  closes.push(points.at(-1));
  return closes.map((c, i) => {
    const o = i ? closes[i - 1] : c;
    return {
      time: 1000 + i * 60,
      open: o,
      close: c,
      high: Math.max(o, c) + 0.2,
      low: Math.min(o, c) - 0.2,
    };
  });
}

test("every pattern has a fit, and the fits are PWE strategies or wait/avoid", () => {
  const ok = new Set(["hummingbird", "elliott", "breakout", "wait", "avoid"]);
  for (const k of Object.keys(PATTERNS)) assert.ok(ok.has(FITS[k].strategy), k);
});

test("pivots find swing highs and lows", () => {
  const rows = path([10, 20, 12, 22, 14], 5);
  const pv = pivots(rows, 2);
  assert.ok(pv.some((p) => p.type === "H" && Math.abs(p.price - 20.2) < 0.5));
  assert.ok(pv.some((p) => p.type === "L" && Math.abs(p.price - 11.8) < 0.5));
});

test("finds a double bottom with a neckline and a measured target", () => {
  const rows = path([30, 20, 10, 20, 10.3, 16], 5);
  const found = detect(rows).find((p) => p.key === "doubleBottom");
  assert.ok(found, "double bottom");
  assert.equal(found.bias, "bull");
  assert.ok(Math.abs(found.breakout - 20.2) < 1);
  assert.ok(found.target > found.breakout);
  assert.ok(found.invalid < 10.5);
  assert.equal(found.state, "forming");
});

test("finds a double top", () => {
  const rows = path([10, 20, 30, 20, 29.7, 24], 5);
  assert.ok(detect(rows).some((p) => p.key === "doubleTop"));
});

test("finds a bull flag after a fast pole", () => {
  const flat = Array.from({ length: 6 }, () => 10);
  const rows = path([...flat, 10, 30, 28, 29, 27.5], 3);
  assert.ok(detect(rows).some((p) => p.key === "bullFlag"));
});

test("finds an ascending triangle (flat roof, rising lows)", () => {
  const rows = path([10, 20, 12, 20, 14, 20, 16, 18], 4);
  const keys = detect(rows).map((p) => p.key);
  assert.ok(keys.includes("ascTriangle"), keys.join(","));
});

test("a failed pattern is dropped", () => {
  const rows = path([30, 20, 10, 20, 10.3, 16, 5], 5);
  assert.ok(!detect(rows).some((p) => p.key === "doubleBottom"));
});

test("replay counts hits and misses on past candles only", () => {
  const rows = path([30, 20, 10, 20, 10.3, 22, 35, 36], 5);
  const st = replay(rows);
  assert.ok(st.doubleBottom?.n >= 1);
  assert.equal(st.doubleBottom.rate, st.doubleBottom.hits / st.doubleBottom.n);
});

test("learned groups practice trades by pattern and describe never calls a trade", () => {
  const l = learned([
    { pattern: "bullFlag", pnlUsd: 5 },
    { pattern: "bullFlag", pnlUsd: -2 },
    { pattern: null, pnlUsd: 9 },
    { pattern: "bullFlag", pnlUsd: 3, open: true },
  ]);
  assert.deepEqual(l.bullFlag.n, 2);
  assert.equal(l.bullFlag.rate, 0.5);
  const d = describe(
    { key: "bullFlag" },
    { bullFlag: { n: 4, hits: 3, rate: 0.75 } },
    l,
  );
  assert.match(d.history, /3\/4 .* vs 50% coin flip/);
  assert.match(d.practice, /1\/2/);
  assert.doesNotMatch(JSON.stringify(d), /buy now|sell now/i);
});
