import assert from "node:assert/strict";
import { test } from "node:test";
import { PriceTrack, earlyFirst, isPrelaunch, stageOf } from "../js/early.js";

const NOW = Date.parse("2026-12-25T16:00:00Z");
const coin = (o = {}) => ({
  pool: o.pool || "P",
  dex: o.dex || "pumpswap",
  priceUsd: o.px ?? 1,
  createdAt: new Date(NOW - (o.ageMin ?? 30) * 60_000).toISOString(),
  change: { m5: o.m5 ?? 0, h1: o.h1 ?? 0 },
  txns: { m5: { buys: o.buys ?? 40, sells: o.sells ?? 15 } },
});
const stage = (o, track) => stageOf(coin(o), track, NOW);

test("a coin that just turned up with more buyers than sellers is rising", () => {
  const s = stage({ m5: 12, h1: 14 });
  assert.equal(s.key, "rising");
  assert.equal(s.out, false);
  assert.match(s.why, /40 buys \/ 15 sells/);
});

test("a rise without buyers behind it doesn't count", () => {
  assert.equal(stage({ m5: 12, h1: 14, buys: 3, sells: 1 }).key, "quiet");
  assert.equal(stage({ m5: 12, h1: 14, buys: 15, sells: 30 }).key, "quiet");
});

test("falling and dead coins are out", () => {
  assert.equal(stage({ m5: -9 }).key, "falling");
  assert.equal(stage({ m5: 1, h1: -35 }).key, "falling");
  assert.equal(stage({ m5: 20, h1: -85 }).key, "dead");
  assert.equal(stage({ buys: 0, sells: 0 }).key, "dead");
  for (const o of [{ m5: -9 }, { m5: 20, h1: -85 }])
    assert.equal(stage(o).out, true);
});

test("a new coin without trades yet isn't dead", () => {
  assert.equal(stage({ buys: 0, sells: 0, ageMin: 1 }).key, "quiet");
});

test("a mild drop that turned up is off the floor, a crash is not", () => {
  assert.equal(stage({ m5: 6, h1: -30 }).key, "floor");
  assert.equal(stage({ m5: 6, h1: -60 }).key, "falling");
});

test("a coin whose push is behind it is not called rising", () => {
  assert.equal(stage({ m5: 20, h1: 900 }).key, "ran");
});

test("the last minute and the top seen beat a green 5-minute figure", () => {
  const up = { m5: 12, h1: 14 };
  assert.equal(stage(up, { last60: -10, offPeak: 10 }).key, "falling");
  assert.equal(stage(up, { last60: 0, offPeak: 40 }).key, "falling");
  assert.equal(stage(up, { last60: 0, offPeak: 80 }).key, "dead");
});

test("a move that started now ranks above one spread over the hour", () => {
  assert.ok(stage({ m5: 15, h1: 15 }).score > stage({ m5: 15, h1: 150 }).score);
});

test("an open-market start ranks ahead of a pre-launch one", () => {
  const up = { m5: 12, h1: 14 };
  const curve = stage({ ...up, dex: "pumpfun" });
  assert.equal(curve.key, "rising");
  assert.equal(curve.pre, true);
  assert.ok(stage(up).rank < curve.rank);
  assert.ok(curve.rank < stage({ m5: 6, h1: -30 }).rank);
});

test("pre-launch is a launchpad's curve, not the open market", () => {
  for (const dex of ["pump-fun", "pumpfun", "meteora-dbc", "raydium-launchlab"])
    assert.equal(isPrelaunch({ dex }), true, dex);
  for (const dex of ["pumpswap", "raydium", "meteora-damm-v2", ""])
    assert.equal(isPrelaunch({ dex }), false, dex);
});

test("PriceTrack reads the last minute and the distance from the top", () => {
  const t = new PriceTrack();
  t.see({ pool: "P", priceUsd: 1 }, NOW);
  assert.deepEqual(t.read("P", NOW), { last60: null, offPeak: 0 });
  t.see({ pool: "P", priceUsd: 2 }, NOW + 30_000);
  t.see({ pool: "P", priceUsd: 1.5 }, NOW + 60_000);
  const r = t.read("P", NOW + 60_000);
  assert.equal(Math.round(r.last60), 50);
  assert.equal(r.offPeak, 25);
  assert.deepEqual(t.read("other"), { last60: null, offPeak: null });
});

test("PriceTrack forgets the oldest coins past its limit", () => {
  const t = new PriceTrack({ max: 2 });
  for (const pool of ["a", "b", "c"]) t.see({ pool, priceUsd: 1 }, NOW);
  assert.deepEqual([...t.by.keys()], ["b", "c"]);
});

test("earlyFirst puts starts first, drops falling coins, keeps his own", () => {
  const pools = [
    coin({ pool: "fall", m5: -20 }),
    coin({ pool: "quiet" }),
    coin({ pool: "rise", m5: 12, h1: 14 }),
    coin({ pool: "held", m5: -20 }),
  ];
  const r = earlyFirst(
    pools,
    (p) => stageOf(p, null, NOW),
    (p) => p.pool === "held",
  );
  assert.deepEqual(
    r.list.map((p) => p.pool),
    ["held", "rise", "quiet"],
  );
  assert.equal(r.hidden, 1);
});
