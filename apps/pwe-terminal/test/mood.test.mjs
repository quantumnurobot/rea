import { test } from "node:test";
import assert from "node:assert/strict";
import * as mood from "../js/mood.js";

const now = Date.parse("2026-12-14T17:00:00Z");
const pool = (m5, h1, buys, sells, ageH = 2) => ({
  pool: `p${Math.random()}`,
  change: { m5, h1, h6: h1 },
  txns: { h1: { buys, sells } },
  volume: { h1: 2000, h24: 24000 },
  createdAt: new Date(now - ageH * 3600_000).toISOString(),
});

test("hot screener reads hot, cold screener reads cold", () => {
  const hot = mood.features(
    [
      pool(5, 20, 300, 100),
      pool(3, 10, 200, 80),
      pool(8, 40, 500, 100),
      pool(-1, 5, 100, 90),
    ],
    now,
  );
  const cold = mood.features(
    [
      pool(-5, -20, 50, 300),
      pool(-3, -10, 80, 200),
      pool(-8, -40, 40, 500),
      pool(1, -5, 90, 100),
    ],
    now,
  );
  assert.equal(mood.regime(mood.moodScore(hot.f)).key, "hot");
  assert.equal(mood.regime(mood.moodScore(cold.f)).key, "cold");
  assert.equal(mood.features([pool(1, 1, 1, 1)], now), null, "too few coins");
});

test("Hermes raises weights that were present in wins and lowers them in losses", () => {
  const f = {
    breadth5: 1,
    breadth1h: -1,
    buyPress: 0,
    volMom: null,
    survival: 0.5,
  };
  const w1 = mood.hermesLearn(mood.START_WEIGHTS, f, +40);
  assert.ok(
    w1.breadth5 > 1 && w1.breadth1h < 1 && w1.buyPress === 1 && w1.volMom === 1,
  );
  const w2 = mood.hermesLearn(mood.START_WEIGHTS, f, -40);
  assert.ok(w2.breadth5 < 1 && w2.breadth1h > 1);
});

test("Auto advice only ever sizes down, and pauses only in gate mode", () => {
  assert.deepEqual(
    [
      mood.moodAdvice(60, "size").factor,
      mood.moodAdvice(-10, "size").factor,
      mood.moodAdvice(-50, "size").pause,
    ],
    [1, 0.6, false],
  );
  assert.equal(mood.moodAdvice(-50, "gate").pause, true);
  assert.equal(mood.moodAdvice(-50, "off").factor, 1);
  assert.equal(mood.hubDay(Date.parse("2026-12-15T05:00:00Z")), "2026-12-14");
});
