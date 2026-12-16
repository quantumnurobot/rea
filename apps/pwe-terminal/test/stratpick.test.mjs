import test from "node:test";
import assert from "node:assert/strict";
import { pickStrategy } from "../js/stratpick.js";

const K = ["hummingbird", "elliott", "breakout", "custom"];

test("tests the strategy with the fewest trades first", () => {
  const r = pickStrategy(
    [
      { preset: "hummingbird", count: 6, avgR: -0.5 },
      { preset: "elliott", count: 2, avgR: 1 },
    ],
    K,
  );
  assert.equal(r.key, "breakout");
  assert.equal(r.mode, "testing");
  // The one in use keeps going until it has its trades.
  const k = pickStrategy([{ preset: "elliott", count: 2 }], K, {
    current: "elliott",
  });
  assert.equal(k.key, "elliott");
});

test("then picks the best average R", () => {
  const r = pickStrategy(
    K.map((k, i) => ({
      preset: k,
      count: 5 + i,
      avgR: [0.1, -0.2, 0.4, 0.3][i],
    })),
    K,
  );
  assert.equal(r.key, "breakout");
  assert.equal(r.mode, "best");
  assert.match(r.why, /\+0\.40R over 7/);
});
