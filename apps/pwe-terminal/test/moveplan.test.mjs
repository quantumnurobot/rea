import assert from "node:assert/strict";
import { test } from "node:test";
import { movePlan, moveStart, stillOn } from "../js/moveplan.js";

const bar = (time, open, close) => ({
  time,
  open,
  close,
  high: Math.max(open, close) * 1.001,
  low: Math.min(open, close) * 0.999,
  volume: 1,
});
// Flat for a while, then up 3% a candle, like the coin in his screenshot.
function climb(flat = 20, up = 28, step = 2) {
  const rows = [];
  let px = 1;
  for (let i = 0; i < flat + up; i++) {
    const to = i < flat ? 1 + (i % 2 ? 0.004 : 0) : px * 1.03;
    rows.push(bar(1000 + i * step, px, to));
    px = to;
  }
  return rows;
}

test("the entry is where the move starts, not where the price is now", () => {
  const rows = climb();
  const p = movePlan(rows);
  assert.ok(rows.at(-1).close > 2);
  assert.ok(p.entry < 1.05, `entry ${p.entry}`);
  assert.ok(p.tp1 > p.entry && p.tp2 > p.tp1 && p.tp3 > p.tp2);
  assert.equal(p.hit, 3);
});

test("it is drawn as the move starts and never moves afterwards", () => {
  const rows = climb();
  const seen = new Set();
  let first = 0;
  for (let i = 1; i <= rows.length; i++) {
    const p = movePlan(rows.slice(0, i));
    if (!p) continue;
    first ||= i;
    seen.add([p.entry, p.tp1, p.tp2, p.tp3, p.stop].join());
  }
  assert.ok(first <= 22, `first drawn on candle ${first}`);
  assert.equal(seen.size, 1);
});

test("the move is over when half the rise is given back", () => {
  const rows = climb();
  let px = rows.at(-1).close;
  let t = rows.at(-1).time;
  const plan = movePlan(rows);
  for (let i = 0; i < 12; i++) {
    rows.push(bar((t += 2), px, px * 0.93));
    px *= 0.93;
  }
  assert.equal(moveStart(rows), null);
  assert.equal(stillOn(plan, rows), false);
});

test("a flat coin has no move", () => {
  assert.equal(moveStart(climb(60, 0)), null);
  assert.equal(moveStart([]), null);
});

test("a plan outlives the candles it was made on", () => {
  const rows = climb();
  const plan = movePlan(rows);
  assert.equal(stillOn(plan, rows.slice(-10)), true);
  assert.equal(plan.hit, 3);
  assert.equal(stillOn(null, rows), false);
});
