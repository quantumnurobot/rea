import { test } from "node:test";
import assert from "node:assert/strict";
import { fibPlan, inZone } from "../js/fib.js";

const rows = [];
for (let i = 0; i < 40; i++) {
  const p = i < 20 ? 1 + i * 0.05 : 1.95 - (i - 20) * 0.02;
  rows.push({ time: i, open: p, close: p, high: p + 0.01, low: p - 0.01 });
}

test("fib levels from the last swing", () => {
  const f = fibPlan(rows);
  assert.ok(Math.abs(f.low - 0.99) < 1e-9);
  assert.ok(Math.abs(f.high - 1.96) < 1e-9);
  const half = f.levels.find((l) => l.k === 0.5).price;
  assert.ok(Math.abs(half - 1.475) < 1e-9);
  assert.ok(f.tps[0] === f.high && f.tps[2] > f.tps[1]);
  assert.ok(f.stop < f.zone[0]);
  assert.equal(inZone(f, 1.4), true);
  assert.equal(inZone(f, 1.9), false);
});

test("no plan without a climb", () => {
  assert.equal(fibPlan(rows.slice(0, 4)), null);
});
