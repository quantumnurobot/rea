import { test } from "node:test";
import assert from "node:assert/strict";
import { birdMomentum, redness } from "../js/bird.js";

const rowsFrom = (closes) =>
  closes.map((c, i) => ({
    time: i,
    open: c,
    high: c * 1.01,
    low: c * 0.99,
    close: c,
  }));

test("bird turns green on strong momentum and red on weakness", () => {
  const up = birdMomentum(
    rowsFrom(Array.from({ length: 20 }, (_, i) => 100 + i * 2)),
  );
  assert.ok(up.m > 0.2);
  assert.match(up.label, /strong/);
  assert.equal(redness(up.m), 0);
  const down = birdMomentum(
    rowsFrom(Array.from({ length: 20 }, (_, i) => 200 - i * 3)),
  );
  assert.ok(down.m < -0.2);
  assert.match(down.label, /weakness/);
  assert.equal(redness(down.m), 1);
  assert.equal(redness(0), 0.5); // in between: half and half, a smooth blend
  // rising fast, then stalling: still up but fading
  const fade = birdMomentum(
    rowsFrom([
      ...Array.from({ length: 14 }, (_, i) => 100 + i * 4),
      152,
      153,
      153.5,
      154,
      154.2,
      154.3,
    ]),
  );
  assert.match(fade.label, /fading|building|cooling/);
  assert.equal(birdMomentum(rowsFrom([1, 2, 3])), null);
  assert.ok(birdMomentum(rowsFrom([1, 2, 3, 4, 5, 6, 7])).m > 0); // works on young coins too
});
