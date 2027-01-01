import assert from "node:assert/strict";
import { test } from "node:test";
import { fillPlaces, joined, withPrice } from "../js/splitview.js";

test("the main coin and open trades come first, then the list", () => {
  assert.deepEqual(
    fillPlaces({ n: 4, must: ["m", "t"], rest: ["a", "b", "c"] }),
    ["m", "t", "a", "b"],
  );
  assert.deepEqual(fillPlaces({ n: 4, must: ["m"], rest: [] }), [
    "m",
    "",
    "",
    "",
  ]);
});

test("coins keep their places when Auto moves on or the list changes", () => {
  const shown = ["m", "t", "a", "b"];
  // Auto now looks at x: only the last free place follows it.
  const next = fillPlaces({
    n: 4,
    shown,
    must: ["x", "t"],
    rest: ["c", "b", "a", "m"],
  });
  assert.deepEqual(next, ["m", "t", "a", "x"]);
  assert.deepEqual(
    fillPlaces({ n: 4, shown: next, must: ["y", "t"], rest: ["m", "a", "x"] }),
    ["m", "t", "a", "y"],
  );
  // a left the lists.
  assert.deepEqual(
    fillPlaces({ n: 4, shown, must: ["m", "t"], rest: ["c", "b"] }),
    ["m", "t", "c", "b"],
  );
});

test("a chosen coin is never replaced or shown twice", () => {
  assert.deepEqual(
    fillPlaces({
      n: 2,
      pins: ["", "p"],
      shown: ["p", "a"],
      must: ["m", "t"],
      rest: ["a", "p"],
    }),
    ["m", "p"],
  );
  assert.deepEqual(
    fillPlaces({ n: 2, pins: ["p", "q"], must: ["m"], rest: [] }),
    ["p", "q"],
  );
});

test("the latest price goes into the newest candle, or starts one", () => {
  const rows = [{ time: 60, open: 1, high: 2, low: 1, close: 2, volume: 5 }];
  assert.deepEqual(withPrice(rows, 3, 60, 90_000), [
    { time: 60, open: 1, high: 3, low: 1, close: 3, volume: 5 },
  ]);
  assert.deepEqual(withPrice(rows, 1.5, 60, 130_000)[1], {
    time: 120,
    open: 2,
    high: 2,
    low: 1.5,
    close: 1.5,
    volume: 0,
  });
  assert.equal(withPrice(rows, 50, 60, 90_000), rows, "a broken price");
  assert.equal(withPrice([], 1, 60, 90_000)[0].time, 60, "no candles read yet");
  assert.deepEqual(withPrice([], undefined, 60), []);
});

test("a one-trade candle is drawn from the price before it", () => {
  const flat = (time, p) => ({ time, open: p, high: p, low: p, close: p });
  assert.deepEqual(joined([flat(1, 2), flat(2, 3), flat(3, 1)]).slice(1), [
    { time: 2, open: 2, high: 3, low: 2, close: 3 },
    { time: 3, open: 3, high: 3, low: 1, close: 1 },
  ]);
});
