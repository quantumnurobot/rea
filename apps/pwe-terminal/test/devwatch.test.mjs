import { test } from "node:test";
import assert from "node:assert/strict";
import { devActivity, isNewCoin } from "../js/devwatch.js";
import { lockLevel } from "../js/trail.js";

const now = Date.parse("2026-12-16T20:00:00Z");
const at = (min) => new Date(now - min * 60_000).toISOString();

test("dev buying when the dev bought recently and never sold", () => {
  const t = [
    { time: at(2), kind: "buy", wallet: "DEV" },
    { time: at(3), kind: "sell", wallet: "x" },
  ];
  assert.equal(devActivity(t, "dev", { now }).state, "buying");
});

test("dev selling wins over buys", () => {
  const t = [
    { time: at(1), kind: "buy", wallet: "dev" },
    { time: at(5), kind: "sell", wallet: "dev" },
  ];
  assert.equal(devActivity(t, "dev", { now }).state, "selling");
});

test("dev quiet outside the window, unknown without an address", () => {
  const t = [{ time: at(90), kind: "buy", wallet: "dev" }];
  assert.equal(devActivity(t, "dev", { now }).state, "quiet");
  assert.equal(devActivity(t, null, { now }).state, "unknown");
});

test("new coin = pool under 24 h old", () => {
  assert.equal(isNewCoin({ createdAt: at(60) }, now), true);
  assert.equal(isNewCoin({ createdAt: at(60 * 30) }, now), false);
  assert.equal(isNewCoin({}, now), false);
});

test("profit lock tightens as the peak climbs", () => {
  assert.equal(lockLevel(1, 1.03), 0);
  assert.equal(lockLevel(1, 1.06), 1.01);
  assert.ok(Math.abs(lockLevel(1, 1.2) - 1.104) < 1e-9); // 8% under 1.2
  assert.ok(Math.abs(lockLevel(1, 2) - 1.92) < 1e-9); // 4% under 2
  assert.ok(lockLevel(1, 1.6) >= 1.52 - 1e-9); // 5% under 1.6
});
