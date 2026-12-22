import { test } from "node:test";
import assert from "node:assert/strict";
import {
  HIGH_CAP,
  addPrice,
  coinCheck,
  firstShare,
  highCapStrategy,
  readPullback,
  targetPrice,
  withLive,
} from "../js/highcap.js";

const now = Date.parse("2026-12-22T12:00:00Z");
const path = (closes) =>
  closes.map((v, i) => {
    const open = i ? closes[i - 1] : v;
    return {
      time: i * 300,
      open,
      close: v,
      high: Math.max(open, v),
      low: Math.min(open, v),
    };
  });
const climb = Array.from({ length: 20 }, (_, i) => 1 + i * 0.05); // to 1.95
const fall = [1.7, 1.5, 1.3, 1.1, 1.0, 0.9];
const floor = [0.92, 0.91, 0.93, 0.92, 0.94];
const coin = {
  mc: 800_000,
  liq: 90_000,
  createdAt: "2026-12-20T00:00:00Z",
  safety: { pass: true, fails: [] },
  now,
};
const run = (closes, extra = {}) =>
  highCapStrategy({ rows: path(closes), ...coin, ...extra });

test("big coin, deep pullback, floor held, green candle = BUY", () => {
  const r = run([...climb, ...fall, ...floor]);
  assert.equal(r.buy, true, JSON.stringify(r.steps));
  assert.equal(r.phase, "dart");
  assert.ok(r.plan.stop < r.plan.entry && r.plan.tp1 > r.plan.entry * 2.4);
});

test("never buys the high, a shallow dip or a falling price", () => {
  assert.equal(run([...climb, 1.96, 1.97, 1.98, 1.99, 2]).buy, false);
  assert.equal(
    run([...climb, 1.7, 1.5, 1.45, 1.46, 1.45, 1.46, 1.47]).buy,
    false,
  );
  assert.equal(run([...climb, ...fall, 0.89, 0.88, 0.87]).buy, false);
});

test("a floor that has not held 15 minutes waits", () => {
  const r = run([...climb, ...fall, 0.92]);
  assert.equal(r.buy, false);
  assert.equal(r.phase, "hover");
});

test("a coin that already bounced is not chased", () => {
  const r = run([...climb, ...fall, 0.95, 1.0, 1.1, 1.15]);
  assert.equal(r.buy, false);
  assert.match(r.title, /bounced/);
});

test("dead coins and one-candle dumps are skipped", () => {
  assert.equal(
    run([...climb, 1.2, 0.7, 0.4, 0.2, 0.21, 0.22, 0.23]).phase,
    "skip",
  );
  assert.equal(
    run([...climb, 0.9, 0.91, 0.92, 0.93, 0.94, 0.95]).phase,
    "skip",
  );
});

test("small, thin and brand-new coins are refused, unknown data waits", () => {
  const dip = [...climb, ...fall, ...floor];
  assert.equal(run(dip, { mc: 90_000 }).phase, "skip");
  assert.equal(run(dip, { liq: 20_000 }).phase, "skip");
  assert.equal(run(dip, { createdAt: "2026-12-22T11:00:00Z" }).phase, "skip");
  for (const x of [{ mc: null }, { liq: null }, { createdAt: null }])
    assert.equal(run(dip, x).buy, false);
  assert.equal(run(dip, { safety: null }).buy, false);
  assert.equal(
    run(dip, { safety: { pass: false, fails: ["x"] } }).phase,
    "skip",
  );
  assert.equal(
    coinCheck({ mc: 2e5, liq: 6e4, createdAt: coin.createdAt }, now).ok,
    true,
  );
});

test("one floor keeps one entry price", () => {
  const a = run([...climb, ...fall, ...floor]);
  const b = run([...climb, ...fall, ...floor, 0.95]);
  assert.equal(a.plan.entry, b.plan.entry);
});

test("sizes, second buy and target", () => {
  assert.equal(firstShare(900_000), 0.5);
  assert.equal(firstShare(200_000), 0.25);
  assert.equal(firstShare(null), 0.25);
  assert.equal(addPrice(1), 0.85);
  assert.equal(targetPrice(2), 5);
  // The second buy has to come before the stop.
  assert.ok(HIGH_CAP.addPct < HIGH_CAP.stopPct);
});

test("the live price updates the last candle or opens the next", () => {
  const rows = path([1, 2]); // times 0 and 300
  const same = withLive(rows, 1.5, 500);
  assert.equal(same.length, 2);
  assert.equal(same[1].close, 1.5);
  const next = withLive(rows, 3, 650);
  assert.equal(next.length, 3);
  assert.deepEqual([next[2].time, next[2].open, next[2].close], [600, 2, 3]);
  assert.equal(rows[1].close, 2);
  assert.equal(readPullback(rows), null);
});
