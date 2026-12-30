// 👨‍💻 Developer wallets that copy Auto's practice trades.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const paper = await import("../js/paper.js");
const dc = await import("../js/devcopy.js");

const AUTO = "pwe.paper.sim.solana.pakwone";
const DEV = `${dc.BOOK_PREFIX}1.sim.solana`;
const E18 = 10n ** 18n;
let core, wallets, notes, blocked;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} is not ${b}`);
// SOL at $100, the coin at $1 when bought.
const buy = (token, usd = 200) =>
  paper.applyTrade({
    side: "buy",
    token,
    symbol: token.toUpperCase(),
    decimals: 18,
    amountIn: (BigInt(usd) * E18) / 100n,
    amountOut: BigInt(usd) * E18,
    usdIn: usd,
    usdOut: usd,
  });
const sell = (token, units, px, why = "🎯 Target") =>
  paper.applyTrade({
    side: "sell",
    token,
    symbol: token.toUpperCase(),
    decimals: 18,
    amountIn: BigInt(units) * E18,
    amountOut: (BigInt(units * px) * E18) / 100n,
    usdIn: units * px,
    usdOut: units * px,
    why,
  });
const dev = (key = DEV) => JSON.parse(mem.get(key) || "null");

beforeEach(() => {
  mem.clear();
  paper.useBook("other");
  paper.useBook(AUTO, "50");
  notes = [];
  blocked = () => false;
  wallets = dc.readWallets(null);
  core = dc.createDevCopy({
    paper,
    wallets: () => wallets,
    blocked: (t) => blocked(t),
    note: (t) => notes.push(t),
  });
  paper.onTrade(core.onTrade);
});

test("copies Auto's buy in its own size, 1% late, and leaves Auto's book open", () => {
  buy("aaa");
  assert.equal(dev(), null, "nothing until it is known to be Auto's");
  core.followBuy("aaa", "Auto · test");
  assert.equal(paper.bookKey(), AUTO);
  assert.equal(paper.tokenBalance("aaa"), 200n * E18);
  const b = dev();
  assert.equal(b.startEth, "10.000000"); // $1,000 at $100
  near(b.tokens.aaa.costUsd, 50);
  near(Number(b.tokens.aaa.amount) / 1e18, 49.5);
  near(Number(b.eth) / 1e18, 9.5);
  assert.equal(dev(`${dc.BOOK_PREFIX}2.sim.solana`), null, "wallet 2 is off");
});

test("his own buys, other coins and failed buys are not copied", () => {
  buy("aaa"); // by hand: no followBuy
  core.expect(); // Auto tries the same coin and its fill fails
  core.followBuy("aaa");
  buy("bbb");
  core.followBuy("ccc");
  assert.equal(dev(), null);
});

test("sells the same share when Auto's account sells, and all of it at the end", () => {
  buy("aaa");
  core.followBuy("aaa");
  sell("aaa", 50, 2);
  let b = dev();
  near(Number(b.tokens.aaa.amount) / 1e18, 49.5 * 0.75);
  assert.equal(b.closed.length, 1);
  assert.equal(b.closed[0].exitWhy, "🎯 Target");
  near(b.closed[0].pnlUsd, 12.375 * 2 * 0.99 - 12.5);
  wallets[0].on = false; // switched off: an open copy is still closed
  sell("aaa", 150, 3);
  b = dev();
  assert.equal(b.tokens.aaa.amount, "0");
  assert.equal(b.closed.length, 2);
  near(b.closed[0].pnlUsd, 37.125 * 3 * 0.99 - 37.5);
  const [r] = core.rows(true, () => undefined);
  assert.equal(r.trades, 1);
  assert.equal(r.wins, 1);
});

test("never bigger than Auto's trade, a second buy keeps the ratio, no money = skipped", () => {
  wallets[0].usd = 500;
  buy("aaa", 100);
  core.followBuy("aaa");
  near(dev().tokens.aaa.costUsd, 100);
  buy("aaa", 60);
  core.followBuy("aaa");
  near(dev().tokens.aaa.costUsd, 160);
  for (const t of ["b", "c"]) {
    buy(t, 500);
    core.followBuy(t);
  }
  assert.equal(dev().tokens.c, undefined);
  assert.match(notes.at(-1), /skipped C: not enough money/);
});

test("his own real coins are never copied, the simulated ones are", () => {
  blocked = () => true;
  buy("pwe");
  core.followBuy("pwe");
  assert.ok(dev().tokens.pwe);
  paper.useBook("pwe.paper.solana.pakwone", "50");
  buy("pwe");
  core.followBuy("pwe");
  assert.equal(dev(`${dc.BOOK_PREFIX}1.solana`), null);
});

test("a refund or a reset of Auto's account gives the cost back, no win or loss", () => {
  for (const t of ["aaa", "bbb"]) {
    buy(t);
    core.followBuy(t);
  }
  paper.refund("aaa", 2n * E18, "⌛ ended");
  assert.deepEqual(Object.keys(dev().tokens), ["bbb"]);
  core.sweep(true);
  assert.ok(dev().tokens.bbb, "still held by Auto");
  paper.reset();
  core.sweep(true);
  const b = dev();
  assert.deepEqual(b.tokens, {});
  assert.equal(b.closed.length, 0);
  near(Number(b.eth) / 1e18, 10);
});

test("open P&L follows Auto's own trade", () => {
  buy("aaa");
  core.followBuy("aaa");
  const [r] = core.rows(true, () => 200); // Auto's $200 is now $400
  near(r.open[0].pnl, 49.5 * 2 * 0.99 - 50);
  const [u] = core.rows(true, () => undefined);
  assert.equal(u.open[0].pnl, null);
});

test("each kind of money has its own book", () => {
  const b = (k) => dc.bookFor(1, k)?.slice(dc.BOOK_PREFIX.length);
  assert.equal(b("pwe.paper"), "1.base");
  assert.equal(b("pwe.paper.pakwone"), "1.base");
  assert.equal(b("pwe.paper.solana"), "1.solana");
  assert.equal(b("pwe.paper.sim.base.pwe10"), "1.sim.base");
  assert.equal(b("something"), undefined);
});

test("only a public address is ever kept", () => {
  const sol = "So11111111111111111111111111111111111111112";
  assert.equal(dc.addressProblem(sol), "");
  assert.equal(dc.addressProblem(`0x${"a".repeat(40)}`), "");
  for (const bad of [
    "apple banana cherry dog egg fish goat hat ice jam kite lamp",
    "5".repeat(88), // a Solana private key's length
    `0x${"a".repeat(64)}`, // an Ethereum private key's length
  ]) {
    assert.ok(dc.addressProblem(bad));
    assert.equal(dc.readWallets([{ id: 1, address: bad }])[0].address, "");
  }
  assert.equal(dc.readWallets([{ id: 1, usd: 9999 }])[0].usd, dc.USD_MAX);
});
