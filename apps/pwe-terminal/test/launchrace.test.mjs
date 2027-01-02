import test from "node:test";
import assert from "node:assert/strict";
import { LaunchRace, RACE, launchNo, readLaunch } from "../js/launchrace.js";

const T = 1_800_000_000_000;
const coin = (o = {}) => ({
  mint: "M1",
  symbol: "NEW",
  at: T - 5000,
  px: 1,
  liq: 4000,
  buys: 12,
  sells: 2,
  traders: 9,
  devMints: 0,
  ...o,
});
const race = (o = {}) => new LaunchRace({ rand: () => 1, ...o });
const at = (r, s, px, liq = 4000) =>
  r.prices({ M1: { px, liq } }, T + s * 1000);

test("reads Jupiter's newest-coins row", () => {
  const c = readLaunch({
    id: "M",
    symbol: "A",
    usdPrice: 0.5,
    liquidity: 900,
    firstPool: { createdAt: "2026-12-28T21:03:47Z" },
    stats5m: { numBuys: 4, numTraders: 3 },
    audit: { freezeAuthorityDisabled: false, devMints: 7 },
  });
  assert.equal(c.buys, 4);
  assert.equal(c.sells, 0);
  assert.equal(c.devMints, 7);
  assert.equal(c.freezable, true);
  assert.equal(readLaunch({ id: "M" }), null);
});

test("buys only young coins with enough buyers", () => {
  assert.equal(launchNo(coin(), T), "");
  assert.match(launchNo(coin({ at: T - 31_000 }), T), /older/);
  assert.match(launchNo(coin({ freezable: true }), T), /freeze/);
  assert.match(launchNo(coin({ traders: 1 }), T), /traders/);
  assert.match(launchNo(coin({ sells: 9 }), T), /sells/);
  assert.match(launchNo(coin({ px: 0 }), T), /price/);
});

test("a price that ran 10% fills at 20% slippage and not at 1%", () => {
  const r = race();
  r.launches([coin()], T);
  assert.equal(r.orders.length, 2);
  at(r, 2, 1.1); // too soon to be the fill
  assert.equal(r.books.s20.open.length, 0);
  at(r, 5, 1.1);
  assert.equal(r.books.s20.open.length, 1);
  assert.equal(r.books.s1.open.length, 0);
  assert.ok(r.books.s20.open[0].entry > 1.1);
  // Tried again from the new price, which now stands still.
  at(r, 16, 1.1);
  assert.equal(r.books.s1.open.length, 1);
});

test("a price that keeps running is missed after three tries", () => {
  const r = race();
  r.launches([coin()], T);
  for (const [s, px] of [
    [5, 1.1],
    [10, 1.21],
    [15, 1.33],
  ])
    at(r, s, px);
  assert.equal(r.books.s1.missed, 1);
  assert.equal(r.sum("s1").tries, 1);
});

test("the money adds up after a round trip at a flat price", () => {
  const r = race();
  r.launches([coin()], T);
  at(r, 12, 1);
  at(r, 12 + 601, 1); // time limit
  at(r, 12 + 612, 1);
  for (const id of ["s1", "s20"]) {
    const b = r.books[id];
    assert.equal(b.closed.length, 1);
    assert.ok(b.closed[0].pnlUsd < 0); // the costs
    assert.ok(Math.abs(b.cash - RACE.startUsd - b.closed[0].pnlUsd) < 1e-9);
  }
});

test("a stop sells at the later, lower price", () => {
  const r = race();
  r.launches([coin()], T);
  at(r, 12, 1);
  at(r, 15, 0.5);
  assert.equal(r.books.s20.closed.length, 0);
  at(r, 20, 0.2);
  assert.match(r.books.s20.closed[0].why, /stop loss/);
  assert.ok(r.books.s20.closed[0].backUsd < 6);
});

test("a sandwich costs the wide account more", () => {
  const r = race({ rand: () => 0, cfg: { tradeUsd: 200, poolShare: 1 } });
  r.launches([coin()], T);
  at(r, 12, 1);
  assert.ok(r.books.s20.open[0].sandwichPct > r.books.s1.open[0].sandwichPct);
});

test("one buy per coin, no more than five at once, none while held back", () => {
  const r = race();
  r.launches([coin()], T, false);
  assert.equal(r.orders.length, 0);
  const many = [...Array(8)].map((_, i) => coin({ mint: `M${i}` }));
  r.launches(many, T);
  r.launches(many, T + 1000);
  assert.equal(r.orders.filter((o) => o.lane === "s20").length, 5);
});

test("a repeated reading is not a fill, and a missing price changes nothing", () => {
  const r = race();
  r.launches([coin()], T);
  r.launches([coin()], T + 5000); // the same cached list again
  assert.equal(r.books.s20.open.length, 0);
  r.launches([coin({ px: 0 })], T + 6000);
  at(r, 7, 1.05);
  assert.equal(r.books.s20.open.length, 1);
  assert.ok(Number.isFinite(r.books.s20.open[0].qty));
  r.launches([coin({ px: 0, liq: 0 })], T + 8000);
  assert.equal(r.books.s20.open[0].px, 1.05);
});
