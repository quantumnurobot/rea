import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GIVE,
  addPrice,
  credible,
  holdStop,
  greenAt,
  redAt,
  shadePick,
  aboveEmas,
  abovePoc,
  entryNow,
  minuteEntry,
  moveNeeded,
  moved,
  reached,
} from "../js/holdgain.js";
import { momentumSeries, shadeLevel } from "../js/shades.js";

const trade = { entry: 100, tps: [150, 200, 250], tp4: 344 };

test("targets are counted from the best price, not the price now", () => {
  assert.equal(reached(149, trade.tps, trade.tp4), 0);
  assert.equal(reached(150, trade.tps, trade.tp4), 1);
  assert.equal(reached(260, trade.tps, trade.tp4), 3);
  assert.equal(reached(400, trade.tps, trade.tp4), 4);
  assert.equal(reached(400, trade.tps, null), 3);
});

test("no hold before target 1, then the stop tightens with every target", () => {
  assert.equal(holdStop({ ...trade, peak: 149 }), 0);
  const kept = [150, 200, 250, 344, 570].map(
    (peak) => (holdStop({ ...trade, peak }) - 100) / (peak - 100),
  );
  assert.deepEqual(
    kept.map((k) => +k.toFixed(2)),
    [0.6, 0.7, 0.8, 0.88, 0.88],
  );
  assert.ok(GIVE.every((g, i) => !i || g < GIVE[i - 1]));
});

test("the stop only ever rises, and never under the target locks", () => {
  let last = 0;
  for (let peak = 100; peak < 700; peak += 1) {
    const s = holdStop({ ...trade, peak, evenUp: 1.03 });
    assert.ok(s >= last, `at ${peak}`);
    assert.ok(s < peak);
    last = s;
  }
  assert.ok(holdStop({ ...trade, peak: 151, evenUp: 1.03 }) >= 103);
  assert.ok(holdStop({ ...trade, peak: 201 }) >= 150);
  // One target only: it locks break even and trails.
  assert.ok(
    Math.abs(holdStop({ entry: 100, tps: [110], peak: 111 }) - 106.6) < 1e-9,
  );
});

const path = (moves) => {
  let px = 100;
  return moves.map((d, i) => {
    const open = px;
    px += d;
    return {
      time: i * 5,
      open,
      close: px,
      high: Math.max(open, px),
      low: Math.min(open, px),
    };
  });
};

test("the color step is shade 3 of 7 or deeper, on the last candle", () => {
  const up = path(Array(10).fill(3));
  assert.equal(greenAt(up), true);
  assert.equal(redAt(up), false);
  // One small red candle in a climb is pale: no sale.
  assert.equal(redAt(path([...Array(10).fill(3), -1])), false);
  assert.equal(redAt(path([...Array(6).fill(3), -4, -4, -4, -4])), true);
  assert.equal(greenAt(up.slice(0, 3)), false, "too few candles");
  assert.equal(greenAt([]), false);
});

test("prices become candles, quiet spells don't", () => {
  const rows = [];
  addPrice(rows, 100, 1);
  addPrice(rows, 102, 1.2);
  addPrice(rows, 104, 0.9);
  assert.deepEqual(rows, [
    { time: 100, open: 1, high: 1.2, low: 0.9, close: 0.9 },
  ]);
  addPrice(rows, 106, 0.9); // nothing changed
  addPrice(rows, 111, 1.1);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[1], {
    time: 110,
    open: 0.9,
    high: 1.1,
    low: 0.9,
    close: 1.1,
  });
  for (let i = 0; i < 100; i++) addPrice(rows, 200 + i * 5, 1 + i / 100);
  assert.equal(rows.length, 40);
  addPrice(rows, 9999, NaN);
  assert.equal(rows.length, 40);
});

test("a coin has to move three times the costs within five minutes", () => {
  const row = (time, low, high) => ({
    time,
    low,
    high,
    open: low,
    close: high,
  });
  assert.equal(moved([]), 0);
  assert.ok(
    Math.abs(moved([row(0, 100, 105), row(60, 104, 110)]) - 0.1) < 1e-9,
  );
  // The big move is over five minutes old.
  assert.ok(moved([row(0, 50, 100), row(400, 100, 101)]) < 0.02);
  assert.equal(moveNeeded(2), 0.09);
  // The trade's own push on the price is added once.
  assert.ok(Math.abs(moveNeeded(5) - 0.11) < 1e-9);
});

test("a longer hold needs a price over the buy and buyers", () => {
  const ok = { entry: 100, px: 110, flow: { buys: 6, sells: 4 } };
  assert.equal(credible(ok).ok, true);
  assert.match(credible({ ...ok, px: 99 }).why, /under the buy/);
  assert.match(credible({ ...ok, flow: null }).why, /hardly anyone/);
  assert.match(credible({ ...ok, flow: { buys: 4, sells: 6 } }).why, /sellers/);
  assert.equal(credible({ ...ok, warning: "bot-like posts on X" }).ok, false);
});

test("the buy: a closed green candle of the shade, at 1 a white one at once", () => {
  const bar = (time, open, close) => ({
    time,
    open,
    close,
    high: Math.max(open, close),
    low: Math.min(open, close),
  });
  const up = [0, 1, 2, 3, 4, 5].map((t) => bar(t, 100 + t * 4, 104 + t * 4));
  const next = bar(6, 124, 124.1); // forming
  assert.equal(entryNow([...up, next]), true);
  assert.equal(
    entryNow([...up, bar(8, 124, 124.1), bar(9, 124.1, 124.2)]),
    true,
  );
  // Over ten seconds ago, or the price fell back under it.
  const flat = Array.from({ length: 15 }, (_, k) => bar(20 + k, 124, 124.001));
  assert.equal(entryNow([...up, ...flat]), false);
  assert.equal(entryNow([...up, bar(6, 124, 100), bar(7, 100, 80)]), false);
  // Shade 1: the first up candle after red ones buys while it is forming.
  const down = [0, 1, 2, 3, 4, 5].map((t) => bar(t, 124 - t * 4, 120 - t * 4));
  const white = [...down, bar(6, 100, 101)];
  assert.equal(entryNow([...down, bar(6, 100, 99)], 1), false);
  assert.equal(entryNow(white, 1), true);
  assert.equal(entryNow(white, 2), false, "white is not green 2/7");
  // It stays an entry for the next look, until a deep red candle.
  assert.equal(entryNow([...white, bar(7, 101, 101.2)], 1), true);
  const fell = [...white, bar(7, 101, 90), bar(8, 90, 90)];
  assert.equal(entryNow(fell, 1), false);
  assert.equal(entryNow([], 1), false);
});

test("each shade buys from its own number on", () => {
  // Steps that add up to 2/7 and 3/7 of a straight climb (momentumSeries).
  const at = (level) => {
    for (let last = 0.02; last < 3; last += 0.02) {
      const rows = path([1, -1, 1, -1, 1, -1, 1, -1, last]);
      const l = shadeLevel(true, momentumSeries(rows).at(-1));
      if (l === level) return rows;
    }
    throw new Error(`no candle of level ${level}`);
  };
  for (const level of [1, 2, 3])
    for (const shade of [1, 2, 3, 4])
      assert.equal(greenAt(at(level), shade), level + 1 >= shade);
  assert.equal(shadePick(5, 2), 5);
  for (const bad of [0, 8, 2.5, "3", null]) assert.equal(shadePick(bad, 2), 2);
});

test("above EMA 20 and 50: the last closed candle, over both, 12 candles", () => {
  const forming = { time: 999, open: 1, high: 1, low: 1, close: 1 };
  const up = path(Array(14).fill(1));
  assert.equal(
    aboveEmas([...up, forming]),
    true,
    "the forming one is not read",
  );
  assert.equal(aboveEmas(up.slice(0, 12)), false, "11 closed candles");
  assert.equal(aboveEmas(up.slice(0, 13)), true);
  assert.equal(aboveEmas([...path(Array(14).fill(-1)), forming]), false);
  // A long fall and a small bounce: over EMA 20, still under EMA 50.
  const bounce = path([...Array(60).fill(-0.5), ...Array(12).fill(0.5)]);
  assert.equal(aboveEmas([...bounce, forming]), false);
  assert.equal(aboveEmas([]), false);
});

test("above the point of control: over the most traded price", () => {
  const forming = { time: 999, open: 1, high: 1, low: 1, close: 1 };
  const at = (close, volume) => ({
    open: close,
    high: close * 1.001,
    low: close * 0.999,
    close,
    volume,
  });
  const low = Array(12).fill(at(1, 100));
  assert.equal(abovePoc([...low, at(2, 5), forming]), true);
  // Most of it was traded higher up: a bounce below that price doesn't count.
  const high = Array(12).fill(at(3, 100));
  assert.equal(abovePoc([...high, at(1, 5), at(2, 5), forming]), false);
  // Few candles but nearly all the volume at 3.
  assert.equal(abovePoc([...low, at(3, 9000), at(2, 5), forming]), false);
  // No volumes: the price with the most candles.
  const bare = [...low, at(3, 0), at(2, 0)].map((r) => ({ ...r, volume: 0 }));
  assert.equal(abovePoc([...bare, forming]), true);
  assert.equal(abovePoc([...low.slice(2), at(2, 5), forming]), false, "11");
  assert.equal(abovePoc([]), false);
});

test("the entry rules on closed one-minute candles, each with its switch", () => {
  const up = path([...Array(20).fill(-0.5), ...Array(20).fill(1)]);
  assert.equal(minuteEntry(up, {}), "");
  const down = path([...Array(20).fill(1), ...Array(20).fill(-1)]);
  assert.match(minuteEntry(down, {}), /green candle of 1\/7/);
  assert.match(minuteEntry(down, { shade: 0 }), /EMA 20 and EMA 50/);
  assert.match(minuteEntry(down, { shade: 0, emas: false }), /the POC/);
  assert.equal(minuteEntry(down, { shade: 0, emas: false, poc: false }), "");
  assert.notEqual(minuteEntry([], {}), "");
});

test("the EMA close check can read EMA 10 and 20", async () => {
  const { aboveEmas, emaLensOf, emaWaitText } =
    await import("../js/holdgain.js");
  // A slow climb, a dip under the long line, then a close back over the short ones.
  const rows = [];
  for (let i = 0; i < 60; i++) rows.push({ close: 100 - i * 0.5 });
  for (let i = 0; i < 6; i++) rows.push({ close: 70 + i * 2 });
  rows.push({ close: 82 }); // forming
  assert.equal(aboveEmas(rows, emaLensOf("10/20")), true);
  assert.equal(aboveEmas(rows, emaLensOf("20/50")), false);
  assert.deepEqual(emaLensOf("nope"), [10, 20]);
  assert.equal(
    emaWaitText([10, 20]),
    "waiting for a close above EMA 10 and EMA 20",
  );
});
