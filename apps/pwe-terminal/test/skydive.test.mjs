import test from "node:test";
import assert from "node:assert/strict";
import * as sky from "../js/skydive.js";

const coin = (sym, h1, m5, txns) => ({
  pool: sym,
  token: { symbol: sym, address: sym },
  liquidity: 20_000,
  change: { h1, m5 },
  txns,
});

test("freefall: fast drops and heavy selling, deepest first", () => {
  const sells = { m5: { buys: 2, sells: 18 } };
  const r = sky.freefall([
    coin("UP", 20, 4),
    coin("FAST", -5, -12),
    coin("HEAVY", -25, -1, sells),
    coin("SOFT", -25, -1, { m5: { buys: 15, sells: 5 } }),
  ]);
  assert.deepEqual(
    r.map((x) => x.p.token.symbol),
    ["HEAVY", "FAST"],
  );
  assert.equal(r[0].sellShare, 0.9);
});

const bar = (o, c, extra = 0) => ({
  open: o,
  close: c,
  high: Math.max(o, c) + extra,
  low: Math.min(o, c) - extra,
});

test("jump: drop from the top, floors below, falling vs parachute", () => {
  // Up to 10, dip to 6 (a floor), up to 9, then fall.
  const path = [5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 7, 8, 9, 8.5, 8, 7.5, 7];
  const rows = path.slice(1).map((c, i) => bar(path[i], c, 0.1));
  const j = sky.jump(rows);
  assert.ok(j.drop > 25 && j.drop < 40);
  assert.equal(j.state, "falling");
  assert.ok(j.nextFloor < j.px);
  // 61.8% of the climb 4.9 → 10.1 sits just under the price; the 5.9 low below.
  assert.ok(Math.abs(j.nextFloor - 6.886) < 0.01);
  assert.ok(j.floors.some((f) => Math.abs(f - 6) < 0.12));
  const y = sky.laneY(j.px, j);
  assert.ok(y > 0 && y < 1);
  const up = [...rows, bar(7, 6.2, 0.1), bar(6.2, 6.8, 0.05)];
  assert.equal(sky.jump(up).state, "parachute");
});
