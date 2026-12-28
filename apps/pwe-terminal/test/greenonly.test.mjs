import test from "node:test";
import assert from "node:assert/strict";
import { firstRed, greenOnlyStrategy, lastHit } from "../js/greenonly.js";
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

test("a candle that turns green is bought", () => {
  const r = run([84, 84.5]);
  assert.equal(r.buy, true);
  assert.equal(r.plan.entry, 84);
});

test("the first candle that closes red after the hit sells", () => {
  const rows = candles([...slide, 84, 86, 85, 88]);
  const hit = lastHit(rows.slice(0, -2)).time;
  assert.equal(firstRed(rows, hit).close, 85);
  assert.equal(firstRed(rows.slice(0, -2), hit), null);
});

test("red never buys: no hit, a red candle after it, a red forming one", () => {
  assert.equal(run([75, 74]).buy, false);
  assert.equal(run([84, 80, 80.5]).buy, false);
  assert.equal(run([84, 83.9]).buy, false);
});

test("a pale green candle is no hit", () => {
  assert.equal(run([76.05, 76.06]).buy, false);
});

test("the hit isn't bought late, chased or twice", () => {
  assert.equal(run([84, 84.5, 85, 85.5]).buy, true);
  assert.equal(run([84, 84.5, 85, 85.5, 86]).buy, false);
  assert.equal(run([84, 92]).buy, false);
  const hit = run([84, 84.5]).plan.entryTime;
  assert.equal(run([84, 84.5], { boughtAt: hit }).buy, false);
  assert.equal(run([84, 84.5], { boughtAt: hit - 5 }).buy, true);
});

test("a hit is the first green after another candle", () => {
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
  assert.equal(ownerOf("Auto practice buy on Green Only Green"), "greenonly");
});
