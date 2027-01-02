// 🧪 The ten simulation wallets and the PWE-coins-only simulator session.
import assert from "node:assert/strict";
import { test } from "node:test";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
let now = Date.parse("2026-12-24T16:00:00Z");
Date.now = () => now;

const sim = await import("../js/sim.js");
const paper = await import("../js/paper.js");
const sw = await import("../js/simwallets.js");

// The same coins and fills on every run.
function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const make = (opts = {}) =>
  sw.createWallets({
    sim,
    paper,
    rand: seeded(5),
    withBook(key, start, fn) {
      paper.useBook(key, start);
      try {
        return fn();
      } finally {
        paper.useBook("pwe.paper.main");
      }
    },
    ...opts,
  });
function session(seed) {
  for (const k of [...mem.keys()]) if (k.startsWith("pwe.paper")) mem.delete(k);
  Math.random = seeded(seed);
  sim.setPweOnly(true);
}

test("PWE coins only: the nine simulated PWE coins, 6 minutes apart, no others", async () => {
  session(1);
  assert.equal(sim.info().only, true);
  assert.equal(sim.info().count, 9);
  const launches = sim.pweLaunches().map((c) => c.launch);
  assert.equal(launches.length, 9);
  for (let i = 1; i < 9; i++) assert.equal(launches[i] - launches[i - 1], 360);
  now += 60 * 60_000;
  const pools = await sim.newPools();
  assert.ok(pools.length > 0 && pools.every((p) => p.pweSim));
  sim.setPweOnly(false);
  assert.equal(sim.info().only, false);
  assert.ok(sim.info().count > 9, "the other simulated coins are back");
});

test("at least ten wallets, each its own $1,000 book and trade size", () => {
  assert.ok(sw.WALLETS.length >= 10);
  const n = sw.WALLETS.length;
  assert.equal(new Set(sw.WALLETS.map((w) => w.usd)).size, n);
  assert.equal(new Set(sw.WALLETS.map((w) => sw.bookKey(w.id))).size, n);
  assert.ok(sw.isWallet("simw1") && !sw.isWallet("pakwone"));
  assert.ok(sw.isWalletKey(sw.bookKey("simw10")));
  assert.ok(!sw.isWalletKey("pwe.paper.sim.solana.pakwone"));
});

test("the wallets trade a whole round side by side, by Begin's rules", async () => {
  session(2);
  const w = make();
  const coins = new Set(sim.pweLaunches().map((c) => c.token));
  const born = new Map(sim.pweLaunches().map((c) => [c.token, c.launch]));
  for (let i = 0; i < 7200 && !(i % 30 === 0 && w.done()); i++) {
    await w.tick();
    for (const o of Object.values(w.state.open))
      assert.ok(
        o.openedAt / 1000 - born.get(o.token) <= 120,
        "bought in the first two minutes",
      );
    now += 1000;
  }
  assert.ok(w.done(), "a round ends");
  for (const x of sw.WALLETS) {
    paper.useBook(sw.bookKey(x.id));
    const rows = paper.closed();
    assert.ok(rows.length >= 2, `${x.id} traded`);
    assert.equal(new Set(rows.map((r) => r.token)).size, rows.length, "once");
    for (const r of rows) {
      assert.ok(coins.has(r.token), "PWE coins only");
      assert.ok(Math.abs(r.costUsd - x.usd) < x.usd * 0.1, "its own size");
      assert.match(r.entryWhy, /^Auto · 🎯 Agents snipe/);
      assert.match(r.exitWhy, /^(🎯 Agents |🚨 RUG-WATCH)/);
    }
  }
  const rows = w.rows();
  assert.equal(rows.length, sw.WALLETS.length);
  assert.ok(rows.every((r) => !r.symbol && Number.isFinite(r.pnl)));
});

test("buying off: open trades are watched, nothing new opens", async () => {
  session(3);
  const w = make();
  await w.tick({ buy: false });
  assert.deepEqual(w.state.open, {});
  for (let i = 0; i < 900 && !Object.keys(w.state.open).length; i++) {
    await w.tick();
    now += 1000;
  }
  const held = Object.keys(w.state.open).length;
  assert.ok(held > 0);
  for (let i = 0; i < 700; i++) {
    await w.tick({ buy: false });
    now += 1000;
  }
  assert.deepEqual(w.state.open, {}, "closed within the time limit");
});

test("a coin sold by hand frees its wallet", async () => {
  session(3);
  const w = make({ wallets: sw.WALLETS.slice(0, 1) });
  for (let i = 0; i < 900 && !w.state.open.simw1; i++) {
    await w.tick();
    now += 1000;
  }
  const { token } = w.state.open.simw1;
  paper.useBook(sw.bookKey("simw1"));
  const amountIn = paper.tokenBalance(token);
  paper.applyTrade({
    side: "sell",
    token,
    symbol: "X",
    decimals: 18,
    amountIn,
    amountOut: 10n ** 16n,
    usdIn: 2,
    usdOut: 2,
    why: "manual",
  });
  paper.useBook("pwe.paper.main");
  await w.tick({ buy: false });
  assert.equal(w.state.open.simw1, undefined);
});
