import { test } from "node:test";
import assert from "node:assert/strict";
import { makeScale, progress } from "../js/qgauge.js";

test("scale puts higher prices nearer the top", () => {
  const y = makeScale([90, 100, 130], 20, 120);
  assert.ok(y(130) < y(100));
  assert.ok(y(90) > y(100));
  assert.ok(y(130) >= 20 && y(90) <= 120);
});

test("progress toward the next target, or toward the stop", () => {
  const t = [110, 120, 130];
  assert.deepEqual(progress({ px: 105, entry: 100, stop: 90, targets: t }), {
    to: "TP1",
    f: 0.5,
  });
  assert.equal(
    progress({ px: 115, entry: 100, stop: 90, targets: t }).to,
    "TP2",
  );
  assert.deepEqual(progress({ px: 95, entry: 100, stop: 90, targets: t }), {
    to: "stop",
    f: -0.5,
  });
  assert.equal(
    progress({ px: 140, entry: 100, stop: 90, targets: t }).to,
    "beyond targets",
  );
  assert.equal(progress({ px: 100, entry: null, targets: t }), null);
});
