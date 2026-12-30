import assert from "node:assert/strict";
import { test } from "node:test";
import {
  extendedTarget,
  looserTrail,
  risingWell,
  targetLock,
} from "../js/guardrail.js";
import { lockFloor } from "../js/trail.js";

const candles = (closes) =>
  closes.slice(1).map((close, i) => ({
    time: i,
    open: closes[i],
    close,
    high: Math.max(closes[i], close) * 1.002,
    low: Math.min(closes[i], close) * 0.998,
  }));
const up = Array.from({ length: 20 }, (_, i) => 1.02 ** i);

test("TP4 sits past TP3, and only on a rising set of targets", () => {
  const tp4 = extendedTarget(1, [1.06, 1.1, 1.16]);
  assert.ok(Math.abs(tp4 - 1.26) < 1e-9);
  assert.equal(extendedTarget(1, [0.9, 1.1, 1.2]), null);
  assert.equal(extendedTarget(1, [1.1, 1.1, 1.2]), null);
  assert.equal(extendedTarget(1, []), null);
});

test("momentum counts only while closed candles keep rising", () => {
  assert.equal(risingWell(candles(up)), true);
  assert.equal(risingWell(candles([...up, up.at(-1) * 0.99])), false);
  assert.equal(risingWell(candles(up.toReversed())), false);
  assert.equal(risingWell(candles(up.slice(0, 5))), false);
  assert.equal(risingWell([]), false);
});

test("the looser stop hangs further back, inside the limits", () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
  near(looserTrail({ level: 1.4, peak: 1.5 }), 1.34);
  near(looserTrail({ level: 1.4, peak: 1.5, floor: 1.38 }), 1.38); // a limit
  near(looserTrail({ level: 1.4, peak: 1.5, floor: 1.45 }), 1.4); // never tighter
  near(looserTrail({ level: 1.25, peak: 1.5 }), 1.2); // 20% under the top
  near(looserTrail({ level: 1.15, peak: 1.5 }), 1.15); // already further back
  assert.equal(looserTrail({ level: 0, peak: 1.5 }), 0);
});

test("a target that was reached locks the stop under it", () => {
  const s = { entry: 1, tps: [1.06, 1.1, 1.16], evenUp: 1.012 };
  assert.equal(targetLock({ ...s, hit: 0 }), 0);
  assert.equal(targetLock({ ...s, hit: 1 }), 1.012);
  assert.equal(targetLock({ ...s, hit: 2 }), 1.06);
  assert.equal(targetLock({ ...s, hit: 3 }), 1.1);
});

test("the profit lock's floor holds whatever the trail does", () => {
  assert.equal(lockFloor(1, 1.02), 0);
  assert.equal(lockFloor(1, 1.06), 1.01);
  assert.equal(lockFloor(1, 1.6), 1.3);
});
