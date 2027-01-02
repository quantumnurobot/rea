import { test } from "node:test";
import assert from "node:assert/strict";

// A tiny localStorage for node.
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const paper = await import("../js/paper.js");
const E = 10n ** 18n;

test("journal records entry, exit and P&L for each sell, and reset clears it", () => {
  paper.reset("1");
  // Buy 100 tokens (18 decimals) for 0.1 ETH = $300: entry $3.
  paper.applyTrade({
    side: "buy",
    token: "t",
    symbol: "TKN",
    decimals: 18,
    amountIn: E / 10n,
    amountOut: 100n * E,
    usdIn: 300,
  });
  assert.ok(paper.holdings()[0].openedAt);
  // Sell half at $4.
  paper.applyTrade({
    side: "sell",
    token: "t",
    symbol: "TKN",
    decimals: 18,
    amountIn: 50n * E,
    amountOut: E / 10n,
    usdOut: 200,
  });
  // Sell the rest at $2.
  paper.applyTrade({
    side: "sell",
    token: "t",
    symbol: "TKN",
    decimals: 18,
    amountIn: 50n * E,
    amountOut: E / 20n,
    usdOut: 100,
  });
  const [last, first] = paper.closed();
  assert.equal(first.partial, true);
  assert.equal(last.partial, false);
  assert.ok(Math.abs(first.entryPx - 3) < 1e-9);
  assert.ok(Math.abs(first.exitPx - 4) < 1e-9);
  assert.ok(Math.abs(first.pnlUsd - 50) < 1e-9);
  assert.ok(Math.abs(last.pnlUsd + 50) < 1e-9);
  // Both sells belong to one position: one trade, break-even, not a win.
  const st = paper.journalStats();
  assert.equal(st.count, 1);
  assert.equal(st.sells, 2);
  assert.equal(st.wins, 0);
  assert.equal(st.winRate, 0);
  assert.ok(Math.abs(st.realized) < 1e-9);
  paper.reset();
  assert.equal(paper.closed().length, 0);
});

test("paper short gains when price falls, loses when it rises, capped at collateral", () => {
  paper.reset("1");
  const s = paper.openShort({
    token: "s",
    symbol: "SHT",
    pool: "p",
    entryPx: 2,
    collateral: (E / 10n).toString(), // 0.1 ETH
    nativeUsd: 3000, // $300
  });
  assert.equal(paper.ethBalance(), (E * 9n) / 10n, "collateral locked");
  assert.equal(
    Math.round(paper.shortPnl(s, 1.5).pnlUsd),
    75,
    "-25% price = +$75",
  );
  const r = paper.coverShort(s.id, 1.5);
  assert.equal(Math.round(r.pnlPct), 25);
  assert.equal(paper.ethBalance(), E + E / 40n, "0.1 ETH back + 25%");
  assert.equal(paper.closed()[0].side, "short");
  const s2 = paper.openShort({
    token: "s",
    symbol: "SHT",
    pool: "p",
    entryPx: 2,
    collateral: (E / 10n).toString(),
    nativeUsd: 3000,
  });
  assert.equal(paper.shortPnl(s2, 5).pnlPct, -100, "loss capped");
  paper.coverShort(s2.id, 5);
  assert.equal(paper.shorts().length, 0);
  assert.throws(
    () =>
      paper.openShort({
        token: "s",
        symbol: "SHT",
        entryPx: 2,
        collateral: (E * 5n).toString(),
        nativeUsd: 1,
      }),
    /Not enough/,
  );
});

test("journal groups scale-outs into one trade and scores R per strategy", () => {
  paper.reset("10");
  const buy = (token, usd) =>
    paper.applyTrade({
      side: "buy",
      token,
      symbol: token,
      decimals: 0,
      amountIn: E / 100n,
      amountOut: 3n,
      usdIn: usd,
      usdOut: usd,
    });
  const sell = (token, usd) =>
    paper.applyTrade({
      side: "sell",
      token,
      symbol: token,
      decimals: 0,
      amountIn: 1n,
      amountOut: E / 100n,
      usdIn: usd,
      usdOut: usd,
    });
  // Trade A: three TP sells at a profit, 10% risk on $300 = $30 at risk.
  buy("A", 300);
  paper.tagPosition("A", { preset: "hb", label: "Hummingbird", riskPct: 10 });
  sell("A", 110);
  sell("A", 120);
  sell("A", 130); // +$60 = +2R
  // Trade B: one stop-loss, same strategy, -$30 = -1R.
  buy("B", 300);
  paper.tagPosition("B", { preset: "hb", label: "Hummingbird", riskPct: 10 });
  sell("B", 90);
  sell("B", 90);
  sell("B", 90);
  const st = paper.journalStats();
  assert.equal(st.count, 2);
  assert.equal(st.sells, 6);
  assert.equal(st.wins, 1);
  const [hb] = paper.presetStats();
  assert.equal(hb.preset, "hb");
  assert.equal(hb.count, 2);
  assert.equal(hb.winRate, 50);
  assert.ok(Math.abs(hb.avgR - 0.5) < 1e-9);
  assert.ok(Math.abs(hb.avgPnl - 15) < 1e-9);
  paper.reset();
});

test("closedFrom merges several practice books, newest first", () => {
  const store = new Map();
  globalThis.localStorage ??= {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  localStorage.setItem(
    "book.other",
    JSON.stringify({
      closed: [{ symbol: "B", pnlUsd: 5, closedAt: "2026-12-14T10:00:00Z" }],
    }),
  );
  paper.useBook("book.main", "1");
  paper.reset("1");
  paper.applyTrade({
    side: "buy",
    token: "a",
    symbol: "A",
    decimals: 0,
    amountIn: E / 100n,
    amountOut: 1n,
    usdIn: 10,
    usdOut: 10,
  });
  paper.applyTrade({
    side: "sell",
    token: "a",
    symbol: "A",
    decimals: 0,
    amountIn: 1n,
    amountOut: E / 100n,
    usdIn: 12,
    usdOut: 12,
  });
  const all = paper.closedFrom(["book.main", "book.other"]);
  assert.deepEqual(
    all.map((t) => t.symbol),
    ["A", "B"],
  );
  assert.equal(paper.journalStats(all).wins, 2);
  paper.useBook("pwe.paper", "1");
});

test("refund frees a position without a journal row", () => {
  paper.reset("1");
  paper.applyTrade({
    side: "buy",
    token: "gone",
    symbol: "GONE",
    decimals: 18,
    amountIn: E / 10n,
    amountOut: 100n * E,
    usdIn: 300,
    usdOut: 300,
  });
  assert.equal(paper.refund("gone", E / 10n, "ended"), true);
  assert.equal(paper.ethBalance(), E);
  assert.equal(paper.tokenBalance("gone"), 0n);
  assert.equal(paper.closed().length, 0, "neither a win nor a loss");
  assert.equal(paper.refund("gone", E / 10n), false, "only once");
  assert.equal(paper.ethBalance(), E);
});

test("topping a book up adds money and keeps its record", () => {
  paper.reset();
  const { eth, history, closed } = structuredClone(paper.load());
  paper.topUp();
  assert.equal(paper.ethBalance(), BigInt(eth) * 2n);
  assert.deepEqual(paper.load().history, history);
  assert.deepEqual(paper.load().closed, closed);
  paper.reset();
});
