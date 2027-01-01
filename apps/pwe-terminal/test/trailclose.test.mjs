import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TRAIL_CLOSE,
  TRAIL_LABEL,
  trailCfg,
  trailExit,
  trailLevel,
} from "../js/trailclose.js";

test("the stop waits until the trade has been up 30%", () => {
  assert.equal(trailLevel({ entry: 100, peak: 129 }), 0);
  assert.equal(trailLevel({ entry: 100, peak: 130 }), 104);
  assert.equal(trailExit({ entry: 100, peak: 129, px: 50 }), "");
});

test("it sells when the price falls 20% from the best price", () => {
  assert.equal(trailExit({ entry: 100, peak: 200, px: 161 }), "");
  const why = trailExit({ entry: 100, peak: 200, px: 160 });
  assert.ok(why.startsWith(TRAIL_LABEL));
  assert.match(why, /\+100% high/);
  assert.match(why, /\+60%/);
});

test("saved settings keep to the offered choices", () => {
  assert.deepEqual(trailCfg(), TRAIL_CLOSE);
  assert.deepEqual(trailCfg({ armPct: 50, trailPct: "15" }), { armPct: 50, trailPct: 15 });
  assert.deepEqual(trailCfg({ armPct: 33, trailPct: 99 }), TRAIL_CLOSE);
});

test("other settings move the stop", () => {
  const cfg = { armPct: 10, trailPct: 10 };
  assert.ok(Math.abs(trailLevel({ entry: 100, peak: 110 }, cfg) - 99) < 1e-9);
  assert.ok(trailExit({ entry: 100, peak: 110, px: 99 }, cfg));
});
