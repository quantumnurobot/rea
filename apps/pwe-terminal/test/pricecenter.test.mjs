import assert from "node:assert/strict";
import { test } from "node:test";
import { centerOnPrice, newestTrade, viewWithRoom } from "../js/pricecenter.js";
import { placeFakes } from "../js/fakecheck.js";

const info = (minValue, maxValue, margins) => ({
  priceRange: { minValue, maxValue },
  ...(margins ? { margins } : {}),
});

test("the price is the middle and the whole range stays in view", () => {
  for (const price of [2, 5, 9, 12]) {
    const { minValue, maxValue } = centerOnPrice(info(2, 10), price).priceRange;
    assert.equal((minValue + maxValue) / 2, price);
    assert.ok(minValue <= 2 && maxValue >= 10);
  }
});

test("marks above or below the candles don't move the middle", () => {
  const out = centerOnPrice(info(2, 10, { above: 30, below: 5 }), 6);
  assert.deepEqual(out.margins, { above: 30, below: 30 });
});

test("a flat chart still gets some height", () => {
  const { minValue, maxValue } = centerOnPrice(info(4, 4), 4).priceRange;
  assert.ok(minValue < 4 && maxValue > 4);
});

test("no candles or no price: left as it is", () => {
  assert.equal(centerOnPrice(null, 3), null);
  const i = info(1, 2);
  assert.equal(centerOnPrice(i, undefined), i);
});

test("the newest trade runs from its first buy to its last sell", () => {
  const at = (s) => new Date(s * 1000).toISOString();
  const t = [
    { side: "sell", time: at(70) },
    { side: "buy", time: at(10) },
    { side: "sell", time: at(20) },
    { side: "buy", time: at(50) },
    { side: "buy", time: at(55) },
    { side: "sell", time: at(60) },
  ];
  assert.deepEqual(newestTrade(t), { from: 50, to: 70 });
  assert.deepEqual(newestTrade(t.slice(1, 5)), { from: 50, to: null });
  assert.equal(newestTrade([]), null);
});

test("the trade fills the chart between the room on each side", () => {
  const { from, to } = viewWithRoom(100, 200, 1000, 250, 90);
  const x = (i) => ((i - from) / (to - from)) * 1000;
  assert.ok(Math.abs(x(100) - 250) < 1e-6);
  assert.ok(Math.abs(x(200) - 910) < 1e-6);
  assert.deepEqual(viewWithRoom(5, 9, 0, 250, 90), { from: 1, to: 13 });
});

test("a FAKE box stays off the ENTRY BUY mark", () => {
  const spot = { x: 200, y: 300, up: 290, w: 120, h: 48 };
  const area = { width: 800, height: 600 };
  const keep = [{ left: 160, top: 296, w: 80, h: 54 }];
  assert.equal(placeFakes([spot], area)[0].top, 326);
  assert.equal(placeFakes([spot], { ...area, keep })[0].top, 364);
});
