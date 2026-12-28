import test from "node:test";
import assert from "node:assert/strict";
import { chartTrades, coinPic, placeTags, TAG_H } from "../js/tradetags.js";

const W1 = "7xKpAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA9fQz";
const W2 = "0x1111111111111111111111111111111111112222";
const bars = [{ time: 100 }, { time: 105 }, { time: 110 }];
const T = (o) => ({ time: 106_000, kind: "buy", usd: 50, wallet: W1, ...o });

test("every trade gets wallet, side and amount, not only big holders", () => {
  const L = chartTrades(
    [T({ id: "a" }), T({ id: "b", kind: "sell", wallet: W2, usd: 12.5 })],
    bars,
  );
  assert.equal(L.length, 2);
  assert.deepEqual(L.map((t) => t.text).sort(), [
    "0x11…2222 SELL $12.50",
    "7xKp…9fQz BUY $50.00",
  ]);
});

test("trades land on the candle they happened in", () => {
  const L = chartTrades(
    [
      T({ id: "a", time: new Date(104_900).toISOString() }),
      T({ id: "b", time: 105_000 }),
      T({ id: "c", time: 300_000 }),
      T({ id: "old", time: 99_000 }),
    ],
    bars,
  );
  assert.deepEqual(Object.fromEntries(L.map((t) => [t.id, t.bar])), {
    a: 0,
    b: 1,
    c: 2,
  });
});

test("Renko bricks are matched by the time of their source candle", () => {
  const L = chartTrades(
    [T({ id: "a" })],
    [
      { time: 1, src: 100 },
      { time: 2, src: 105 },
    ],
  );
  assert.equal(L[0].bar, 1);
});

test("the same trade from two feeds is tagged once", () => {
  const L = chartTrades(
    [T({ id: "a", tx: "x" }), T({ id: "b", tx: "x" })],
    bars,
  );
  assert.equal(L.length, 1);
});

test("two trades of one wallet in one transaction-less feed both count", () => {
  assert.equal(chartTrades([T({ id: "a" }), T({ id: "b" })], bars).length, 2);
});

test("newest first, and capped", () => {
  const L = chartTrades(
    [1, 2, 3].map((i) => T({ id: `${i}`, time: 105_000 + i })),
    bars,
    { max: 2 },
  );
  assert.deepEqual(
    L.map((t) => t.id),
    ["3", "2"],
  );
});

test("a trade without a wallet or a size still gets an honest tag", () => {
  const [t] = chartTrades([T({ id: "a", wallet: "", usd: null })], bars);
  assert.equal(t.text, "wallet unknown BUY");
});

const spot = (id, x, y, buy = true) => ({ id, x, y, buy, width: 120 });
const box = { width: 600, height: 400 };
const overlap = (a, b) =>
  a.left < b.left + 120 &&
  b.left < a.left + 120 &&
  Math.abs(a.top - b.top) < TAG_H;

test("tags never cover each other, buys below and sells above", () => {
  const spots = Array.from({ length: 12 }, (_, i) =>
    spot(`${i}`, 300 + i, 200, i % 2 === 0),
  );
  const P = placeTags(spots, box);
  const on = P.filter(Boolean);
  assert.equal(on.length, 12);
  for (const [i, a] of on.entries())
    for (const b of on.slice(i + 1)) assert.ok(!overlap(a, b));
  P.forEach((p, i) => assert.equal(p.top > 200, spots[i].buy));
});

test("tags stay inside the chart and off reserved areas", () => {
  const keep = [{ left: 0, top: 0, width: 200, height: 260 }];
  const [edge, hud] = placeTags(
    [spot("a", 599, 200), spot("b", 190, 200, false)],
    { ...box, keep },
  );
  assert.ok(edge.left + 120 <= 600);
  assert.ok(hud === null || hud.left >= 200 || hud.top >= 260);
});

test("no room gives null (a dot only), never an overlap", () => {
  const P = placeTags(
    Array.from({ length: 40 }, (_, i) => spot(`${i}`, 60, 60)),
    { width: 120, height: 120 },
  );
  assert.ok(P.some((p) => p === null));
  assert.ok(P[0], "the newest one wins the space");
});

test("a tag keeps its row while the chart moves", () => {
  const a = placeTags([spot("a", 300, 200), spot("b", 300, 200)], box);
  const prev = new Map([["b", a[1].row]]);
  const [b] = placeTags([spot("b", 310, 200)], { ...box, prev });
  assert.equal(b.row, a[1].row);
});

test("with addresses hidden a tag keeps the side and the amount only", () => {
  const L = chartTrades([T({ id: "a" })], bars, {
    wallets: false,
    nameOf: () => "Known name",
  });
  assert.equal(L[0].text, "BUY $50.00");
});

test("a busy last candle doesn't take every tag: each candle gets one first", () => {
  const busy = Array.from({ length: 9 }, (_, i) =>
    T({ id: `new${i}`, time: 111_000 + i }),
  );
  const L = chartTrades(
    [...busy, T({ id: "mid", time: 106_000 }), T({ id: "old", time: 101_000 })],
    bars,
    { max: 4 },
  );
  assert.deepEqual(
    L.map((t) => t.id),
    ["new8", "mid", "old", "new7"],
  );
  assert.deepEqual(
    L.map((t) => t.bar),
    [2, 1, 0, 2],
  );
});

test("the coin's picture: its own https logo, else its first letter", () => {
  assert.equal(
    coinPic({ symbol: "CAT", image: "https://x.io/c.png" }),
    "https://x.io/c.png",
  );
  const drawn = coinPic({ symbol: "$cat", image: "javascript:alert(1)" });
  assert.match(drawn, /^data:image\/svg/);
  assert.match(decodeURIComponent(drawn), />C</);
  assert.match(decodeURIComponent(coinPic({ symbol: "<" })), />\?</);
});

test("a labelled trade says its label and gets a tag first", () => {
  const bars = [{ time: 0 }, { time: 60 }];
  const list = [
    { id: "a", time: 5_000, kind: "buy", usd: 10, wallet: "0xabc" },
    {
      id: "b",
      time: 1_000,
      kind: "buy",
      usd: 90,
      wallet: "0xdef",
      label: "DEVELOPER",
    },
    { id: "c", time: 61_000, kind: "sell", usd: 10, wallet: "0xabc" },
  ];
  const [first] = chartTrades(list, bars, { max: 1, wallets: false });
  assert.equal(first.id, "b");
  assert.equal(first.text, "DEVELOPER BUY $90.00");
});
