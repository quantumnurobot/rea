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

import {
  TOOLS,
  GROUPS,
  fibExtLevels,
  lineAt,
  channelOffset,
  extendBoth,
  ruler,
  positionBox,
  snapToCandle,
  fmtDuration,
} from "../js/draw.js";

test("every grouped tool exists and every tool is in one group", () => {
  const seen = GROUPS.flatMap((g) => g.tools);
  for (const t of seen) assert.ok(TOOLS[t], t);
  assert.equal(new Set(seen).size, Object.keys(TOOLS).length);
});

test("fib extension projects the move from the pullback", () => {
  const l = fibExtLevels(100, 200, 150);
  assert.equal(l.find((x) => x.f === 1).price, 250);
  assert.ok(Math.abs(l.find((x) => x.f === 1.618).price - 311.8) < 1e-9);
});

test("channel offset puts the parallel line through the third point", () => {
  const a = { t: 0, p: 10 };
  const b = { t: 10, p: 20 };
  assert.equal(lineAt(a, b, 5), 15);
  assert.equal(channelOffset(a, b, { t: 5, p: 12 }), -3);
});

test("extended line spans the pane", () => {
  const [l, r] = extendBoth({ x: 10, y: 10 }, { x: 20, y: 20 }, 100);
  assert.deepEqual(l, { x: 0, y: 0 });
  assert.deepEqual(r, { x: 100, y: 100 });
});

test("ruler, position box, magnet and durations", () => {
  const r = ruler({ t: 0, p: 100 }, { t: 120, p: 110 }, [0, 60, 120]);
  assert.equal(r.pct, 10);
  assert.equal(r.bars, 2);
  const L = positionBox("long", { p: 100 }, { p: 120 });
  assert.equal(L.stop, 90);
  assert.equal(L.rr, 2);
  const S = positionBox("short", { p: 100 }, { p: 80 });
  assert.equal(S.stop, 110);
  assert.equal(positionBox("long", { p: 100 }, { p: 90 }).target, 110);
  assert.equal(snapToCandle({ open: 1, high: 5, low: 0.5, close: 4 }, 4.6), 5);
  assert.equal(fmtDuration(125), "2m 5s");
});
