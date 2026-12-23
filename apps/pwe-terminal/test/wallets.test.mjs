import test from "node:test";
import assert from "node:assert/strict";
import * as p from "../js/pwelist.js";
import * as w from "../js/wallets.js";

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
const coin = (n) => ({ address: `${n}pump`, symbol: n, pool: `p${n}` });
const newestFirst = (l) => [...l].reverse();

test("coins: only pump.fun ones with many buyers and no circular volume", () => {
  const p = (address, buyers, vol, liquidity = 50_000) => ({
    token: { address },
    txns: { h24: { buyers } },
    volume: { h24: vol },
    liquidity,
  });
  const l = [
    p("Apump", 5000, 1e6),
    p("Apump", 5000, 1e6),
    p("Bpump", 20, 8e7), // the busiest pools are a few wallets in circles
    p("Cpump", 600, 5e6),
    p("Dpump", 5000, 1e6, 2000),
    p("Eother", 5000, 1e6),
    p("PWEpump", 5000, 1e6),
  ];
  assert.deepEqual(
    w.pickCoins(l, (t) => t === "PWEpump").map((x) => x.token.address),
    ["Apump"],
  );
});

test("profit is what was sold against what those coins cost", () => {
  const b = w.newBook();
  const l = [tr("W", "buy", 1000, 100, 0), tr("W", "sell", 900, 50, 5)];
  assert.equal(w.addTrades(b, coin("A"), newestFirst(l)).length, 2);
  const j = w.judge(b.wallets.W);
  assert.equal(j.pnl, 400);
  assert.equal(j.state, "early");
});

test("a trade is counted once, also when readings overlap", () => {
  const b = w.newBook();
  const l = [
    tr("W", "buy", 1000, 100, 0),
    tr("W", "sell", 600, 50, 5),
    tr("W", "sell", 600, 50, 5), // same moment, another trade
  ];
  w.addTrades(b, coin("A"), newestFirst(l.slice(0, 2)));
  assert.equal(w.addTrades(b, coin("A"), newestFirst(l)).length, 1);
  assert.equal(w.addTrades(b, coin("A"), newestFirst(l)).length, 0);
  assert.equal(w.judge(b.wallets.W).pnl, 200);
});

test("coins sold but never seen bought are no profit", () => {
  const b = w.newBook();
  w.addTrades(b, coin("A"), [tr("W", "sell", 9000, 100, 1)]);
  const j = w.judge(b.wallets.W);
  assert.equal(j.pnl, 0);
  assert.equal(j.state, "out");
  assert.match(j.why, /seen buying/);
});

const play = (b, wallet, n, gain, gap = 30) =>
  w.addTrades(b, coin(n), [
    tr(wallet, "sell", 1000 + gain, 100, gap),
    tr(wallet, "buy", 1000, 100, 0),
  ]);

test("ranked needs three coins; luck, losers and bots are left out", () => {
  const b = w.newBook();
  for (const [n, g] of [
    ["A", 300],
    ["B", 200],
    ["C", -100],
  ])
    play(b, "good", n, g);
  for (const [n, g] of [
    ["D", 3000],
    ["E", 50],
    ["F", 50],
  ])
    play(b, "lucky", n, g);
  for (const [n, g] of [
    ["G", 100],
    ["H", 100],
    ["I", 100],
  ])
    play(b, "bot", n, g, 0.1);
  play(b, "early", "J", 900);
  play(b, "loser", "K", -50);
  assert.deepEqual(
    w.ranking(b).map((r) => [r.wallet, r.state]),
    [
      ["good", "ranked"],
      ["early", "early"],
    ],
  );
  assert.match(w.judge(b.wallets.lucky).why, /lucky/);
  assert.match(w.judge(b.wallets.bot).why, /bot/);
});

test("prune drops old records and keeps the ranked wallets", () => {
  const b = w.newBook();
  for (const n of ["A", "B", "C"]) play(b, "good", n, 100);
  for (let i = 0; i < 5; i++) play(b, `x${i}`, "D", -10);
  w.prune(b, T0 + 3.6e6, { ...w.TRACK, maxWallets: 2 });
  assert.equal(Object.keys(b.wallets).length, 2);
  assert.ok(b.wallets.good);
  w.prune(b, T0 + 15 * 86_400_000);
  assert.deepEqual(b.wallets, {});
});

test("a pasted list: lines with names, exported JSON, no markup", () => {
  const A = "MriyaN".padEnd(44, "a");
  const B = "HiMomv".padEnd(43, "b");
  assert.deepEqual(
    w.parseWallets(`${A}: Mriya\nHi Mom, ${B}\n${A}\nno wallet`),
    [
      { wallet: A, name: "Mriya" },
      { wallet: B, name: "Hi Mom" },
    ],
  );
  assert.deepEqual(
    w.parseWallets(
      JSON.stringify([
        { trackedWalletAddress: A, name: "<b>x</b>", emoji: "🐸" },
        { address: B },
      ]),
    ),
    [
      { wallet: A, name: "bx/b" },
      { wallet: B, name: "Wallet HiMo" },
    ],
  );
  assert.deepEqual(w.parseWallets("0xabc and nothing else"), []);
});

test("PWE list: key goes in a header, reasons are told, odd rows dropped", async () => {
  const W = "MriyaN".padEnd(44, "a");
  let sent;
  const ok = async (url, init) => {
    sent = { url, headers: init.headers };
    return Response.json({
      at: 5,
      wallets: 9,
      coins: 2,
      list: [
        { wallet: W, state: "ranked", pnl: 10, coins: 3, wins: 2 },
        { wallet: "<img src=x>", state: "ranked" },
      ],
      feed: "no",
    });
  };
  const got = await p.fetchList(
    "https://list.example",
    "PWE-1234-5678",
    "dev",
    ok,
  );
  assert.equal(sent.url, "https://list.example/v1/wallets");
  assert.equal(sent.headers.Authorization, "Bearer PWE-1234-5678");
  assert.deepEqual(
    got.list.map((r) => [r.wallet, r.trades]),
    [[W, 0]],
  );
  assert.deepEqual(got.feed, []);
  await assert.rejects(
    p.fetchList("https://list.example", "k", "d", async () =>
      Response.json({ error: "ended" }, { status: 403 }),
    ),
    { code: "ended", message: /ended/ },
  );
  await assert.rejects(
    p.fetchList("https://list.example", "k", "d", async () => {
      throw new TypeError("Failed to fetch");
    }),
    { code: "offline" },
  );
});
