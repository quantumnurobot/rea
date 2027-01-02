import test from "node:test";
import assert from "node:assert/strict";
import { SHARES } from "../js/planorder.js";
import {
  LIMITS,
  SELL_PARTS,
  entryCheck,
  smartPlan,
  swingOf,
  toMinutes,
} from "../js/smartplan.js";

// 90 one-minute candles around `at(i)`, each `swing` wide.
const candles = (at, swing = 0.02) =>
  Array.from({ length: 90 }, (_, i) => {
    const c = at(i);
    return {
      time: i * 60,
      open: c,
      close: c,
      high: c * (1 + swing / 2),
      low: c * (1 - swing / 2),
    };
  });

test("a calm coin may be bought", () => {
  const c = entryCheck(candles(() => 1));
  assert.deepEqual([c.ok, c.known], [true, true]);
});

test("a coin that already ran is left alone", () => {
  const hour = entryCheck(candles((i) => (i < 40 ? 1 : 1.3)));
  assert.equal(hour.ok, false);
  assert.match(hour.why, /\+30% in the last hour/);
  const quarter = entryCheck(candles((i) => (i < 80 ? 1.2 : 1.32)));
  assert.match(quarter.why, /\+10% in the last 15 minutes/);
});

test("too quiet and too wild are both left alone", () => {
  assert.match(entryCheck(candles(() => 1, 0.002)).why, /quiet/);
  assert.match(entryCheck(candles(() => 1, 0.1)).why, /wild/);
});

test("with too little history it says nothing and blocks nothing", () => {
  const c = entryCheck(candles(() => 1).slice(-LIMITS.minRows + 1));
  assert.deepEqual([c.ok, c.known], [true, false]);
  assert.equal(entryCheck(null).ok, true);
});

test("seconds candles become minutes; longer candles can't", () => {
  const secs = Array.from({ length: 120 }, (_, i) => ({
    time: i * 2,
    open: 1,
    high: 1 + i,
    low: 1,
    close: 1,
  }));
  const m = toMinutes(secs);
  assert.deepEqual(
    m.map((r) => [r.time, r.high]),
    [
      [0, 30],
      [60, 60],
      [120, 90],
      [180, 120],
    ],
  );
  assert.equal(
    toMinutes(candles(() => 1).map((r) => ({ ...r, time: r.time * 5 }))),
    null,
  );
});

test("targets and stop come from the coin's own swings", () => {
  const minutes = candles(() => 1, 0.04);
  assert.ok(Math.abs(swingOf(minutes) - 0.06) < 1e-9);
  const p = smartPlan({ entry: 1, minutes, capPct: 15 });
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
  near(p.tp1, 1.09);
  near(p.tp2, 1.15);
  near(p.tp3, 1.24);
  near(p.stop, 0.88);
  assert.equal(p.check.ok, true);
});

test("the stop never risks more than the targets bring in", () => {
  const p = smartPlan({ entry: 1, minutes: candles(() => 1, 0.02) });
  assert.ok(p.check.reward >= 1 - 1e-9);
});

test("the sell parts add up to the shares, and to the whole position", () => {
  let left = 1000n;
  const sold = SELL_PARTS.map((n) => {
    const part = left / n;
    left -= part;
    return Number(part) / 1000;
  });
  assert.deepEqual(sold, SHARES);
  assert.equal(left, 0n);
});

test("a 40% stop lets wilder coins in, and says which stop it judged", async () => {
  const { limitsFor, LIMITS, entryCheck } = await import("../js/smartplan.js");
  assert.equal(limitsFor(40).maxSwing, 0.2);
  assert.equal(limitsFor(0), LIMITS);
  // Calm then a steady 10% swing per candle: too wild for the old 8%, fine for 40%.
  const rows = [];
  for (let i = 0; i < 40; i++) {
    const c = 1 + (i % 2 ? 0.05 : -0.05) * 0.5;
    rows.push({
      time: i * 60,
      open: c,
      high: c * 1.035,
      low: c * 0.965,
      close: c,
    });
  }
  const old = entryCheck(rows);
  const wide = entryCheck(rows, limitsFor(40));
  assert.equal(old.why, "swings too wild for a stop loss");
  assert.ok(wide.ok || !wide.why.includes("too wild"));
  const tight = entryCheck(rows, limitsFor(5));
  assert.equal(tight.why, "swings too wild for a 5% stop loss");
});
