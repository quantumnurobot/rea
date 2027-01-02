import test from "node:test";
import assert from "node:assert/strict";
import { memeIndex, letters, trend, code, scan } from "../js/pakwone.js";

const P = (m5, h1, h6, h24) => ({ change: { m5, h1, h6, h24 } });

test("memeIndex uses the median, so one huge launch can't swing it", () => {
  const ix = memeIndex([P(1, 2, 3, 4), P(-1, -2, -3, -4), P(0, 10, 20, 5000)]);
  assert.equal(ix.tf.h24.change, 4);
  assert.equal(ix.tf.m5.change, 0);
  assert.ok(Math.abs(ix.tf.h1.breadth - 2 / 3) < 1e-9);
});

test("letters vs USD and vs the index", () => {
  const ix = memeIndex([P(0, 5, 5, 5), P(0, 5, 5, 5), P(0, 5, 5, 5)]);
  const coin = P(-3, 3, 8, 20);
  assert.deepEqual(letters(coin, ix, "usd"), {
    h24: "G",
    h6: "G",
    h1: "G",
    m5: "R",
  });
  assert.deepEqual(letters(coin, ix, "index"), {
    h24: "G",
    h6: "G",
    h1: "R",
    m5: "R",
  });
  assert.equal(letters({ change: { h1: 0.2 } }, ix).h1, "–");
});

test("trend weights the higher timeframes", () => {
  assert.equal(trend({ h24: "G", h6: "G", h1: "R", m5: "R" }).dir, "up");
  assert.equal(trend({ h24: "R", h6: "R", h1: "G", m5: "G" }).dir, "down");
  assert.equal(trend({ h24: "–", h6: "–", h1: "–", m5: "–" }).dir, "flat");
});

test("code: timeframe mode and quote mode", () => {
  const ix = memeIndex([P(0, 5, 0, 0), P(0, 5, 0, 0), P(0, 5, 0, 0)]);
  const coin = P(-2, 3, 0, 0);
  assert.equal(code(coin, ix, "tf"), "GR");
  assert.equal(code(coin, ix, "quote"), "GR"); // +3% USD, but index +5%
  const s = scan([coin, P(2, -3, 0, 0), P(1, 1, 1, 1)]);
  assert.equal(s.rows.length, 3);
  assert.equal(s.counts.GR, 1);
  assert.equal(s.counts.RG, 1);
});

test("replay counts GR and RG and what happened next", async () => {
  const { replay } = await import("../js/pakwone.js");
  // Rising staircase with a dip every 4th candle: GR dips are followed by rises.
  const rows = [];
  let px = 100;
  for (let i = 0; i < 80; i++) {
    px *= i % 4 === 3 ? 0.99 : 1.02;
    rows.push({ close: px });
  }
  const r = replay(rows, { hi: 8, lo: 1, ahead: 3 });
  assert.ok(r.GR.n > 10);
  assert.equal(r.GR.rate, 100);
  assert.equal(r.RG.n, 0);
  assert.ok(r.all.n > r.GR.n);
  assert.equal(replay([]).GR.rate, null);
});

test("pair code: front = coin vs basket, back = USD vs basket", async () => {
  const { code: c } = await import("../js/pakwone.js");
  const up = { tf: { m5: { change: 5 } } }; // memes rising: USD weak (R)
  const down = { tf: { m5: { change: -5 } } }; // memes falling: USD strong (G)
  const coin = (m5) => ({ change: { m5 } });
  assert.equal(c(coin(20), up, "pair"), "GR"); // coin beats basket, USD weak
  assert.equal(c(coin(-15), down, "pair"), "RG"); // coin lags, USD strong
  assert.equal(c(coin(10), down, "pair"), "GG");
  assert.equal(c(coin(-2), up, "pair"), "RR");
});

test("pair code: a flat 5m basket no longer blocks GR", async () => {
  const pak = await import("../js/pakwone.js");
  const index = { tf: { m5: { change: 0.05 }, h1: { change: 0.2 } } };
  const p = { change: { m5: 6, h1: 3 } };
  assert.equal(pak.code(p, index, "pair"), "GR");
  const q = { change: { m5: -6, h1: -3 } };
  assert.equal(pak.code(q, index, "pair"), "RG");
});
