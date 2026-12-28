import test from "node:test";
import assert from "node:assert/strict";
import { replay } from "../js/buyloop.js";
import { countWaves } from "../js/wavecount.js";

// Candles along straight legs through these prices, five candles a leg.
const path = (...px) => {
  const at = [px[0]];
  for (let k = 1; k < px.length; k++)
    for (let j = 1; j <= 5; j++)
      at.push(px[k - 1] + ((px[k] - px[k - 1]) * j) / 5);
  return at.map((close, i) => {
    const open = i ? at[i - 1] : close;
    return {
      time: i * 5,
      open,
      close,
      high: Math.max(open, close),
      low: Math.min(open, close),
    };
  });
};
const names = (...px) => countWaves(path(...px)).map((w) => w.n);

test("a full count runs 0 to 5, then starts again at the next low", () => {
  const list = countWaves(path(100, 140, 120, 200, 170, 230, 160, 200, 180));
  assert.deepEqual(
    list.map((w) => [w.n, w.price]),
    [
      [0, 100],
      [1, 140],
      [2, 120],
      [3, 200],
      [4, 170],
      [5, 230],
      [0, 160],
      [1, 200],
    ],
  );
  assert.ok(list.every((w) => w.low === (w.n % 2 === 0)));
});

test("a broken rule starts the count again", () => {
  // Wave 2 falls under 0.
  assert.deepEqual(names(100, 140, 90, 130, 110), [0, 1, 0, 1]);
  // Wave 3 doesn't get above 1.
  assert.deepEqual(names(100, 140, 120, 135, 110, 130), [0, 1, 2, null, 0]);
  // Wave 4 falls back into wave 1.
  assert.deepEqual(
    names(100, 140, 120, 170, 130, 180, 160),
    [0, 1, 2, 3, 0, 1],
  );
  // Wave 3 would be the shortest.
  assert.deepEqual(names(100, 160, 130, 180, 165, 260, 230), [
    0,
    1,
    2,
    3,
    4,
    null,
  ]);
});

test("a number never moves or changes once it is shown", () => {
  let before = [];
  for (let t = 0; t <= 600; t += 5) {
    const now = countWaves(replay(4, t).bars("PWE3D"));
    assert.deepEqual(now.slice(0, before.length), before, `at ${t}s`);
    before = now;
  }
  assert.ok(before.length > 5);
});

test("nothing to count", () => {
  assert.deepEqual(countWaves([]), []);
  assert.deepEqual(names(100, 101, 100), []);
});
