import { test } from "node:test";
import assert from "node:assert/strict";
import { CHART_WIN, coinMessage, windowFeatures } from "../js/chartwin.js";

test("off outside the chart window", () => {
  assert.equal(CHART_WIN, false);
});

test("a coin crosses as plain data", () => {
  const m = coinMessage(
    { pool: "P1", token: { symbol: "X" }, fn: () => 1 },
    "solana",
  );
  assert.equal(m.type, "coin");
  assert.equal(m.chain, "solana");
  assert.equal(m.pool.pool, "P1");
  assert.equal(m.pool.fn, undefined);
  assert.equal(coinMessage(null, "solana"), null);
});

test("the window fits the screen", () => {
  const f = windowFeatures(
    { availWidth: 1920, availHeight: 1040 },
    { screenX: 0, screenY: 0 },
  );
  assert.equal(f, "popup,width=1600,height=1000,left=40,top=40");
  assert.ok(
    windowFeatures({ availWidth: 700, availHeight: 500 }, {}).includes(
      "width=800",
    ),
  );
});
