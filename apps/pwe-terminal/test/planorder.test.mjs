import test from "node:test";
import assert from "node:assert/strict";
import {
  COST_PCT,
  costOf,
  MIN_REWARD,
  finishPlan,
  guidePlan,
  netGain,
} from "../js/planorder.js";

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test("the gain is what the 25/25/50 sells bring in, less the costs", () => {
  near(netGain(100, [110, 120, 130]), 2.5 + 5 + 15 - COST_PCT);
});

test("a plan that pays keeps the stop the chart gives", () => {
  const r = finishPlan({
    entry: 100,
    tps: [120, 140, 160],
    chartStop: 85,
    capPct: 20,
  });
  assert.equal(r.ok, true);
  near(r.stop, 85);
  near(r.riskPct, 15);
  near(r.reward, r.gainPct / 15);
});

test("no profit after costs: no stop is set and the plan says so", () => {
  const r = finishPlan({ entry: 100, tps: [101, 101.5, 102], chartStop: 95 });
  assert.equal(r.ok, false);
  assert.equal(r.stop, null);
  assert.match(r.why, /costs/);
});

test("targets that aren't above the entry are refused", () => {
  assert.equal(finishPlan({ entry: 100, tps: [90, 120, 140] }).ok, false);
  assert.equal(finishPlan({ entry: 0, tps: [1, 2, 3] }).ok, false);
});

test("the stop never goes past the safety cap", () => {
  const r = finishPlan({
    entry: 100,
    tps: [200, 300, 400],
    chartStop: 40,
    capPct: 20,
  });
  near(r.stop, 80);
  near(finishPlan({ entry: 100, tps: [200, 300, 400], capPct: 20 }).stop, 80);
});

test("the stop moves closer when the targets don't pay for a wide one", () => {
  const r = finishPlan({
    entry: 100,
    tps: [106, 112, 118],
    chartStop: 82,
    capPct: 20,
  });
  assert.equal(r.ok, true);
  near(r.reward, MIN_REWARD);
  assert.ok(r.stop > 82);
});

test("a stop inside the coin's normal swings isn't a stop: not worth it", () => {
  const r = finishPlan({
    entry: 100,
    tps: [106, 112, 118],
    chartStop: 82,
    capPct: 20,
    noisePct: 12,
  });
  assert.equal(r.ok, false);
  assert.equal(r.stop, null);
  assert.match(r.why, /swings/);
});

test("a chart stop too close to price is moved out of the noise", () => {
  const r = finishPlan({
    entry: 100,
    tps: [120, 140, 160],
    chartStop: 99.5,
    capPct: 20,
    noisePct: 6,
  });
  near(r.stop, 94);
});

test("a strategy with its own stop rule keeps it", () => {
  const r = finishPlan({
    entry: 100,
    tps: [110, 110, 110],
    chartStop: 70,
    capPct: 20,
    fixed: true,
  });
  assert.equal(r.ok, true);
  near(r.stop, 70);
});

const rows = (px, spread = 1) =>
  px.map((c, i) => ({
    time: i,
    open: c,
    close: c,
    high: c + spread,
    low: c - spread,
  }));

test("with no strategy setup, the coin's own range gives the targets", () => {
  const g = guidePlan(
    rows(Array.from({ length: 60 }, (_, i) => 100 + 10 * Math.sin(i / 5))),
    { price: 100, capPct: 20 },
  );
  const range = 22;
  near(g.tp1, 100 + range / 2, 0.2);
  near(g.tp2, 100 + range, 0.4);
  near(g.tp3, 100 + range * 1.5, 0.6);
  assert.equal(g.check.ok, true);
  assert.ok(g.stop < 100 && g.stop >= 80);
});

test("a flat coin gets no stop because the plan can't pay", () => {
  const g = guidePlan(rows(Array(60).fill(100), 0.2), { price: 100 });
  assert.equal(g.check.ok, false);
  assert.equal(g.stop, null);
});

test("too few candles: no guide", () => {
  assert.equal(guidePlan(rows([1, 2, 3]), { price: 3 }), null);
});

test("a big trade in a small pool costs more, and can make a plan not pay", () => {
  near(costOf(1000, 100_000), COST_PCT + 1.4);
  assert.equal(costOf(1000, 0), COST_PCT);
  const plan = { entry: 100, tps: [110, 120, 130], capPct: 20 };
  assert.equal(finishPlan(plan).ok, true);
  const r = finishPlan({ ...plan, costPct: costOf(1000, 10_000) });
  assert.equal(r.ok, false);
  assert.match(r.why, /costs/);
});
