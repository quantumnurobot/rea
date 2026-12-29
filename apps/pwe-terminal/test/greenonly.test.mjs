import test from "node:test";
import assert from "node:assert/strict";
import { firstRed, greenOnlyStrategy, lastHit } from "../js/greenonly.js";
import { GREEN, shadeColors } from "../js/shades.js";
import { ownerOf } from "../js/autostrat.js";

// Candles through these closes, each opening at the last close.
function candles(closes) {
  return closes.slice(1).map((close, i) => {
    const open = closes[i];
    return {
      time: i + 1,
      open,
      close,
      high: Math.max(open, close) * 1.001,
      low: Math.min(open, close) * 0.999,
    };
  });
}
// A slide of 24 red candles, then `more`; the last candle is still forming.
const slide = Array.from({ length: 25 }, (_, i) => 100 - i);
const run = (more, o) =>
  greenOnlyStrategy({ rows: candles([...slide, ...more]), ...o });

test("a candle that turns up is bought while it still forms", () => {
  const r = run([76.05]);
  assert.equal(r.buy, true);
  assert.equal(r.plan.entry, 76.05);
  assert.equal(r.plan.entryTime, 25);
});

test("that first candle is a white one: the palest shade", () => {
  const rows = candles([...slide, 76.05]);
  assert.equal(shadeColors(rows).at(-1).color, GREEN[0]);
});

test("the first candle that closes red sells, the bought one included", () => {
  const rows = candles([...slide, 84, 86, 85, 88]);
  assert.equal(firstRed(rows, 25).close, 85);
  assert.equal(firstRed(rows.slice(0, -2), 25), null);
  const back = candles([...slide, 75.5, 75.8]);
  assert.equal(firstRed(back, 25).time, 25);
});

test("red never buys: a slide, a red candle after the hit", () => {
  assert.equal(run([75]).buy, false);
  assert.equal(run([84, 80]).buy, false);
  assert.equal(run([84, 83.9]).buy, false);
});

test("the hit isn't bought late, chased or twice", () => {
  assert.equal(run([84, 84.5, 85]).buy, true);
  assert.equal(run([84, 84.5, 85, 85.5]).buy, false);
  assert.equal(run([84, 92]).buy, false);
  assert.equal(run([84, 84.5], { boughtAt: 25 }).buy, false);
  assert.equal(run([84, 84.5], { boughtAt: 20 }).buy, true);
});

test("a hit is the first up candle after a red one", () => {
  const rows = candles([...slide, 84, 86, 88]);
  assert.equal(lastHit(rows).price, 84);
  assert.equal(lastHit(candles(slide)), null);
});

test("flat candles and short charts don't buy", () => {
  assert.equal(run([76, 76, 76]).buy, false);
  assert.equal(greenOnlyStrategy({ rows: candles([1, 2, 3]) }).phase, "scout");
  assert.equal(greenOnlyStrategy().buy, false);
});

test("its Auto buys belong to it", () => {
  assert.equal(
    ownerOf("Auto practice buy on Green Only White candle"),
    "greenonly",
  );
});
