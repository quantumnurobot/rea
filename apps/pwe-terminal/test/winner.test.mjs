import test from "node:test";
import assert from "node:assert/strict";
import { SNIPE_WHY } from "../js/agents.js";
import { EXTRA_COST_PCT } from "../js/proof.js";
import {
  MIN_TRADES,
  addTrades,
  named,
  readTally,
  standings,
  winnerOf,
} from "../js/winner.js";

const T0 = Date.parse("2026-12-30T00:00:00Z");
const trade = (i, pct, more = {}) => ({
  token: `c${i}`,
  side: "long",
  open: false,
  costUsd: 50,
  pnlUsd: pct / 2,
  closedAt: new Date(T0 + i * 1000).toISOString(),
  entryWhy: "Auto practice buy on signal",
  preset: "elliott",
  presetLabel: "🌊 Elliott Wave",
  rules: 2,
  ...more,
});
const many = (n, pct, more, from = 0) =>
  Array.from({ length: n }, (_, i) => trade(from + i, pct, more));
const sim = { rules: 2, sim: true };
const agents = { preset: "agents", presetLabel: "🎯" };

test("the best average gain wears the flag, not the most trades", () => {
  const k = addTrades(
    null,
    [...many(100, 5), ...many(30, 20, agents, 100)],
    sim,
  );
  const w = winnerOf(k);
  assert.equal(w.key, "agents");
  assert.equal(w.avg, 20);
  assert.equal(w.n, 30);
  assert.equal(w.usd, 300);
  assert.equal(standings(k).length, 2);
});

test("no flag before enough trades, or when nothing is ahead", () => {
  assert.equal(winnerOf(null), null);
  assert.equal(winnerOf(addTrades(null, many(MIN_TRADES - 1, 90), sim)), null);
  assert.equal(winnerOf(addTrades(null, many(50, -1), sim)), null);
});

test("a trade counts once, and stays when the journal drops it", () => {
  const list = many(40, 10);
  const a = addTrades(null, list, sim);
  assert.equal(addTrades(a, list, sim), a); // nothing new: nothing to save
  const b = addTrades(a, many(5, 10, {}, 40), sim); // the rest was reset
  assert.equal(winnerOf(b).n, 45);
});

test("a partly sold trade waits until it is closed", () => {
  const a = addTrades(null, [...many(3, 1), trade(9, 5, { open: true })], sim);
  assert.equal(a.by.elliott.n, 3);
  const b = addTrades(a, [trade(12, 5)], sim);
  assert.equal(b.by.elliott.n, 4);
});

test("left out: by hand, shorts, old fills and no strategy", () => {
  const k = addTrades(
    null,
    [
      trade(1, 9, { entryWhy: "✋ Manual buy" }),
      trade(2, 9, { side: "short" }),
      trade(3, 9, { rules: null }),
      trade(4, 9, { preset: null }),
    ],
    sim,
  );
  assert.deepEqual(k.by, {});
});

test("real prices pay the costs practice leaves out", () => {
  const k = addTrades(null, many(30, 1), { rules: 2, sim: false });
  assert.ok(Math.abs(standings(k)[0].avg - (1 - EXTRA_COST_PCT)) < 1e-9);
  assert.equal(winnerOf(k), null);
});

test("Begin's snipes without a saved strategy are known by their reason", () => {
  const row = { preset: null, entryWhy: `${SNIPE_WHY} PWE3D: fresh` };
  assert.equal(named(row).preset, "agents");
  const other = { preset: null, entryWhy: "Auto · dip" };
  assert.equal(named(other), other);
});

test("a broken save starts empty", () => {
  assert.deepEqual(readTally("x"), { sim: null, real: null });
  assert.deepEqual(readTally({ sim: { upto: 1 } }), { sim: null, real: null });
});
