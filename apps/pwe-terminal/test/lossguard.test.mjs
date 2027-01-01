import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LOSS_GUARD,
  guardCfg,
  inGrace,
  poolTooSmall,
  roundTripPct,
  tripTooCostly,
} from "../js/lossguard.js";

test("tiny and unknown pools are left alone", () => {
  assert.ok(poolTooSmall(3200, "MMM").includes("$3.2K"));
  assert.ok(poolTooSmall(undefined, "X").includes("unknown"));
  assert.equal(poolTooSmall(12_000, "X"), "");
  assert.equal(poolTooSmall(100, "X", { minPoolUsd: 0 }), "");
});

test("a costly round trip is skipped", () => {
  assert.equal(Math.round(roundTripPct(1e9, 0.9e9)), 10);
  assert.ok(tripTooCostly(10, "X").includes("10.0%"));
  assert.equal(tripTooCostly(4.5, "X"), "");
  assert.equal(tripTooCostly(null, "X"), "");
  assert.equal(roundTripPct(0, 5), null);
});

test("Green Only holds through its first 30 seconds", () => {
  assert.equal(inGrace(1000, 20_000), true);
  assert.equal(inGrace(1000, 32_000), false);
  assert.equal(inGrace(1000, 2000, { graceS: 0 }), false);
});

test("saved settings keep to the choices", () => {
  assert.deepEqual(guardCfg({}), { ...LOSS_GUARD });
  assert.equal(guardCfg({ minPoolUsd: 20_000 }).minPoolUsd, 20_000);
  assert.equal(guardCfg({ graceS: 7 }).graceS, 30);
});
