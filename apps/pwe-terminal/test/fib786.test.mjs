import { test } from "node:test";
import assert from "node:assert/strict";
import { fibPlan, touch786 } from "../js/fib.js";

const c = (time, o, h, l, cl) => ({
  time,
  open: o,
  high: h,
  low: l,
  close: cl,
});
// Climb 1 → 2, pull back to ~1.214 (the 0.786 level), then a green candle.
const base = [
  c(1, 1, 1.01, 1, 1.01),
  c(2, 1.01, 1.3, 1.0, 1.3),
  c(3, 1.3, 1.6, 1.3, 1.6),
  c(4, 1.6, 2, 1.6, 1.95),
  c(5, 1.95, 1.96, 1.6, 1.62),
  c(6, 1.62, 1.63, 1.4, 1.42),
];

test("0.786 touch then a green candle = ready", () => {
  const rows = [
    ...base,
    c(7, 1.42, 1.43, 1.215, 1.22),
    c(8, 1.22, 1.26, 1.22, 1.25),
  ];
  const t = touch786(rows, fibPlan(rows));
  assert.ok(Math.abs(t.level - 1.214) < 1e-9);
  assert.equal(t.touched, true);
  assert.equal(t.ready, true);
});

test("no touch, or a break under 0.886, is not ready", () => {
  const shallow = [...base, c(7, 1.42, 1.5, 1.4, 1.48)];
  assert.equal(touch786(shallow, fibPlan(shallow)).ready, false);
  const deep = [
    ...base,
    c(7, 1.42, 1.43, 1.1, 1.12),
    c(8, 1.12, 1.25, 1.12, 1.24),
  ];
  assert.equal(touch786(deep, fibPlan(deep)).ready, false);
});
