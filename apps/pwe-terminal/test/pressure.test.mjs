import test from "node:test";
import assert from "node:assert/strict";
import { knownSince, pressureBars } from "../js/pressure.js";

const tr = (at, kind, usd, more = {}) => ({ time: at, kind, usd, ...more });
const rows = [100, 105, 110].map((time) => ({ time }));

test("each candle is dollars bought minus dollars sold", () => {
  const trades = [
    tr(105_000, "buy", 30),
    tr(109_999, "sell", 50),
    tr(110_000, "buy", 7),
    tr(new Date(112_000).toISOString(), "buy", 3),
  ];
  assert.deepEqual(pressureBars(trades, rows, 5, 100_000), [
    { time: 100, buy: 0, sell: 0, net: 0 },
    { time: 105, buy: 30, sell: 50, net: -20 },
    { time: 110, buy: 10, sell: 0, net: 10 },
  ]);
});

test("a candle that is only partly known gets no bar", () => {
  const got = pressureBars([tr(107_000, "buy", 5)], rows, 5, 106_000);
  assert.deepEqual(
    got.map((b) => b.time),
    [110],
  );
  assert.deepEqual(pressureBars([tr(107_000, "buy", 5)], rows, 5, null), []);
});

test("a trade seen by the feed and the live stream counts once", () => {
  const trades = [
    tr(100_000, "buy", 5, { tx: "a", live: true }),
    tr(101_000, "buy", 5, { tx: "a" }),
    // Two swaps of one transaction in the same feed are two trades.
    tr(102_000, "sell", 1, { tx: "b" }),
    tr(102_000, "sell", 2, { tx: "b" }),
  ];
  const [b] = pressureBars(trades, rows, 5, 0);
  assert.equal(b.buy, 5);
  assert.equal(b.sell, 3);
});

test("known since: full reads, short reads and gaps", () => {
  const now = 10 * 86_400_000;
  const read = (...at) =>
    at.map((s) => ({ id: `t${s}`, time: now - s * 1000 }));
  const none = () => false;
  // Fewer trades than an answer holds: that is all there was, a day back.
  assert.equal(knownSince(null, read(1, 2), none, 3, now), now - 86_400_000);
  // A full answer starts at its oldest trade.
  assert.equal(knownSince(null, read(1, 2, 3), none, 3, now), now - 3000);
  // The next one joins on to it.
  const known = (id) => id === "t3";
  assert.equal(
    knownSince(now - 9000, read(1, 2, 3), known, 3, now),
    now - 9000,
  );
  // Or it doesn't, and trades between the two were missed.
  assert.equal(knownSince(now - 9000, read(1, 2, 3), none, 3, now), now - 3000);
  // A labelled old buy, listed out of turn, says nothing about the gap.
  const own = { id: "t900", time: now - 900_000, label: "DEVELOPER" };
  const old = (id) => id === "t900";
  assert.equal(
    knownSince(null, [...read(1, 2, 3), own], none, 3, now),
    now - 3000,
  );
  assert.equal(
    knownSince(now - 9000, [...read(1, 2, 3), own], old, 3, now),
    now - 3000,
  );
});
