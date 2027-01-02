import test from "node:test";
import assert from "node:assert/strict";
import * as c from "../js/copylead.js";
import * as d from "../js/devdesk.js";
import { isNoTrades, slowBurst } from "../js/pumpportal.js";

const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const W = (n) => `${n}`.repeat(40).slice(0, 40);
const pair = (over = {}) => ({
  pool: "pool1",
  token: { address: "coinA", symbol: "AAA" },
  priceUsd: 1,
  marketCap: 500_000,
  liquidity: 100_000,
  volume: { h24: 200_000 },
  createdAt: new Date(Date.now() - 48 * 3.6e6).toISOString(),
  ...over,
});
const safe = { pass: true, top10: 20 };

test("leaders: skips the top names, fast traders and bad addresses", () => {
  const t = [900, 800, 700, 600, 500, 400].map((pnl30dUsd, i) => ({
    handle: `t${i}`,
    wallet: i === 4 ? "bad" : W(i + 1),
    pnl30dUsd,
    trades30d: i === 5 ? 3000 : 300,
  }));
  assert.deepEqual(
    c.pickLeaders(t).map((l) => l.name),
    ["@t3"],
  );
  assert.match(c.leaderProblem("0xabc"), /not a Solana/);
  assert.match(c.leaderProblem(W(1), [{ wallet: W(1) }]), /already/);
  assert.equal(c.leaderProblem(W(2), [{ wallet: W(1) }]), "");
});

test("a bought coin costs cash, a sent coin doesn't", () => {
  const t = Date.now();
  const before = c.snapshot({ native: 10, coins: [] }, t);
  const px = new Map([["coinA", 1]]);
  const bought = c.snapshot(
    { native: 5, coins: [{ address: "coinA", amount: 1000 }] },
    t + 25_000,
  );
  let how = c.paidFor(before, bought, c.diff(before, bought), px, 200);
  assert.equal(how.paid, true);
  assert.equal(how.px, 1);
  const sent = c.snapshot(
    { native: 10, coins: [{ address: "coinA", amount: 1000 }] },
    t + 25_000,
  );
  how = c.paidFor(before, sent, c.diff(before, sent), px, 200);
  assert.equal(how.paid, false);
});

test("a buy paid in USDC, or by selling another coin, counts as paid", () => {
  const t = Date.now();
  const px = new Map([
    ["coinA", 1],
    ["coinB", 2],
  ]);
  const a = c.snapshot(
    {
      native: 0,
      coins: [
        { address: USDC, amount: 1000 },
        { address: "coinB", amount: 500 },
      ],
    },
    t,
  );
  const usdc = c.snapshot(
    {
      native: 0,
      coins: [
        { address: "coinB", amount: 500 },
        { address: "coinA", amount: 990 },
      ],
    },
    t + 1000,
  );
  assert.equal(c.paidFor(a, usdc, c.diff(a, usdc), px, 200).paid, true);
  const swap = c.snapshot(
    {
      native: 0,
      coins: [
        { address: USDC, amount: 1000 },
        { address: "coinA", amount: 990 },
      ],
    },
    t + 1000,
  );
  assert.equal(c.paidFor(a, swap, c.diff(a, swap), px, 200).paid, true);
});

test("the first or an old reading never makes a buy", () => {
  const next = c.snapshot(
    { native: 1, coins: [{ address: "coinA", amount: 5 }] },
    1e9,
  );
  assert.equal(c.diff(null, next).bought.length, 0);
  const old = c.snapshot({ native: 1, coins: [] }, 1e9 - 6 * 60_000);
  assert.equal(c.diff(old, next).bought.length, 0);
});

test("copy filters", () => {
  const ok = {
    pair: pair(),
    safety: safe,
    codeOk: true,
    code: "GR",
    leaderPx: 1,
  };
  assert.deepEqual(c.copyFails(ok), []);
  const fails = (o) => c.copyFails({ ...ok, ...o });
  assert.match(
    fails({ pair: pair({ marketCap: 90_000 }) })[0],
    /market cap \$90K/,
  );
  assert.match(
    fails({ pair: pair({ createdAt: new Date().toISOString() }) })[0],
    /younger/,
  );
  assert.match(fails({ pair: pair({ createdAt: null }) })[0], /younger/);
  assert.match(fails({ leaderPx: 0.8 })[0], /\+25% over/);
  assert.match(fails({ codeOk: false, code: "RG" })[0], /RG/);
  assert.match(fails({ safety: null })[0], /could not be read/);
  assert.match(fails({ safety: { pass: false, fails: ["LP"] } })[0], /LP/);
  assert.match(fails({ safety: { pass: true, top10: 45 } })[0], /45%/);
  assert.match(
    fails({ safety: { pass: true, top10: null } })[0],
    /not readable/,
  );
});

test("paper copies: stop, target, rug, dead coin, costs", () => {
  const open = () =>
    c.openCopy(
      { leader: { wallet: W(1) }, pair: pair(), leaderAmount: 100 },
      0,
    );
  assert.ok(c.netPct(open()) < -1.9, "costs come off at once");
  assert.equal(
    c.stepCopy(open(), pair({ priceUsd: 0.8 }), 1).closedAt,
    undefined,
  );
  const stop = c.stepCopy(open(), pair({ priceUsd: 0.5 }), 1);
  assert.match(stop.why, /stop/);
  assert.ok(stop.pct < -50, "fills at the price read, not at the stop");
  const win = c.stepCopy(open(), pair({ priceUsd: 2 }), 1);
  assert.match(win.why, /target/);
  assert.ok(win.pct > 90 && win.pct < 100);
  assert.match(
    c.stepCopy(open(), pair({ liquidity: 1000 }), 1).why,
    /liquidity/,
  );
  assert.equal(c.stepCopy(open(), null, 60_000).closedAt, undefined);
  assert.equal(c.stepCopy(open(), null, 31 * 60_000).pct, -100);
});

test("the leader selling half closes the copy", () => {
  const o = c.openCopy(
    { leader: { wallet: W(1) }, pair: pair(), leaderAmount: 100 },
    0,
  );
  const at = (amount) =>
    c.snapshot({ native: 0, coins: [{ address: "coinA", amount }] });
  assert.equal(c.leaderOut(o, at(60)), false);
  assert.equal(c.leaderOut(o, at(40)), true);
});

test("proof needs 20 closed copies in profit, judged on the last 20", () => {
  const mk = (n, pnlUsd, from = 0) =>
    Array.from({ length: n }, (_, i) => ({
      wallet: "w",
      closedAt: from + i + 1,
      pnlUsd,
    }));
  assert.equal(c.score(mk(19, 5), "w").proven, false);
  assert.equal(c.score(mk(20, 5), "w").proven, true);
  const s = c.score([...mk(20, 5), ...mk(20, -5, 100)], "w");
  assert.equal(s.proven, false);
  assert.equal(s.failed, true);
  const lucky = c.score([...mk(19, -1), ...mk(1, 50, 50)], "w");
  assert.ok(lucky.proven && lucky.netExBest < 0);
});

test("break-even share of wins", () => {
  assert.equal(Math.round(c.breakEven(0) * 100), 23);
  assert.equal(Math.round(c.breakEven(0.1) * 100), 40);
});

test("simulated insider gets coins without paying", () => {
  c.resetSimLeaders();
  const pools = [{ ...pair(), change: { m5: 5 } }];
  const run = (habit) => {
    const l = { wallet: `sim-${habit}`, habit };
    const a = c.snapshot(c.simHoldings(l, [], 180, () => 0));
    const b = c.snapshot(c.simHoldings(l, pools, 180, () => 0));
    return c.paidFor(a, b, c.diff(a, b), new Map([["coinA", 1]]), 180).paid;
  };
  assert.equal(run("patient"), true);
  assert.equal(run("insider"), false);
});

test("launch desk: PWE3D first, one a day, across a month end", () => {
  const s = d.schedule("2027-01-30");
  assert.equal(s[0].symbol, "PWE3D");
  assert.equal(s.length, 9);
  assert.deepEqual([s[2].date.getMonth(), s[2].date.getDate()], [1, 1]);
  assert.equal(d.schedule("")[0].date, null);
});

test("creator fees follow pump.fun's tiers", () => {
  assert.equal(d.creatorFeePct(0), 0.3);
  assert.equal(d.creatorFeePct(419.9), 0.3);
  assert.equal(d.creatorFeePct(420), 0.95);
  assert.equal(d.creatorFeePct(1470), 0.9);
  assert.equal(d.creatorFeePct(98240), 0.05);
  const f = d.creatorFees({ volumeUsd: 100_000, mcUsd: 100_000, solUsd: 200 });
  assert.equal(Math.round(f.usd), 950);
  assert.equal(d.creatorFees({ volumeUsd: 1, mcUsd: 1, solUsd: null }), null);
  assert.equal(d.paysCreator("pumpswap"), true);
  assert.equal(d.paysCreator("raydium"), false);
});

test("dev-wallet rules and the line between the wallets", () => {
  assert.equal(d.cleanRules({ teamPct: "" }).teamPct, 5);
  assert.equal(d.cleanRules({ teamPct: 0 }).teamPct, 0);
  assert.equal(d.cleanRules({ teamPct: 400 }).teamPct, 5);
  assert.match(
    d.rulesText("PWE3D", { teamPct: 3 }, "Dev1"),
    /holds 3%[\s\S]*zero/,
  );
  const coins = [
    { symbol: "PWE3D", dev: "A" },
    { symbol: "PWELOCK", dev: "" },
  ];
  assert.equal(
    d.walletProblems({ coins, trading: ["A", null], leaders: [] }).length,
    1,
  );
  assert.equal(
    d.walletProblems({ coins, trading: ["B"], leaders: [] }).length,
    0,
  );
});

test("PumpPortal's paid-trades notice and the DEX Screener fallback", () => {
  assert.equal(
    isNoTrades({
      message:
        "'subscribeTokenTrade' and 'subscribeAccountTrade' methods are only available when connecting with an API key funded with at least 0.02 SOL.",
    }),
    true,
  );
  assert.equal(
    isNoTrades({
      message: "Successfully subscribed to token creation events.",
    }),
    false,
  );
  const p = (buys, sells) => ({
    txns: { m5: { buys, sells } },
    marketCap: 5000,
  });
  assert.equal(slowBurst(p(10, 1)), null);
  assert.equal(slowBurst(p(30, 28)), null);
  assert.deepEqual(slowBurst(p(30, 10)), {
    buys: 30,
    sells: 10,
    buyers: null,
    mcUsd: 5000,
  });
});

test("top five: one that drops out stays only while its copies are open", () => {
  const l = (wallet) => ({ name: wallet, wallet });
  const a = c.nextAuto([], [l("A"), l("B")], () => false);
  assert.deepEqual(
    a.map((x) => [x.wallet, !!x.leaving]),
    [
      ["A", false],
      ["B", false],
    ],
  );
  const b = c.nextAuto(a, [l("C")], (id) => id === "A");
  assert.deepEqual(
    b.map((x) => [x.wallet, !!x.leaving]),
    [
      ["C", false],
      ["A", true],
    ],
  );
  assert.equal(c.nextAuto(b, [l("C")], () => false).length, 1);
  assert.equal(c.nextAuto(b, [l("A")], () => true)[0].leaving, undefined);
});
