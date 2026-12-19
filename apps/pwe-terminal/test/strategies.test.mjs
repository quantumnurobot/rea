import { test } from "node:test";
import assert from "node:assert/strict";
import { elliottWave, atrBreakout, STRATEGIES } from "../js/strategies.js";

const c = (t, o, h, l, cl, v = 100) => ({
  time: t,
  open: o,
  high: h,
  low: l,
  close: cl,
  volume: v,
});

test("Elliott: wave 1, wave 2 into the 50-78.6% zone, then wave 3 turn = buy", () => {
  const rows = [];
  let t = 0;
  for (let i = 0; i < 5; i++) rows.push(c(t++, 1, 1.02, 0.98, 1)); // base, low 0.98
  for (let i = 1; i <= 10; i++)
    rows.push(
      c(t++, 1 + (i - 1) * 0.1, 1 + i * 0.1, 0.99 + (i - 1) * 0.1, 1 + i * 0.1),
    ); // up to 2.0
  // wave 2 down to ~1.40 (about 58% of the 0.98 → 2.0 move)
  for (const px of [1.9, 1.75, 1.6, 1.45])
    rows.push(c(t++, px + 0.05, px + 0.06, px - 0.05, px));
  let r = elliottWave({ rows });
  assert.equal(r.phase, "hover-zone");
  assert.equal(r.buy, false);
  assert.ok(Math.abs(r.plan.stop - (2 - 1.02 * 0.786)) < 1e-9);
  rows.push(c(t++, 1.45, 1.6, 1.44, 1.58)); // green close above the last high
  r = elliottWave({ rows });
  assert.equal(r.buy, true);
  assert.equal(r.title, "🌊 Wave 3: BUY");
  assert.equal(r.plan.tp2, 2);
  assert.equal(r.plan.trailPct, 20);
  // wave numbers 0, 1, 2, 3 for the chart
  assert.deepEqual(
    r.plan.waves.map((w) => w.n),
    ["0", "1", "2", "3"],
  );
  assert.equal(r.plan.waves[1].price, 2);
  // weak scorecard -> review instead of buy
  assert.equal(elliottWave({ rows, score: 30 }).phase, "review");
  // falling below the start of wave 1 -> skip
  rows.push(c(t++, 1.5, 1.5, 0.9, 0.95));
  assert.equal(elliottWave({ rows }).phase, "skip");
});

test("ATR breakout: close above the 20-candle high with expanding ATR = buy", () => {
  const rows = [];
  let t = 0;
  for (let i = 0; i < 30; i++) rows.push(c(t++, 1, 1.01, 0.99, 1, 100));
  for (let i = 0; i < 4; i++) rows.push(c(t++, 1, 1.03, 0.97, 1, 100)); // swings grow, still in range? high 1.03
  let r = atrBreakout({ rows });
  assert.equal(r.buy, false);
  rows.push(c(t++, 1, 1.12, 0.99, 1.1, 300));
  r = atrBreakout({ rows });
  assert.equal(r.buy, true);
  assert.ok(r.plan.stop < r.plan.entry && r.plan.tp3 > r.plan.tp2);
  // longer timeframes disagree -> wait
  assert.equal(
    atrBreakout({ rows, mtf: { agree: "down", up: 0, total: 4 } }).buy,
    false,
  );
});

test("every strategy has a label and buy label", () => {
  for (const s of Object.values(STRATEGIES)) assert.ok(s.label && s.buyLabel);
});

test("Elliott wave-1 mode: BUY close to point 0, SELL at the end of wave 1", () => {
  const rows = [];
  let t = 0;
  // decline from 2.0 to a low of 1.0 (point 0)
  for (const px of [2, 1.8, 1.6, 1.4, 1.2, 1.05])
    rows.push(c(t++, px + 0.05, px + 0.06, px - 0.04, px));
  rows.push(c(t++, 1.05, 1.06, 1.0, 1.02)); // point 0 (low 1.0)
  rows.push(c(t++, 1.02, 1.03, 1.01, 1.01)); // small red-ish candle
  let r = elliottWave({ rows, mode: "w1" });
  assert.equal(r.phase, "hover-zone");
  assert.equal(r.buy, false);
  rows.push(c(t++, 1.01, 1.05, 1.01, 1.04)); // green close above last high, +4% from 0
  r = elliottWave({ rows, mode: "w1" });
  assert.equal(r.buy, true);
  assert.equal(r.buyLabel, "Wave 1");
  assert.ok(r.plan.stop < 1.0);
  assert.equal(r.plan.waves[0].n, "0");
  // wave 1 pushes to 1.20, then a red candle closes under the last low
  for (const px of [1.08, 1.13, 1.18])
    rows.push(c(t++, px - 0.04, px + 0.02, px - 0.05, px));
  r = elliottWave({ rows, mode: "w1" });
  assert.equal(r.sell, null);
  assert.equal(r.title, "⏫ Riding wave 1");
  rows.push(c(t++, 1.18, 1.19, 1.08, 1.1)); // red, closes under 1.13 low
  r = elliottWave({ rows, mode: "w1" });
  assert.ok(r.sell);
  assert.equal(r.sell.label, "🌊 END OF WAVE 1 · SELL");
  assert.equal(r.buy, false);
  assert.equal(r.plan.waves[1].n, "1");
  // far above 0 without a fresh low: no buy
  assert.equal(elliottWave({ rows: rows.slice(0, 4), mode: "w1" }).buy, false);
});
