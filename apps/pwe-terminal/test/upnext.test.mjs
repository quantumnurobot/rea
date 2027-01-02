import { test } from "node:test";
import assert from "node:assert/strict";
import { readiness, sparkPoints } from "../js/upnext.js";

test("readiness: ready, watch and skip", () => {
  const p = { liquidity: 20_000, change: { m5: 4 } };
  assert.equal(readiness(p, "real").level, "ready");
  assert.equal(readiness(p, null).level, "watch");
  assert.equal(readiness(p, "mixed").level, "watch");
  assert.equal(readiness({ ...p, change: { m5: -2 } }, "real").level, "watch");
  assert.equal(readiness(p, "gibberish").level, "skip");
  assert.equal(
    readiness({ liquidity: 100, change: { m5: 9 } }, "real").level,
    "skip",
  );
});

test("sparkPoints uses candles, else rebuilds a path from % changes", () => {
  const rows = [1, 2, 3, 4, 5].map((c) => ({ close: c }));
  assert.deepEqual(sparkPoints({}, rows), {
    points: [1, 2, 3, 4, 5],
    from: "candles",
  });
  const s = sparkPoints({
    priceUsd: 2,
    change: { h24: 100, h6: 0, h1: 0, m5: 0 },
  });
  assert.equal(s.from, "changes");
  assert.equal(s.points[0], 1);
  assert.equal(s.points.at(-1), 2);
  assert.deepEqual(sparkPoints({}).points, []);
});
