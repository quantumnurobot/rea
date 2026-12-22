// JEV Sophonics flip test: does the geometry respond to the chart the way it should?
//
// Idea borrowed from counterfactual "flip" testing (change one load-bearing fact,
// the answer must change; change an unrelated fact, it must hold). Here:
//   1. Move the swing: push the last leg's end pivot 10% of the leg further out.
//      Fibonacci retracements, extensions and the Gann 1x1 must move by exactly
//      the amount the geometry says, and the pivots must stay the same candles.
//   2. Hold: flatten a candle inside the leg (no new high or low). The Fibonacci
//      and Gann levels must not move at all.
//   3. Score sensitivity (informational): how much the confluence score at the
//      price changes when the swing moves. A big jump means the score is fragile.
//
// This checks that the levels are drawn consistently from the candles. It says
// nothing about whether price will respect them. For study and practice only.

import { analyze } from "./sophonics.js?v=begin1222";

const copy = (rows) => rows.map((r) => ({ ...r }));
const close = (x, y) =>
  Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y));
const samePivots = (p, q) =>
  p.length === q.length &&
  p.every((x, k) => x.i === q[k].i && x.kind === q[k].kind);

// Fib and Gann numbers that come from the last leg.
function legLevels(a) {
  return [
    ...a.fib.retrace.map((f) => ({
      label: `Fib ${f.r * 100}%`,
      price: f.price,
    })),
    ...a.fib.ext.map((f) => ({ label: `Ext ${f.r * 100}%`, price: f.price })),
    { label: "Gann 1x1 per bar", price: a.gann.perBar },
  ];
}

export function flipTest(rows, { nudge = 0.1, price = null } = {}) {
  if (!rows || rows.length < 10)
    return { ok: null, reason: "Needs at least 10 candles.", checks: [] };
  const base = analyze(rows);
  if (!base.fib || !base.gann)
    return { ok: null, reason: "No complete swing leg yet.", checks: [] };
  const pct = base.swingPct; // fixed, so only the candles change
  const { from: A, to: B, up } = base.fib;
  const range = Math.abs(B.price - A.price);
  const bars = Math.max(1, B.i - A.i);
  const at = price ?? rows[rows.length - 1].close;
  const checks = [];

  // 1. Move the swing.
  const d = range * nudge;
  const moved = copy(rows);
  if (up) moved[B.i].high += d;
  else moved[B.i].low = Math.max(moved[B.i].low - d, Number.MIN_VALUE);
  const m = analyze(moved, { swingPct: pct });
  const s = up ? 1 : -1;
  const want = [
    ...base.fib.retrace.map((f) => f.price + s * d * (1 - f.r)),
    ...base.fib.ext.map((f) => f.price + s * d * f.r),
    base.gann.perBar + d / bars,
  ];
  let moveOk = !!m.fib && samePivots(base.pivots, m.pivots);
  const misses = [];
  if (moveOk) {
    const got = legLevels(m);
    got.forEach((g, k) => {
      if (!close(g.price, want[k])) {
        moveOk = false;
        misses.push(g.label);
      }
    });
  }
  checks.push({
    name: "Move the swing",
    pass: moveOk,
    detail: moveOk
      ? `Swing ${up ? "high" : "low"} moved ${(nudge * 100).toFixed(0)}% of the leg; Fib, extensions and Gann followed exactly.`
      : !m.fib || !samePivots(base.pivots, m.pivots)
        ? `Moving the swing ${(nudge * 100).toFixed(0)}% changed which candles are pivots: a nearby swing is borderline, so these levels are fragile.`
        : `Levels did not follow: ${misses.join(", ")}.`,
  });

  // 2. Hold: flatten a candle strictly inside the leg.
  let holdOk = null;
  let holdDetail = "Leg too short to test (needs 3+ candles).";
  if (B.i - A.i >= 2) {
    const k = Math.floor((A.i + B.i) / 2);
    const held = copy(rows);
    const r = held[k];
    const mid = (r.high + r.low) / 2;
    held[k] = { ...r, open: mid, close: mid, high: mid, low: mid };
    const h = analyze(held, { swingPct: pct });
    const before = legLevels(base);
    holdOk =
      !!h.fib &&
      samePivots(base.pivots, h.pivots) &&
      legLevels(h).every((x, j) => close(x.price, before[j].price));
    holdDetail = holdOk
      ? "Flattening a candle inside the leg left every Fib and Gann level in place."
      : "Flattening a candle inside the leg moved the levels.";
  }
  checks.push({ name: "Hold", pass: holdOk, detail: holdDetail });

  // 3. Score sensitivity (no pass/fail).
  const s0 = base.confluence(at).score;
  const s1 = m.confluence(at).score;
  checks.push({
    name: "Score sensitivity",
    pass: null,
    detail:
      s0 === s1
        ? `Confluence score stayed at ${s0} when the swing moved.`
        : `Confluence score went ${s0} → ${s1} when the swing moved: treat it as fragile here.`,
    before: s0,
    after: s1,
  });

  const graded = checks.filter((c) => c.pass !== null);
  return {
    ok: graded.every((c) => c.pass),
    passed: graded.filter((c) => c.pass).length,
    total: graded.length,
    leg: { from: A, to: B, up },
    checks,
  };
}
