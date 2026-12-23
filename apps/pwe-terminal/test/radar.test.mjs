import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../js/radar.js";
import { fromRugCheck, isOnCurve } from "../js/holders.js";

const T0 = Date.parse("2026-12-23T00:00:00Z");
let id = 0;
const tr = (wallet, kind, usd, amount, min) => ({
  id: `t${id++}`,
  wallet,
  kind,
  usd,
  amount: String(amount),
  time: new Date(T0 + min * 60_000).toISOString(),
});
const pair = (n, priceUsd = 1) => ({
  token: { address: `${n}pump`, symbol: n },
  pool: `p${n}`,
  priceUsd,
});
const holders = (...l) => ({
  holders: l.map(([wallet, amount, more]) => ({
    wallet,
    amount,
    pct: 1,
    ...more,
  })),
});
const scanOf = (...names) => r.newScan(names.map((n) => pair(n)));
const of = (scan, w) => r.rows(scan).find((x) => x.wallet === w);
// Bought for 1000 and sold for 1000 + gain, newest trade first.
const round = (w, gain) => [
  tr(w, "sell", 1000 + gain, 100, 30),
  tr(w, "buy", 1000, 100, 0),
];

test("coin addresses are found in pasted lists and links, each once", () => {
  const A = "F1GWmp725bKSEuMkc2sqiMyrzR3WqdbsGsmYoR1mpump";
  const B = "H3GCCB2XyjsHAYELxtoYuJEqxXqDQvXUEDtwdFT3pump";
  assert.deepEqual(
    r.parseTokens(`${A}, https://pump.fun/coin/${B}\n${A} 0xabc`),
    [A, B],
  );
  assert.deepEqual(r.parseTokens("nothing here"), []);
});

test("a wallet in two holder lists is a shared holder, one list is not", () => {
  const s = scanOf("A", "B");
  r.addHolders(s, "Apump", holders(["both", 500], ["one", 900]));
  r.addHolders(s, "Bpump", holders(["both", 300]));
  assert.deepEqual(
    r.rows(s).map((x) => [x.wallet, x.held, x.heldUsd]),
    [["both", 2, 800]],
  );
});

test("a buy with no sale seen may be holding, but doesn't count as it", () => {
  const s = scanOf("A", "B");
  r.addHolders(s, "Apump", holders(["w", 500]));
  r.addCoinTrades(s, "Bpump", [
    ...round("w", 200),
    tr("w", "buy", 300, 300, -5),
  ]);
  const w = of(s, "w");
  assert.equal(w.held, 1);
  assert.equal(w.n, 2);
  assert.equal(w.coins[1].maybe, true);
});

test("balances read from the wallet decide what it holds", () => {
  const s = scanOf("A", "B", "C");
  r.addHolders(s, "Apump", holders(["w", 500], ["big", 9000]));
  r.addCoinTrades(s, "Bpump", [
    tr("w", "buy", 300, 300, 0),
    tr("x", "buy", 300, 300, 0),
  ]);
  // May hold two coins first, then the biggest holder; one buy is not enough.
  assert.deepEqual(r.toConfirm(s), ["w", "big"]);
  assert.equal(of(s, "w"), undefined);
  r.addBalances(s, "w", {
    coins: [
      { address: "Apump", amount: 500 },
      { address: "Cpump", amount: 50 },
    ],
  });
  const w = of(s, "w");
  assert.deepEqual(
    w.coins.map((c) => [c.symbol, c.holds, c.maybe]),
    [
      ["A", true, false],
      ["B", false, false],
      ["C", true, false],
    ],
  );
  assert.equal(w.heldUsd, 550);
  assert.equal(w.open, 0); // B is gone: no open profit on it
  assert.deepEqual(r.toConfirm(s), ["big"]);
});

test("open profit is the part still held, at the price now", () => {
  const s = r.newScan([pair("A", 2), pair("B")]);
  r.addCoinTrades(s, "Apump", [tr("w", "buy", 1000, 1000, 0)]);
  r.addHolders(s, "Apump", holders(["w", 1000]));
  r.addHolders(s, "Bpump", holders(["w", 100]));
  assert.equal(of(s, "w").open, 1000);
  assert.equal(of(s, "w").pnl, 0);
});

test("filters: view, coins in common, profit, wins, bots, quiet giants", () => {
  const s = scanOf("A", "B");
  r.addHolders(
    s,
    "Apump",
    holders(["shared", 100], ["whale", 400_000], ["bot", 100]),
  );
  r.addHolders(
    s,
    "Bpump",
    holders(["shared", 100], ["whale", 400_000], ["bot", 100]),
  );
  r.addCoinTrades(s, "Apump", [
    ...round("ahead", 900),
    ...round("small", 50),
    ...Array.from({ length: 24 }, (_, i) =>
      tr("bot", i % 2 ? "buy" : "sell", 150, 1, 60 - i),
    ),
  ]);
  const list = r.rows(s);
  const ids = (f) =>
    r.applyFilters(list, { ...r.FILTERS, ...f }).map((x) => x.wallet);
  assert.deepEqual(ids({}), ["shared", "ahead", "small"]);
  assert.deepEqual(ids({ view: "shared" }), ["shared"]);
  assert.deepEqual(ids({ view: "profit" }), ["ahead"]);
  assert.deepEqual(ids({ minProfit: 500 }), ["ahead"]);
  assert.deepEqual(ids({ minWin: 50 }), ["ahead", "small"]);
  assert.deepEqual(ids({ minCoins: 2 }), ["shared"]);
  assert.ok(ids({ hideBots: false }).includes("bot"));
  assert.ok(ids({ hideQuiet: false }).includes("whale"));
  assert.match(
    r.warnings(list.find((x) => x.wallet === "whale"))[0],
    /exchange/,
  );
});

test("saved lists keep the profitable wallets next to many shared holders", () => {
  const s = scanOf("A", "B");
  const many = Array.from({ length: 40 }, (_, i) => [`h${i}`, 100 + i]);
  r.addHolders(s, "Apump", holders(...many));
  r.addHolders(s, "Bpump", holders(...many));
  r.addCoinTrades(s, "Apump", round("ahead", 900));
  const kept = r.trim(r.rows(s), 10);
  assert.ok(kept.length <= 10);
  assert.ok(kept.some((x) => x.wallet === "ahead"));
});

test("saved filters with bad values fall back to the defaults", () => {
  assert.deepEqual(
    r.cleanFilters({ view: "toString", minCoins: "x" }),
    r.FILTERS,
  );
  assert.equal(r.cleanFilters({ minCoins: "3" }).minCoins, 3);
});

test("a tracked wallet's buy is copied on paper only when it can be", () => {
  const p = { ...pair("A", 2), liquidity: 50_000 };
  const ask = (o) =>
    r.copyProblem({ pair: p, amount: 100, paid: true, open: [], ...o });
  assert.equal(ask({}), "");
  assert.equal(ask({ pair: undefined }), "too small");
  assert.equal(ask({ amount: 1 }), "too small");
  assert.match(ask({ paid: false }), /didn't pay/);
  assert.match(ask({ pair: { ...p, liquidity: 500 } }), /liquidity/);
  assert.match(ask({ open: [{ token: "Apump" }] }), /already/);
  assert.match(ask({ open: [{}, {}, {}] }), /3 copies/);
});

test("the radar reads all 20 RugCheck holders, 👑 Top holders keeps 10", () => {
  const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const wallets = [];
  for (let n = 1; wallets.length < 20; n++) {
    let s = "";
    for (let i = 0, x = n * 7919; i < 43; i++) {
      x = (x * 1103515245 + 12345) % 2147483648;
      s += B58[x % 58];
    }
    if (isOnCurve(s)) wallets.push(s);
  }
  const report = {
    topHolders: wallets.map((owner) => ({
      owner,
      pct: 1,
      amount: 1,
      decimals: 0,
    })),
  };
  assert.equal(fromRugCheck(report, 20).holders.length, 20);
  assert.equal(fromRugCheck(report).holders.length, 10);
});

test("a wallet whose balances can't be read says so", () => {
  const s = scanOf("A", "B");
  r.addHolders(s, "Apump", holders(["w", 500]));
  r.addHolders(s, "Bpump", holders(["w", 500]));
  assert.deepEqual(r.warnings(of(s, "w")), []);
  s.unread.w = true;
  assert.match(r.warnings(of(s, "w"))[0], /not readable/);
});
