import { test } from "node:test";
import assert from "node:assert/strict";
import { scalpi, emaSeries } from "../js/scalpi.js";

const bar = (t, c, v = 100) => ({
  time: t,
  open: c,
  high: c * 1.01,
  low: c * 0.99,
  close: c,
  volume: v,
});

test("Scalpi Pro: needs 20 candles", () => {
  assert.equal(scalpi([bar(1, 1)]), null);
});

test("Scalpi Pro: a breakout above the opening range gives a long signal", () => {
  const rows = [];
  let t = 0;
  for (let i = 0; i < 30; i++) rows.push(bar(t++, 1 + (i % 2) * 0.01)); // range
  for (let i = 1; i <= 10; i++) rows.push(bar(t++, 1.02 + i * 0.02)); // break up
  const r = scalpi(rows);
  assert.ok(r.signals.some((s) => s.side === "buy"));
  assert.equal(r.now.side, "long");
  assert.match(r.now.text, /OR break↑/);
  assert.equal(r.vwap.length, rows.length);
});

test("Scalpi Pro: a breakdown gives a short signal", () => {
  const rows = [];
  let t = 0;
  for (let i = 0; i < 30; i++) rows.push(bar(t++, 1 + (i % 2) * 0.01));
  for (let i = 1; i <= 10; i++) rows.push(bar(t++, 1 - i * 0.02));
  const r = scalpi(rows);
  assert.ok(r.signals.some((s) => s.side === "sell"));
  assert.equal(r.now.side, "short");
});

test("emaSeries starts at the first value", () => {
  assert.deepEqual(emaSeries([2, 2, 2], 34), [2, 2, 2]);
});
