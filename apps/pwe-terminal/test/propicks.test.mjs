import { test } from "node:test";
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const pp = await import("../js/propicks.js");
const NOW = Date.parse("2026-12-12T12:00:00Z");
const ago = (min) => new Date(NOW - min * 60000).toISOString();

const swingCoin = {
  token: {
    address: "SwingMint1111111111111111111111111111111111",
    symbol: "SW",
  },
  marketCap: 600e3,
  liquidity: 60e3,
  createdAt: ago(3 * 24 * 60),
  txns: {
    m5: { buys: 3, sells: 2 },
    h1: { buys: 80, sells: 40 },
    h24: { buys: 900, sells: 700 },
  },
  volume: { h24: 250e3 },
  change: { m5: 1, h1: 8 },
};
const scalpCoin = {
  token: {
    address: "ScalpMint1111111111111111111111111111111111",
    symbol: "SC",
  },
  marketCap: 20e3,
  liquidity: 9e3,
  createdAt: ago(12),
  txns: { m5: { buys: 70, sells: 30 }, h1: { buys: 100, sells: 60 } },
  volume: { h24: 30e3 },
  change: { m5: 12, h1: 60 },
};
const junk = {
  token: {
    address: "JunkMint11111111111111111111111111111111111",
    symbol: "JK",
  },
  marketCap: 50e6,
  liquidity: 2e3,
  createdAt: ago(5),
  txns: { m5: { buys: 1, sells: 9 }, h1: { buys: 2, sells: 30 } },
  volume: { h24: 100 },
  change: { m5: -20, h1: -60 },
};

test("swing and scalp fits pick the right style", () => {
  assert.ok(pp.swingFit(swingCoin, NOW).score >= 80);
  assert.ok(pp.scalpFit(scalpCoin, NOW).score >= 80);
  assert.ok(
    pp.swingFit(scalpCoin, NOW).score < pp.scalpFit(scalpCoin, NOW).score,
  );
});

test("rank drops thin liquidity and boosts coins pros hold", () => {
  const held = new Map([
    [
      scalpCoin.token.address,
      [{ pro: "orangie", name: "Orangie", fresh: true }],
    ],
  ]);
  const picks = pp.rankProPicks([swingCoin, scalpCoin, junk, swingCoin], held, {
    now: NOW,
  });
  assert.equal(picks.length, 2);
  assert.equal(picks[0].pair, scalpCoin);
  assert.deepEqual(picks[0].pros, ["Orangie"]);
  assert.match(picks[0].reasons[0], /just bought by Orangie/);
  assert.equal(picks[1].style, "swing");
});

test("holdings skip SOL and zero balances and mark fresh buys", async () => {
  let call = 0;
  const rounds = [
    ["MintA", "MintB"],
    ["MintA", "MintB", "MintC"],
  ];
  const fake = async (url) => {
    assert.match(url, /\/ultra\/v1\/holdings\//);
    const list = rounds[Math.floor(call++ / 3)]; // 3 wallets per round
    const tokens = Object.fromEntries(list.map((m) => [m, [{ uiAmount: 5 }]]));
    tokens.So11111111111111111111111111111111111111112 = [{ uiAmount: 1 }];
    tokens.Dust = [{ uiAmount: 0 }];
    return { ok: true, status: 200, json: async () => ({ tokens }) };
  };
  const first = await pp.loadProHoldings({ fetchFn: fake });
  assert.equal(first.holdings.size, 2);
  assert.ok(first.holdings.get("MintA").every((h) => !h.fresh));
  const second = await pp.loadProHoldings({ fetchFn: fake });
  assert.ok(second.holdings.get("MintC").every((h) => h.fresh));
  assert.ok(!second.holdings.has("Dust"));
  assert.ok(
    !second.holdings.has("So11111111111111111111111111111111111111112"),
  );
});

test("custom wallets are validated and stored", () => {
  assert.throws(() => pp.addPro("x", "0xabc"));
  pp.addPro("Me", "DuQabFqdC9eeBULVa7TTdZYxe8vK8ct5DZr4Xcf7docy");
  assert.equal(pp.allPros().length, pp.PROS.length + 1);
  pp.removePro("DuQabFqdC9eeBULVa7TTdZYxe8vK8ct5DZr4Xcf7docy");
  assert.equal(pp.allPros().length, pp.PROS.length);
});

test("busy wallets only contribute fresh buys to lookups", () => {
  const h = new Map([
    ["Old", [{ name: "Cupsey", fresh: false, walletSize: 3000 }]],
    ["New", [{ name: "Cupsey", fresh: true, walletSize: 3000 }]],
    ["Small", [{ name: "Orangie", fresh: false, walletSize: 100 }]],
  ]);
  assert.deepEqual(pp.mintsToLookUp(h), ["New", "Small"]);
});

test("majors over $50M cap are not memecoin picks", () => {
  const big = {
    ...swingCoin,
    token: { address: "Big1111111111111111111111111111111111111111" },
    marketCap: 9e9,
  };
  assert.equal(pp.rankProPicks([big], new Map(), { now: NOW }).length, 0);
});

test("pools with more liquidity than market cap are skipped as bad data", () => {
  const odd = {
    ...swingCoin,
    token: { address: "Odd1111111111111111111111111111111111111111" },
    marketCap: 18e3,
    liquidity: 2.8e6,
  };
  assert.equal(pp.rankProPicks([odd], new Map(), { now: NOW }).length, 0);
});
