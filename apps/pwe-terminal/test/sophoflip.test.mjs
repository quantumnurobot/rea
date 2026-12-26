import { test } from "node:test";
import assert from "node:assert/strict";
import { flipTest } from "../js/sophoflip.js";

// Candles walking in straight lines through the given turning prices.
function path(points, barsPerLeg = 6) {
  const rows = [];
  let t = 1;
  for (let k = 0; k < points.length - 1; k++) {
    for (let j = 0; j < barsPerLeg; j++) {
      const a = points[k] + ((points[k + 1] - points[k]) * j) / barsPerLeg;
      const b =
        points[k] + ((points[k + 1] - points[k]) * (j + 1)) / barsPerLeg;
      rows.push({
        time: t,
        open: a,
        close: b,
        high: Math.max(a, b),
        low: Math.min(a, b),
        volume: 100 + (t % 7) * 10,
      });
      t++;
    }
  }
  return rows;
}

test("clean zigzag passes both graded checks (up leg)", () => {
  const r = flipTest(path([1, 2, 1.5, 2.5, 2, 3]));
  assert.equal(r.total, 2);
  assert.equal(r.ok, true, JSON.stringify(r.checks));
  assert.equal(r.checks[2].pass, null);
});

test("clean zigzag passes on a down leg", () => {
  const r = flipTest(path([3, 2, 2.5, 1.5, 2, 1]));
  assert.equal(r.leg.up, false);
  assert.equal(r.ok, true, JSON.stringify(r.checks));
});

test("not enough candles gives no verdict", () => {
  const r = flipTest(path([1, 2], 3));
  assert.equal(r.ok, null);
  assert.match(r.reason, /10 candles/);
});

test("score sensitivity reports before and after", () => {
  const r = flipTest(path([1, 2, 1.5, 2.5, 2, 3]));
  const s = r.checks.find((c) => c.name === "Score sensitivity");
  assert.ok(Number.isFinite(s.before) && Number.isFinite(s.after));
});

test("random walks: every verdict comes with a reason", () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let fails = 0;
  for (let n = 0; n < 50; n++) {
    let p = 1;
    const rows = [];
    for (let t = 1; t <= 120; t++) {
      const o = p;
      p = Math.max(0.01, p * (1 + (rnd() - 0.5) * 0.08));
      rows.push({
        time: t,
        open: o,
        close: p,
        high: Math.max(o, p) * (1 + rnd() * 0.01),
        low: Math.min(o, p) * (1 - rnd() * 0.01),
        volume: 50 + rnd() * 100,
      });
    }
    const r = flipTest(rows);
    if (r.ok === false) {
      fails++;
      assert.match(
        r.checks[0].detail + r.checks[1].detail,
        /fragile|did not follow|moved the levels/,
      );
    }
    for (const c of r.checks) assert.ok(typeof c.detail === "string");
  }
  console.log(`random walks with a failed check: ${fails}/50`);
});
