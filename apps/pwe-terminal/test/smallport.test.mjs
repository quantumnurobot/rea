import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SMALL_PORT,
  sizeByCap,
  ladderBps,
  ladderPrices,
  smallPortStrategy,
} from "../js/smallport.js";
import { factsFromGoPlus } from "../js/rugguard.js";

const c = (time, open, close) => ({
  time,
  open,
  close,
  high: Math.max(open, close) * 1.002,
  low: Math.min(open, close) * 0.998,
});
const path = (closes) =>
  closes.map((v, i) => c(i + 1, i ? closes[i - 1] : v, v));
const quiet = [1, 1.01, 1, 1.01, 1, 1.01, 1, 1.01, 1];
const spike = [1.08, 1.16, 1.24, 1.3];
const safe = { pass: true, fails: [], topHolder: 3 };
const run = (closes, extra = {}) =>
  smallPortStrategy({ rows: path(closes), mc: 60_000, safety: safe, ...extra });

test("size follows the market cap", () => {
  assert.equal(sizeByCap(30_000).mult, 0.25);
  assert.equal(sizeByCap(30_000, { hot: true }).mult, 0.5);
  assert.equal(sizeByCap(10_000, { hot: true }).mult, 0.25);
  assert.equal(sizeByCap(50_000).mult, 0.5);
  assert.equal(sizeByCap(100_000).mult, 1);
  assert.equal(sizeByCap(null).mult, 0.25);
});

test("each step sells 15% of the original and 25% is left riding", () => {
  let held = 1_000_000n;
  SMALL_PORT.rungs.forEach((_, n) => {
    const sold = (held * ladderBps(n)) / 10_000n;
    assert.ok(Math.abs(Number(sold) - 150_000) < 200, `step ${n}: ${sold}`);
    held -= sold;
  });
  assert.ok(Math.abs(Number(held) - 250_000) < 500);
  assert.equal(ladderPrices(2)[0], 2.4);
});

test("quiet, spike, dip, green candle = BUY", () => {
  const r = run([...quiet, ...spike, 1.2, 1.14, 1.16]);
  assert.equal(r.buy, true, JSON.stringify(r.steps));
  assert.ok(r.plan.stop < r.plan.entry && r.plan.entry < r.plan.tp1);
});

test("never buys the top, a falling dip, or a spike fully given back", () => {
  assert.equal(run([...quiet, ...spike]).buy, false);
  assert.equal(run([...quiet, ...spike, 1.2, 1.14]).buy, false);
  assert.equal(run([...quiet, ...spike, 1.1, 1.02, 1.04]).phase, "skip");
});

test("a dip that already bounced back near the top is not chased", () => {
  assert.equal(run([...quiet, ...spike, 1.14, 1.2, 1.29]).buy, false);
});

test("a wild stretch before the spike is not a setup", () => {
  const r = run([1.3, 1.05, 1.25, 1, 1.28, 1, ...spike, 1.2, 1.14, 1.16]);
  assert.equal(r.buy, false);
});

test("small caps, whales and unsafe coins are skipped; unknowns wait", () => {
  const dip = [...quiet, ...spike, 1.2, 1.14, 1.16];
  assert.equal(run(dip, { mc: 15_000 }).phase, "skip");
  assert.equal(run(dip, { safety: { ...safe, topHolder: 12 } }).phase, "skip");
  assert.equal(
    run(dip, { safety: { pass: false, fails: ["honeypot"] } }).phase,
    "skip",
  );
  assert.equal(run(dip, { mc: null }).buy, false);
  assert.equal(run(dip, { safety: null }).buy, false);
  // Holder share missing from the data is shown, not blocking.
  assert.equal(run(dip, { safety: { pass: true } }).buy, true);
});

test("too few candles doesn't throw", () => {
  assert.equal(smallPortStrategy({ rows: [] }).buy, false);
});

test("biggest wallet ignores burns, contracts (pools) and locks", () => {
  const h = (address, percent, x = {}) => ({ address, percent, ...x });
  const f = factsFromGoPlus({
    holders: [
      h("0x000000000000000000000000000000000000dEaD", "0.5"),
      h("0xpool", "0.3", { is_contract: 1 }),
      h("0xlock", "0.15", { is_locked: 1 }),
      h("0xw", "0.04"),
    ],
  });
  assert.equal(f.topHolder, 4);
  assert.equal(factsFromGoPlus({}).topHolder, null);
});
