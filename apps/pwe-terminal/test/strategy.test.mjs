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
