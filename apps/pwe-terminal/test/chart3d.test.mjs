import test from "node:test";
import assert from "node:assert/strict";
import {
  beadSize,
  buyMarks,
  priceScale,
  planLevels,
  layoutCandles,
} from "../js/chart3d.js";

test("priceScale is log: a 2x move is the same height anywhere", () => {
  const s = priceScale([1, 2, 4], 10);
  assert.equal(s.y(1), 0);
  assert.equal(s.y(4), 10);
  assert.ok(Math.abs(s.y(2) - 5) < 1e-9);
  assert.equal(s.y(NaN), 0);
});

test("priceScale handles a flat or empty range", () => {
  const s = priceScale([3, 3]);
  assert.ok(s.max > s.min);
  assert.equal(priceScale([]).y(5), 0);
});

test("planLevels merges levels on the same price and drops bad ones", () => {
  const L = planLevels({
    high: 2,
    low: 1,
    entry: 1.5,
    stop: 0.9,
    tp1: 1.8,
    tp2: 2,
    tp3: 2.6,
  });
  const tp2 = L.find((l) => l.key === "tp2");
  assert.match(tp2.label, /TP2 · Ceiling/);
  assert.equal(L.filter((l) => l.price === 2).length, 1);
  assert.match(L.find((l) => l.price === 1.5).label, /ENTRY · 50%|50% · ENTRY/);
  assert.deepEqual(planLevels(null), []);
  assert.equal(planLevels({ tp1: NaN, entry: 1, stop: -1 }).length, 1);
});

test("layoutCandles centers on x and sizes depth by volume", () => {
  const rows = [
    { time: 1, open: 1, high: 2, low: 1, close: 2, volume: 10 },
    { time: 2, open: 2, high: 2, low: 1, close: 1, volume: 5 },
    { time: 3, open: 1, high: 2, low: 1, close: 1.5, volume: 0 },
  ];
  const C = layoutCandles(rows, priceScale([1, 2]));
  assert.equal(C[1].x, 0);
  assert.ok(C[0].x < 0 && C[2].x > 0);
  assert.ok(C[0].depth > C[1].depth && C[1].depth > C[2].depth);
  assert.equal(C[0].tower, 3);
  assert.equal(C[0].up, true);
  assert.equal(C[1].up, false);
});

test("buy zone only keeps the entry and the buys, and drops the rest", () => {
  const plan = { high: 2, low: 1, entry: 1.4, stop: 1.2, tp1: 1.8, tp2: 2 };
  const L = planLevels(plan, { buyOnly: true });
  assert.deepEqual(
    L.map((l) => l.key),
    ["entry"],
  );
  assert.match(L[0].label, /BUY ZONE/);
  // No stop means the plan doesn't pay: no zone to show.
  assert.deepEqual(planLevels({ ...plan, stop: null }, { buyOnly: true }), []);
  assert.deepEqual(planLevels(null, { buyOnly: true }), []);
  const marks = buyMarks([
    { position: "belowBar", text: "ENTRY BUY" },
    { position: "belowBar", text: "" },
    { position: "aboveBar", text: "YOU SELL" },
  ]);
  assert.deepEqual(
    marks.map((m) => m.text),
    ["ENTRY BUY"],
  );
  assert.ok(beadSize(1000) > beadSize(10));
  assert.equal(beadSize(undefined), beadSize(1));
});
