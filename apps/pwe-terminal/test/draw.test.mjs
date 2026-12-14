import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fibLevels,
  timeAt,
  logicalOf,
  extendTo,
  distToSegment,
} from "../js/draw.js";

test("fib levels run from the end point (0) back to the start (1)", () => {
  const l = fibLevels(100, 200);
  assert.equal(l[0].price, 200);
  assert.equal(l.at(-1).price, 100);
  assert.equal(l.find((x) => x.f === 0.5).price, 150);
  assert.ok(Math.abs(l.find((x) => x.f === 0.618).price - 138.2) < 1e-9);
});

test("timeAt and logicalOf are inverses, also past the last bar", () => {
  const times = [1000, 1060, 1120, 1180];
  for (const L of [-2, 0, 1.5, 3, 7.25]) {
    const t = timeAt(times, L);
    assert.ok(Math.abs(logicalOf(times, t) - L) < 1e-9, `L=${L}`);
  }
  assert.equal(timeAt(times, 5), 1300);
});

test("ray extends to the edge; distance to a segment", () => {
  assert.deepEqual(extendTo({ x: 0, y: 0 }, { x: 10, y: 5 }, 100), {
    x: 100,
    y: 50,
  });
  assert.equal(
    distToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 }),
    3,
  );
  assert.equal(
    distToSegment({ x: 15, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }),
    5,
  );
});
