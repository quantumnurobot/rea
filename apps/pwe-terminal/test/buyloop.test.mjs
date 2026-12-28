import test from "node:test";
import assert from "node:assert/strict";
import {
  RULES,
  START_USD,
  SYMBOLS,
  Round,
  ingredients,
  replay,
} from "../js/buyloop.js";

const ROUND_S = 900;

test("a round buys all the way through its 15 minutes", () => {
  for (const seed of [1, 22, 333, 4444]) {
    const r = replay(seed, ROUND_S);
    assert.ok(r.done);
    assert.equal(r.open.size, 0, "everything is sold at the end");
    assert.equal(r.closed.length, r.buys.length);
    const at = [0, ...r.buys.map((b) => b.at), ROUND_S];
    const gap = Math.max(...at.slice(1).map((t, i) => t - at[i]));
    assert.ok(gap <= 240, `longest wait between buys: ${gap}s`);
    assert.equal(new Set(r.buys.map((b) => b.symbol)).size, SYMBOLS.length);
    assert.ok(
      r.closed.some((c) => c.pnl < 0),
      "good signs don't mean every buy wins",
    );
  }
});

test("every sign but momentum stays positive, and a buy needs all nine", () => {
  // The longest round: an hour must not wear the signs down either.
  const r = new Round(7, 3600);
  while (!r.done) {
    const events = r.step();
    for (const c of r.coins) {
      const now = ingredients(c, r.t);
      for (const q of now.list)
        if (q.key !== "momentum")
          assert.ok(q.ok, `${c.symbol} ${q.key} at ${r.t}s: ${q.value}`);
    }
    for (const e of events.filter((q) => q.type === "buy")) {
      const c = r.coins.find((q) => q.symbol === e.trade.symbol);
      assert.ok(ingredients(c, r.t).list.every((q) => q.ok));
    }
  }
});

test("the money adds up", () => {
  const r = replay(5, 400);
  const s = r.summary();
  const open = [...r.open.values()];
  const held = open.reduce((a, o) => a + r.worth(o, r.priceOf(o.symbol)), 0);
  assert.ok(Math.abs(r.cash + held - s.equity) < 1e-6);
  assert.ok(Math.abs(s.equity - START_USD - s.pnl) < 1e-6);
  // Selling at once at the same price loses the fees and price impact.
  const b = open[0] || r.buys[0];
  assert.ok(r.worth(b, b.entry) < b.usd * 0.985);
});

test("a reload picks the same round up at the same second", () => {
  const a = replay(99, 500);
  const b = replay(99, 500);
  assert.deepEqual(a.buys, b.buys);
  assert.deepEqual(a.bars("PWE3D"), b.bars("PWE3D"));
  while (!b.done) b.step();
  assert.deepEqual(b.buys, replay(99, ROUND_S).buys);
});

test("candles have no gaps and hold their open and close", () => {
  const rows = replay(3, 300).bars("PWEVVUE");
  rows.forEach((k, i) => {
    assert.ok(k.low <= Math.min(k.open, k.close));
    assert.ok(k.high >= Math.max(k.open, k.close));
    if (i) assert.equal(k.time - rows[i - 1].time, 5);
  });
});

test("30 and 60 minute rounds buy to the end too", () => {
  for (const len of [1800, 3600]) {
    const r = replay(12, len, len);
    assert.ok(r.done);
    assert.equal(r.open.size, 0);
    assert.ok(r.buys.at(-1).at > len - 300);
    assert.ok(r.cash > 0);
  }
});

test("only offered coins are bought, and a dropped one is still sold", () => {
  const one = replay(8, ROUND_S, ROUND_S, [[0, ["PWELOCK"]]]);
  assert.ok(one.buys.length >= 2, `${one.buys.length} buys of one coin`);
  assert.ok(one.buys.every((b) => b.symbol === "PWELOCK"));

  const r = new Round(8);
  while (!r.open.size) r.step();
  const [held] = r.open.keys();
  const from = r.t;
  r.offer(["PWE3D", "SAI"].filter((q) => q !== held));
  while (!r.done) r.step();
  assert.equal(r.open.size, 0);
  for (const b of r.buys.filter((q) => q.at > from))
    assert.ok(r.offered.includes(b.symbol));
  // The change of coins is part of what a reload replays.
  assert.deepEqual(replay(8, ROUND_S, ROUND_S, r.offers).buys, r.buys);
});

test("the trailing stop sells 20% under the highest price", () => {
  const trails = replay(5, ROUND_S).closed.filter(
    (c) => c.why === "trailing stop",
  );
  assert.ok(trails.length > 5);
  assert.equal(RULES.trailPct, 20);
  for (const c of trails) {
    const under = (1 - c.exit / c.peak) * 100;
    assert.ok(under >= 20 && under < 23, `${under.toFixed(1)}% under`);
  }
});
