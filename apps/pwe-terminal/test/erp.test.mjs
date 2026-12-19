import { test } from "node:test";
import assert from "node:assert/strict";
import { entryResponse, erpEntries } from "../js/erp.js";

const rows = [100, 110, 120, 115, 90, 80, 85, 100, 105].map((close, i) => ({
  time: 1000 + i * 60,
  close,
}));

test("profile splits winners and losers and reports edge", () => {
  // Entry at 100 (wins: 120 after 2), entry at 120 (loses: 90 after 2).
  const r = entryResponse(rows, [{ time: 1000 }, { time: 1120 }], {
    window: 2,
  });
  assert.equal(r.n, 2);
  assert.equal(r.wins, 1);
  assert.equal(r.winRate, 0.5);
  assert.deepEqual(
    r.win.map((v) => Math.round(v)),
    [0, 10, 20],
  );
  assert.deepEqual(
    r.loss.map((v) => Math.round(v)),
    [0, -4, -25],
  );
  assert.equal(Math.round(r.edge * 10) / 10, -2.5);
  assert.equal(r.winPeak.k, 2);
  assert.equal(r.lossTrough.k, 2);
});

test("flip reads entries as shorts; sell flashes are shorts", () => {
  const long = entryResponse(rows, [{ time: 1120 }], { window: 2 });
  const flip = entryResponse(rows, [{ time: 1120 }], { window: 2, flip: true });
  const sell = entryResponse(rows, [{ time: 1120, side: "sell" }], {
    window: 2,
  });
  assert.equal(Math.round(flip.edge), -Math.round(long.edge));
  assert.equal(Math.round(sell.edge), Math.round(flip.edge));
});

test("signal times map onto the candle that holds them", () => {
  const e = erpEntries(rows, {
    setups: [{ signal: { time: 1130 } }, { signal: null }],
    flashes: [{ time: 1240, side: "sell" }],
  });
  assert.deepEqual(
    e.map((x) => [x.time, x.side]),
    [
      [1120, "buy"],
      [1240, "sell"],
    ],
  );
  assert.equal(erpEntries(rows, { mode: "every" }).length, rows.length);
});
