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
  const st = paper.journalStats();
  assert.equal(st.count, 2);
  assert.equal(st.wins, 1);
  assert.equal(st.winRate, 50);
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
