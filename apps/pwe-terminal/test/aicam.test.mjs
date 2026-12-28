import test from "node:test";
import assert from "node:assert/strict";
import { checkRead, digits, scoreCalls, scoreOf, shotOf } from "../js/aicam.js";

const rows = (closes) =>
  closes.map((c, i) => ({ time: i, open: c, high: c, low: c, close: c }));

test("a picture needs enough candles for the EMA, and shows the newest 60", () => {
  assert.equal(shotOf(rows(Array(33).fill(1))), null);
  const up = shotOf(rows(Array.from({ length: 100 }, (_, i) => 1 + i)));
  assert.equal(up.bars.length, 60);
  assert.equal(up.line.length, 60);
  assert.equal(up.price, 100);
  assert.equal(up.ema, "above");
  // One-price candles are drawn from the close before them.
  assert.equal(up.bars.at(-1).open, 99);
  assert.equal(up.bars.at(-1).low, 99);
  const down = shotOf(rows(Array.from({ length: 50 }, (_, i) => 100 - i)));
  assert.equal(down.ema, "below");
});

test("prices are written in plain digits", () => {
  assert.equal(digits(0.0000020216), "0.000002022");
  assert.equal(digits(1.2346), "1.235");
  assert.equal(digits(61234.5), "61235");
});

test("a misread price or EMA side is caught", () => {
  const shot = { price: 2e-6, ema: "above" };
  assert.deepEqual(checkRead({ price: 2.03e-6, ema: "above" }, shot), []);
  assert.deepEqual(checkRead({ price: 2e-5, ema: "below" }, shot), [
    "price",
    "EMA side",
  ]);
});

test("a call is scored a minute later, on its own coin only", () => {
  const c = { at: 0, pool: "A", price: 2, call: "buy", change: null };
  assert.equal(scoreCalls([c], "A", 3, 59_000), false);
  assert.equal(scoreCalls([c], "B", 3, 61_000), false);
  assert.equal(scoreCalls([c], "A", 3, 120_000), false, "too late");
  assert.equal(scoreCalls([c], "A", 3, 61_000), true);
  assert.equal(c.change, 50);
  assert.equal(scoreCalls([c], "A", 9, 62_000), false, "scored once");
  const wait = { call: "wait", change: 10 };
  const open = { call: "buy", change: null };
  assert.deepEqual(scoreOf([c, wait, open]), { buys: 1, up: 1 });
});
