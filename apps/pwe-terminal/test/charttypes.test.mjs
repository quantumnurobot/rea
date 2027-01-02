import { test } from "node:test";
import assert from "node:assert/strict";
import {
  heikinAshi,
  renko,
  brickSize,
  quantumFlashes,
} from "../js/charttypes.js";

const c = (time, close, open = close) => ({
  time,
  open,
  high: Math.max(open, close) * 1.01,
  low: Math.min(open, close) * 0.99,
  close,
  volume: 1,
});

test("Heikin Ashi averages each candle and chains the opens", () => {
  const ha = heikinAshi([c(1, 10, 8), c(2, 12, 10)]);
  assert.equal(ha[0].open, 9);
  assert.equal(ha[1].open, (ha[0].open + ha[0].close) / 2);
  assert.ok(ha[1].high >= ha[1].open && ha[1].low <= ha[1].close);
});

test("Renko prints a brick per full move and needs two bricks to reverse", () => {
  const rows = [c(1, 100), c(2, 103.5), c(3, 102), c(4, 101.5), c(5, 99)];
  const b = renko(rows, 1);
  // 100 -> 103.5: three up bricks; 101.5 is not a 2-brick reversal from 103; 99 is.
  assert.deepEqual(
    b.map((x) => [x.up, x.open, x.close]),
    [
      [true, 100, 101],
      [true, 101, 102],
      [true, 102, 103],
      [false, 102, 101],
      [false, 101, 100],
      [false, 100, 99],
    ],
  );
  const times = b.map((x) => x.time);
  assert.ok(
    times.every((t, i) => !i || t > times[i - 1]),
    "times increase",
  );
  assert.equal(b[3].src, 5);
});

test("brick size uses a percent or falls back to ATR", () => {
  const rows = [c(1, 100), c(2, 101), c(3, 102)];
  assert.equal(brickSize(rows, 1), 1.02);
  assert.ok(brickSize(rows, 0) > 0);
});

test("Quantum flash fires on a confirmed Renko reversal", () => {
  const closes = [100, 97, 94, 91, 88, 90, 93, 96, 99];
  const rows = closes.map((x, i) => c(i + 1, x, i ? closes[i - 1] : x));
  const ev = quantumFlashes(rows, 3);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].side, "buy");
});

test("renkoTrend steps with whole bricks and flips colour on reversals", async () => {
  const { renkoTrend } = await import("../js/charttypes.js");
  const closes = [100, 101, 104, 107, 108, 103, 99, 97];
  const rows = closes.map((c, i) => ({
    time: i + 1,
    open: c,
    high: c,
    low: c,
    close: c,
  }));
  const t = renkoTrend(rows, 3);
  assert.deepEqual(
    t.map((q) => q.value),
    [103, 106, 106, 106, 100, 97],
  );
  assert.deepEqual(
    t.map((q) => q.up),
    [true, true, true, true, false, false],
  );
});
