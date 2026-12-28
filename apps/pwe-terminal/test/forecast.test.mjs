import test from "node:test";
import assert from "node:assert/strict";
import {
  FEATURES,
  features,
  forecast,
  outcomeOf,
  ForecastLog,
  edgeOf,
  avoid,
  HORIZON_MS,
  forecastLine,
} from "../js/forecast.js";

const NOW = Date.parse("2026-12-25T20:00:00Z");
const coin = (o = {}) => ({
  pool: "P",
  dex: "pumpswap",
  token: { address: "T", symbol: "T" },
  priceUsd: 1,
  liquidity: 20_000,
  marketCap: 100_000,
  createdAt: new Date(NOW - 20 * 60_000).toISOString(),
  change: { m5: 10, h1: 30 },
  volume: { m5: 3_000, h1: 20_000 },
  txns: { m5: { buys: 40, sells: 20 }, h1: { buys: 200, sells: 150 } },
  ...o,
});
const N = FEATURES.length;
// A model that reads only the buy share, so the direction is known.
const model = (w = 3) => {
  const W = [0, 1, 2, 3].map(() => Array(N).fill(0));
  const k = FEATURES.indexOf("share");
  W[0][k] = w; // up
  W[2][k] = -w; // down
  return {
    mean: Array(N).fill(0),
    sd: Array(N).fill(1),
    w: W,
    b: [0, 0, 0, -1],
    base: { up: 0.2, flat: 0.3, down: 0.3, rug: 0.2 },
    skill: 0.1,
    lo: Array(N).fill(-1e9),
    hi: Array(N).fill(1e9),
  };
};

test("features are finite numbers, also for a coin with nothing known", () => {
  for (const p of [coin(), { pool: "x" }, coin({ liquidity: null })]) {
    const f = features(p, null, NOW);
    assert.equal(f.length, N);
    assert.ok(f.every(Number.isFinite), JSON.stringify(f));
  }
});

test("the four chances add up to 1", () => {
  const f = forecast(coin(), { model: model(), now: NOW });
  assert.ok(Math.abs(f.up + f.flat + f.down + f.rug - 1) < 1e-9);
});

test("more buyers raises the chance of going up when the model says so", () => {
  const at = (buys, sells) =>
    forecast(coin({ txns: { m5: { buys, sells }, h1: { buys, sells } } }), {
      model: model(),
      now: NOW,
    });
  assert.ok(at(50, 10).up > at(10, 50).up);
  assert.ok(at(50, 10).down < at(10, 50).down);
});

test("no trades in 5 minutes: no forecast instead of a made-up one", () => {
  const p = coin({ txns: { m5: { buys: 0, sells: 0 }, h1: {} } });
  assert.equal(forecast(p, { model: model(), now: NOW }), null);
});

test("confidence: low when inputs are missing or unlike the recorded coins", () => {
  const ok = forecast(coin(), { model: model(), now: NOW });
  assert.equal(ok.confidence, "medium");
  const miss = forecast(coin({ change: {}, createdAt: null }), {
    model: model(),
    now: NOW,
  });
  assert.equal(miss.confidence, "low");
  const m = model();
  m.hi = Array(N).fill(-1e8);
  assert.equal(forecast(coin(), { model: m, now: NOW }).confidence, "low");
});

test("confidence follows how earlier forecasts turned out here", () => {
  const f = (live) => forecast(coin(), { model: model(), now: NOW, live });
  assert.equal(f({ n: 80, skill: 0.08 }).confidence, "high");
  assert.equal(f({ n: 80, skill: -0.05 }).confidence, "low");
  assert.equal(f({ n: 5, skill: -0.5 }).confidence, "medium"); // too few yet
});

test("a model without tested skill never gets past low", () => {
  const m = { ...model(), skill: 0 };
  assert.equal(
    forecast(coin(), { model: m, now: NOW, live: { n: 99, skill: 0.2 } })
      .confidence,
    "low",
  );
});

test("outcomes: up, flat, down, and a crash counts even if it recovers", () => {
  const start = { px: 1, liq: 10_000 };
  const o = (path, end) => outcomeOf(start, path, end);
  assert.equal(o([{ px: 1.02 }], { px: 1.2 }), "up");
  assert.equal(o([{ px: 1.02 }], { px: 1.01 }), "flat");
  assert.equal(o([{ px: 0.9 }], { px: 0.8 }), "down");
  assert.equal(o([{ px: 0.45 }], { px: 1.3 }), "rug");
  assert.equal(o([{ px: 1, liq: 500 }], { px: 1, liq: 500 }), "rug");
});

test("the log scores a forecast once its time is up, never before", () => {
  const log = new ForecastLog();
  const f = { up: 0.7, flat: 0.1, down: 0.1, rug: 0.1 };
  const base = { up: 0.25, flat: 0.25, down: 0.25, rug: 0.25 };
  log.note(coin(), f, base, NOW);
  log.see(coin({ priceUsd: 1.3 }), NOW + HORIZON_MS - 60_000);
  assert.equal(log.stats().n, 0);
  log.see(coin({ priceUsd: 1.3 }), NOW + HORIZON_MS + 1000);
  const s = log.stats();
  assert.equal(s.n, 1);
  assert.equal(s.hits.up, 1);
  assert.ok(s.skill > 0, "a good forecast beats the averages");
});

test("the log counts a coin once per window, and drops ones it lost sight of", () => {
  const log = new ForecastLog();
  const f = { up: 0.4, flat: 0.2, down: 0.2, rug: 0.2 };
  log.note(coin(), f, f, NOW);
  log.note(coin(), f, f, NOW + 30_000);
  assert.equal(log.waiting().length, 1);
  assert.deepEqual(log.due(NOW + HORIZON_MS + 1), ["P"]);
  log.see(coin(), NOW + HORIZON_MS * 2);
  assert.equal(log.stats().n, 0, "a price far too late is no result");
  assert.equal(log.stats().lost, 1);
});

test("the log survives a reload", () => {
  const log = new ForecastLog();
  const f = { up: 0.4, flat: 0.2, down: 0.2, rug: 0.2 };
  log.note(coin(), f, f, NOW);
  log.see(coin({ priceUsd: 2 }), NOW + HORIZON_MS + 1);
  const back = new ForecastLog(JSON.parse(JSON.stringify(log)));
  assert.deepEqual(back.stats(), log.stats());
});

test("Auto's order prefers up and punishes crash risk", () => {
  const e = (up, down, rug) => edgeOf({ up, down, rug, flat: 0 });
  assert.ok(e(0.5, 0.2, 0.05) > e(0.4, 0.2, 0.05));
  assert.ok(e(0.4, 0.2, 0.05) > e(0.45, 0.1, 0.3));
});

test("Auto avoids a coin only on a clear crash risk it can rely on", () => {
  const m = { ...model(), rugCut: 0.4 };
  const f = (rug, confidence) => ({ up: 0.3, rug, confidence });
  assert.equal(avoid(f(0.5, "medium"), m), true);
  assert.equal(avoid(f(0.5, "low"), m), false);
  assert.equal(avoid(f(0.3, "high"), m), false);
  assert.equal(avoid(null, m), false);
});

test("on a chain it never learned from, the confidence stays low", () => {
  const f = forecast(coin(), { model: model(), now: NOW, foreign: true });
  assert.equal(f.confidence, "low");
  assert.match(f.why, /Solana/);
});

test("the line shows three chances, rounded, and the confidence", () => {
  const f = {
    up: 0.124,
    flat: 0.6,
    down: 0.076,
    rug: 0.2,
    confidence: "medium",
  };
  assert.equal(forecastLine(f), "▲ 12% · ▼ 8% · 💥 20% · medium");
  assert.equal(
    forecastLine({ ...f, rug: 0.002 }),
    "▲ 12% · ▼ 8% · 💥 <1% · medium",
  );
  assert.equal(forecastLine(null), "");
});
