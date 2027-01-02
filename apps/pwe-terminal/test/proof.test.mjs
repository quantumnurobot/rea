import test from "node:test";
import assert from "node:assert/strict";
import {
  EXTRA_COST_PCT,
  NEED,
  evidence,
  mathOf,
  proofOf,
  rangeOf,
  returnsOf,
  scienceOf,
} from "../js/proof.js";
import * as safety from "../js/safety.js";
import { costOf, COST_PCT } from "../js/planorder.js";
import { estimateQuote } from "../js/sim.js";

const T0 = Date.parse("2026-12-30T00:00:00Z");
const trade = (pct, i, more = {}) => ({
  token: `c${i}`,
  costUsd: 100,
  pnlUsd: pct,
  closedAt: new Date(T0 + i * 60_000).toISOString(),
  open: false,
  side: "long",
  entryWhy: "Auto practice buy on signal",
  preset: "elliott",
  presetLabel: "Elliott",
  rules: 2,
  ...more,
});
const rets = (list) => list.map((pct, i) => ({ coin: `c${i}`, at: i, pct }));
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);

test("a 66% win rate still loses when the losses are bigger", () => {
  const m = mathOf(rets([10, 10, -30]));
  near(m.avg, -10 / 3);
  near(m.winRate, 2 / 3);
  near(m.needWinRate, 0.75);
});

test("costs practice leaves out can turn a win into a loss", () => {
  const [r] = returnsOf([trade(1, 0)]);
  near(r.pct, 1 - EXTRA_COST_PCT);
  assert.equal(mathOf([r]).wins, 0);
  near(EXTRA_COST_PCT, 1.4);
});

test("only Auto's own buys under today's fill rules are evidence", () => {
  const e = evidence(
    [
      trade(5, 0),
      trade(5, 1, { rules: null }),
      trade(5, 2, { entryWhy: "✋ Manual buy" }),
      trade(5, 3, { side: "short" }),
      trade(5, 4, { open: true }),
      trade(5, 5, { entryWhy: "Voice practice buy" }),
    ],
    { rules: 2 },
  );
  assert.equal(e.list.length, 1);
  assert.equal(e.old, 1);
});

test("verdicts: early, losing, luck, one lucky coin, passed", () => {
  const many = (n, f) => rets(Array.from({ length: n }, (_, i) => f(i)));
  assert.equal(scienceOf(many(NEED.start - 1, () => 5)).key, "early");
  assert.equal(scienceOf(many(300, (i) => (i % 3 ? -10 : 5))).key, "losing");
  assert.equal(scienceOf(many(60, (i) => (i % 2 ? 10 : -9.5))).key, "unproven");
  // Every trade loses 2% but three made 1,000%.
  const lucky = scienceOf(many(300, (i) => (i % 100 ? -2 : 1000)));
  assert.notEqual(lucky.key, "passed");
  assert.ok(lucky.noBest < 0);
  assert.equal(scienceOf(many(60, (i) => (i % 4 ? 8 : -5))).key, "promising");
  assert.equal(scienceOf(many(240, (i) => (i % 4 ? 8 : -5))).key, "passed");
});

test("ten trades on one coin count as one coin, and the range is stable", () => {
  const spread = rets(Array.from({ length: 100 }, (_, i) => (i % 2 ? 9 : -8)));
  const bunched = spread.map((r, i) => ({
    ...r,
    coin: `x${Math.floor(i / 20) * 2 + (i % 2)}`,
  }));
  const a = rangeOf(spread);
  const b = rangeOf(bunched);
  assert.ok(b.hi - b.lo > a.hi - a.lo);
  assert.deepEqual(rangeOf(spread), a);
  assert.ok(rangeOf(spread, { tests: 10 }).lo < a.lo);
});

test("simulated trades never prove anything", () => {
  const list = Array.from({ length: 300 }, (_, i) => trade(20, i));
  assert.equal(proofOf(list, { rules: 2 }).verdict, "passed");
  assert.equal(proofOf(list, { rules: 2, sim: true }).verdict, "sim");
  assert.equal(proofOf([], { rules: 2 }).math.avg, null);
});

test("the day's limit counts closed trades and open losses, not open gains", () => {
  const now = Date.parse("2026-12-30T12:00:00");
  const at = (d) => new Date(now - d * 86_400_000).toISOString();
  const day = (rows, open) =>
    safety.dayState({
      rows,
      open,
      startUsd: 5000,
      cfg: safety.readSafety(null),
      now,
    });
  const rows = [
    { closedAt: at(0), pnlUsd: -400 },
    { closedAt: at(0), pnlUsd: 50 },
    { closedAt: at(1), pnlUsd: -900 },
  ];
  assert.deepEqual(day(rows, [900]), { lost: 350, limit: 500, over: false });
  assert.equal(day(rows, [-150]).over, true);
});

test("the largest buy moves the price exactly as much as allowed", () => {
  const usd = safety.maxBuyUsd(100_000, 2);
  near(safety.impactOf(usd, 100_000), 2);
  near(usd, 1020.408, 0.001);
  assert.equal(safety.maxBuyUsd(0, 2), null);
  // Bought in a real x*y=k pool of $50,000 a side: the same number.
  const got = (50_000 * usd) / (50_000 + usd);
  near(1 - got / usd, 0.02);
});

test("a real practice fill pays the full price move, the simulator as before", () => {
  const q = (real) =>
    estimateQuote({
      side: "buy",
      priceUsd: 1,
      liquidity: 20_000,
      nativeUsd: 100,
      amountIn: 10n ** 19n, // $1,000
      real,
    }).impactPct;
  near(q(true), (1000 / 11_000) * 100);
  near(q(false), 5);
  near(costOf(1000, 20_000, { real: true }), COST_PCT + 1.4 * q(true));
});

test("saved settings that aren't on the list fall back", () => {
  assert.deepEqual(
    safety.readSafety({ on: false, dayPct: 90, impactPct: "5" }),
    { on: false, dayPct: 10, impactPct: 5 },
  );
});
