import { test } from "node:test";
import assert from "node:assert/strict";
import { hummingbird, planFor, NAME } from "../js/strategy.js";

const setup = (status, extra = {}) => ({
  low: 1,
  high: 2,
  movePct: 100,
  zoneTop: 1.672,
  zoneBottom: 1.374,
  status,
  signal: status === "signal" ? { time: 10, price: 1.6 } : null,
  ...extra,
});
const rows = Array.from({ length: 12 }, (_, i) => ({
  time: i + 1,
  open: 1,
  high: 1,
  low: 1,
  close: 1,
}));

test("targets and stop come from the move", () => {
  const p = planFor({ low: 1, high: 2, entry: 1.6 });
  assert.equal(p.tp1, 1.8);
  assert.equal(p.tp2, 2);
  assert.ok(Math.abs(p.tp3 - 2.618) < 1e-9);
  assert.ok(Math.abs(p.stop - 1.214) < 1e-9);
});

test("phases move from scout to hover to dart", () => {
  assert.equal(hummingbird({ rows }).phase, "scout");
  assert.equal(
    hummingbird({ rows, setups: [setup("building")] }).phase,
    "push",
  );
  assert.equal(
    hummingbird({ rows, setups: [setup("waiting")] }).phase,
    "hover",
  );
  assert.equal(
    hummingbird({ rows, setups: [setup("signal")] }).phase,
    "hover-zone",
    "no confirmation yet",
  );
  const r = hummingbird({
    rows,
    setups: [setup("signal")],
    flashes: [{ time: 11, side: "buy", price: 1.6 }],
    score: 80,
  });
  assert.equal(r.phase, "dart");
  assert.ok(r.buy);
  assert.equal(r.name, NAME);
  assert.equal(r.plan.entry, 1.6);
});

test("a weak scorecard waits for a review, and a reviewed coin can dart", () => {
  const args = {
    rows,
    setups: [setup("signal")],
    flashes: [{ time: 10, side: "buy" }],
    score: 30,
  };
  assert.equal(hummingbird(args).phase, "review");
  assert.equal(hummingbird({ ...args, reviewed: true }).phase, "dart");
});

test("a close below the zone is a skip", () => {
  assert.equal(
    hummingbird({ rows, setups: [setup("cancelled")] }).phase,
    "skip",
  );
});

test("JEV Sophonics is optional unless required", () => {
  const base = {
    rows,
    setups: [setup("signal")],
    ha: [{ open: 1, close: 1.2, low: 1, high: 1.2 }],
    score: 80,
  };
  assert.equal(hummingbird(base).steps.length, 6); // no Sophonics step when off
  const weak = { score: 25, hits: ["Fib 61.8%"], require: false };
  let r = hummingbird({ ...base, sopho: weak });
  assert.equal(r.phase, "dart");
  assert.equal(r.steps.find((s) => s.label.startsWith("JEV")).state, "todo");
  r = hummingbird({ ...base, sopho: { ...weak, require: true } });
  assert.equal(r.phase, "hover-zone");
  assert.equal(r.buy, false);
  r = hummingbird({ ...base, sopho: { score: 75, hits: [], require: true } });
  assert.equal(r.phase, "dart");
  assert.equal(r.steps.find((s) => s.label.startsWith("JEV")).state, "done");
});

test("the plan carries the entry signal's time", () => {
  assert.equal(
    planFor({ low: 1, high: 2, entry: 1.6, time: 42 }).entryTime,
    42,
  );
  assert.equal(planFor({ low: 1, high: 2, entry: 1.6 }).entryTime, null);
});

test("overall call weighs every signal", async () => {
  const { overallCall } = await import("../js/strategy.js");
  const rows3 = [1, 2, 3].map((t) => ({ time: t, open: 1, close: 1.1 }));
  const green = [
    { open: 1, close: 1.1 },
    { open: 1.1, close: 1.2 },
  ];
  const red = green.map((c) => ({ open: c.close, close: c.open }));
  let r = overallCall({
    phase: "dart",
    rows: rows3,
    ha: green,
    flashes: [{ time: 3, side: "buy" }],
  });
  assert.equal(r.call, "long");
  assert.equal(r.points, 7);
  assert.equal(r.reasons.find((x) => x.why === "green Heikin Ashi").n, 2);
  r = overallCall({
    rows: rows3,
    ha: red,
    flashes: [{ time: 2, side: "sell" }],
  });
  assert.equal(r.call, "sell");
  assert.equal(overallCall({ rows: rows3 }).call, "wait");
  assert.equal(
    overallCall({ phase: "review", rows: rows3, ha: green, momentum: 9 }).call,
    "review",
  );
});

test("multi-level mode waits only while the longer timeframes trend down", async () => {
  const { overallCall } = await import("../js/strategy.js");
  const base = {
    rows,
    setups: [setup("signal")],
    ha: [{ open: 1, close: 1.2, low: 1, high: 1.2 }],
    score: 80,
  };
  let r = hummingbird({
    ...base,
    mtf: { agree: "down", up: 0, down: 4, total: 4, doubles: 1 },
  });
  assert.equal(r.phase, "hover-zone");
  assert.equal(r.buy, false);
  // Mixed timeframes or a young coin (no longer history) may go ahead.
  for (const mtf of [
    { agree: "mixed", up: 2, total: 4, doubles: 1 },
    { agree: "none", up: 0, total: 0, doubles: 0 },
  ])
    assert.equal(hummingbird({ ...base, mtf }).phase, "dart");
  r = hummingbird({
    ...base,
    mtf: { agree: "up", up: 4, total: 4, doubles: 0 },
  });
  assert.equal(r.phase, "dart");
  const rows3 = [1, 2, 3].map((t) => ({ time: t, open: 1, close: 1.1 }));
  const green = [
    { open: 1, close: 1.1 },
    { open: 1.1, close: 1.2 },
  ];
  const c = overallCall({
    phase: "dart",
    rows: rows3,
    ha: green,
    mtf: { agree: "down", down: 3, total: 4 },
  });
  assert.equal(c.call, "wait");
  assert.equal(
    overallCall({
      phase: "dart",
      rows: rows3,
      ha: green,
      mtf: { agree: "up", up: 4, total: 4, nearDoubles: 1 },
    }).points,
    8,
  );
});

test("profiles step from conservative to aggressive", async () => {
  const { PROFILES } = await import("../js/strategy.js");
  const { low, mid, advanced } = PROFILES;
  assert.ok(low.signals.impulsePct > mid.signals.impulsePct);
  assert.ok(mid.signals.impulsePct > advanced.signals.impulsePct);
  assert.ok(
    +low.signals.size < +mid.signals.size &&
      +mid.signals.size < +advanced.signals.size,
  );
  assert.ok(
    low.stops.stopPct < mid.stops.stopPct &&
      mid.stops.stopPct < advanced.stops.stopPct,
  );
  assert.ok(
    low.signals.maxOpen <= mid.signals.maxOpen &&
      mid.signals.maxOpen <= advanced.signals.maxOpen,
  );
  for (const p of Object.values(PROFILES)) {
    assert.ok(p.signals.retraceMin < p.signals.retraceMax);
    assert.doesNotMatch(p.note, /win rate|guarantee/i);
  }
});
