import test from "node:test";
import assert from "node:assert/strict";
import { pricesFrom } from "../js/dexscreener.js";
import * as h from "../js/holders.js";

const W1 = "83b2LMf12aLec92kur3duRA8VvUkLaXUtML31aCcZNCM"; // a trader's wallet
const W2 = "suqh5sHtr8HyJ7q8scBimULPkPpA557prMG47xCHQfK";
const POOL_AUTH = "WLHv2UAZm6z4KyaaELi5pjdbJh6RESMva1Rnn8pJVVh"; // LaunchLab
const AMM = "2xsdunaTFkMXMP4JAFHMLvcDU5qVh1cytmjjeP1hU2G8"; // a pump.fun pool

const pool = (address, symbol, o = {}) => ({
  token: { address, symbol, name: symbol, image: "" },
  priceUsd: 1,
  marketCap: 50_000,
  liquidity: 20_000,
  ...o,
});

test("a wallet address is on the curve, a program account is not", () => {
  assert.ok(h.isOnCurve(W1));
  assert.ok(h.isOnCurve(W2));
  assert.ok(!h.isOnCurve(POOL_AUTH));
  assert.ok(!h.isOnCurve(AMM));
  assert.ok(!h.isOnCurve("not an address"));
});

test("RugCheck: ranks wallets, merges accounts, leaves pools out", () => {
  const acc = (owner, pct) => ({
    owner,
    pct,
    amount: pct * 1e6,
    decimals: 6,
    insider: false,
  });
  const r = h.fromRugCheck({
    creator: W2,
    totalHolders: 6664,
    knownAccounts: { [AMM]: { name: "Pump Fun AMM", type: "AMM" } },
    topHolders: [
      acc(AMM, 17),
      acc(POOL_AUTH, 58),
      acc(W2, 2),
      acc(W1, 1.5),
      acc(W1, 1.5),
    ],
  });
  assert.deepEqual(
    r.holders.map((x) => [x.wallet, x.pct, x.creator]),
    [
      [W1, 3, false],
      [W2, 2, true],
    ],
  );
  assert.deepEqual(r.left, { n: 2, pct: 75 });
  assert.equal(h.fromRugCheck({ topHolders: null }), null);
});

test("Blockscout: share of supply, contracts out, smart wallets in", () => {
  const item = (hash, value, o = {}) => ({
    address: { hash, is_contract: false, name: null, ...o },
    value: String(value),
  });
  const r = h.fromBlockscout(
    {
      items: [
        item("0xpool", 500, { is_contract: true, name: "UniswapV3Pool" }),
        item("0xsafe", 100, { is_contract: true, name: "GnosisSafeProxy" }),
        item("0xme", 50),
      ],
    },
    { total_supply: "1000", decimals: "0", holders_count: "9" },
  );
  assert.deepEqual(
    r.holders.map((x) => [x.wallet, x.pct]),
    [
      ["0xsafe", 10],
      ["0xme", 5],
    ],
  );
  assert.equal(r.left.n, 1);
});

test("profile: value, themes and market cap from priced coins only", () => {
  const p = h.profile({
    coins: [
      { address: "A", amount: 8000 },
      { address: "B", amount: 2000 },
      { address: "C", amount: 1e9 },
      { address: "D", amount: 5 },
    ],
    pairs: [
      pool("A", "DOGGO", { marketCap: 100_000 }),
      pool("B", "KITTY", { marketCap: 300_000 }),
      pool("C", "FAKE", { liquidity: 10 }), // can't be sold: not counted
    ],
    cashUsd: 500,
  });
  assert.equal(p.valueUsd, 10_500);
  assert.equal(p.tier.name, "Dolphin");
  assert.equal(p.medianMc, 200_000);
  assert.equal(p.coinCount, 4);
  assert.equal(p.held.length, 2);
  assert.equal(h.narrativeLine(p, "x"), "🐶 Dogs 80% · 🐱 Cats 20%");
});

test("narrative: says so when nothing can be read", () => {
  assert.match(h.narrativeLine(h.profile({}), "A"), /No coins/);
  const one = h.profile({
    coins: [{ address: "A", amount: 1 }],
    pairs: [pool("A", "DOGGO")],
  });
  assert.match(h.narrativeLine(one, "A"), /Only this coin/);
});

test("sides: newest trade decides, no trade means holding", () => {
  const holders = ["a", "b", "c"].map((wallet) => ({ wallet, pct: 1 }));
  const t = (wallet, kind, time, tx) => ({ wallet, kind, time, usd: 10, tx });
  const s = h.sides(holders, [
    t("A", "buy", 1000, "1"),
    t("a", "sell", 2000, "2"),
    t("a", "sell", 2100, "2"), // the same trade from the other feed
    t("b", "sell", 1000, "3"),
    t("b", "buy", 2000, "4"),
    t("z", "buy", 2000, "5"),
  ]);
  assert.deepEqual(
    s.map((x) => [x.side, x.state, x.buyUsd, x.sellUsd]),
    [
      ["sell", "sold", 10, 10],
      ["buy", "bought", 10, 10],
      ["buy", "holding", 0, 0],
    ],
  );
});

test("crowd: this coin's own price can't inflate the holders' value", () => {
  const list = {
    holders: [
      { wallet: "w", pct: 5 },
      { wallet: "v", pct: 1 },
    ],
  };
  const pr = h.profile({
    coins: [
      { address: "A", amount: 9000 },
      { address: "B", amount: 1000 },
    ],
    pairs: [pool("A", "DOGGO"), pool("B", "KITTY")],
  });
  const c = h.crowd(
    list,
    new Map([
      ["w", pr],
      ["v", { error: "x" }],
    ]),
    "A",
  );
  assert.equal(c.valueUsd, 10_000);
  assert.equal(c.outsideUsd, 1_000);
  assert.deepEqual([c.loaded, c.of, c.big], [1, 2, 1]);
});

test("fetchProfile: Solana wallet, cash and wrapped SOL counted once", async () => {
  const SOL = "So11111111111111111111111111111111111111112";
  const json = {
    uiAmount: 2,
    tokens: {
      [SOL]: [{ uiAmount: 1 }],
      EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: [{ uiAmount: 50 }],
      A: [{ uiAmount: 60 }, { uiAmount: 40 }],
      NFT: [{ uiAmount: 1 }],
    },
  };
  let asked;
  const p = await h.fetchProfile(W1, {
    chain: "solana",
    token: "A",
    fetchFn: async () => ({ ok: true, status: 200, json: async () => json }),
    lookup: async (a) => (
      (asked = a),
      { pairs: [pool("A", "X")], nativeUsd: 100 }
    ),
  });
  assert.deepEqual(asked, ["A"]);
  assert.equal(p.cashUsd, 350);
  assert.equal(p.valueUsd, 450);
  await assert.rejects(
    h.fetchProfile(W1, {
      chain: "solana",
      token: "A",
      fetchFn: async () => ({ ok: false, status: 429 }),
    }),
    h.BusyError,
  );
});

test("thumbnail: same wallet same picture, different wallets differ", () => {
  assert.equal(h.thumb(W1), h.thumb(W1));
  assert.notEqual(h.thumb(W1), h.thumb(W2));
  assert.match(h.thumb(W1), /^data:image\/svg\+xml,/);
});

test("native coin price: deepest pool where it is the priced side", async () => {
  const { setChain } = await import("../js/config.js");
  const { deepestPrice } = await import("../js/dexscreener.js");
  setChain("solana");
  const p = (base, priceUsd, usd) => ({
    chainId: "solana",
    pairAddress: "x",
    baseToken: { address: base },
    priceUsd,
    liquidity: { usd },
  });
  const list = [p("SOL", "59", 10), p("MEME", "1", 999), p("SOL", "60.65", 50)];
  assert.equal(deepestPrice(list, "SOL"), 60.65);
  assert.equal(deepestPrice([], "SOL"), null);
  setChain("base");
});

test("held coins are priced from the pool they were bought in", async (t) => {
  const { setChain } = await import("../js/config.js");
  setChain("solana");
  t.after(() => setChain("base"));
  const pair = (base, pairAddress, priceUsd, usd) => ({
    chainId: "solana",
    baseToken: { address: base },
    pairAddress,
    priceUsd,
    liquidity: { usd },
  });
  const pairs = [
    pair("A", "deep", "9", 90_000),
    pair("A", "mine", "2", 5_000),
    pair("B", "b1", "3", 100),
    pair("B", "b2", "4", 900),
    pair("C", "c1", null, 900),
  ];
  assert.deepEqual(
    pricesFrom(pairs, ["A", "B", "C"], { A: "mine", B: "gone" }),
    {
      A: 2,
      B: 4,
    },
  );
});

test("trade labels sit right, else left, and never cover a thumbnail", () => {
  const text = "9WdB…k3CT BUY $50"; // 128 px wide
  const [a, b, c] = h.placeLabels(
    [
      { left: 300, top: 50, text },
      { left: 330, top: 50, text }, // on the right side of a: a goes left
      { left: 5, top: 120, text },
    ],
    450,
  );
  assert.equal(a.dx, -131);
  assert.equal(b, null); // no room to the right (chart edge) or the left (a)
  assert.equal(c.dx, 23);
});
