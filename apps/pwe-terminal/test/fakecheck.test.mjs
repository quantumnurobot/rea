import test from "node:test";
import assert from "node:assert/strict";
import {
  withCause,
  crowdNo,
  devBuying,
  fakeMarks,
  meetsStrategy,
  placeFakes,
} from "../js/fakecheck.js";

const bars = (closes) =>
  closes.map((close, i) => {
    const open = i ? closes[i - 1] : close;
    return {
      time: 1000 + i,
      open,
      close,
      high: Math.max(open, close) * 1.001,
      low: Math.min(open, close) * 0.999,
      volume: 10,
    };
  });
// Falls to a low, then turns up: 🌊 wave 0 is near candle 21.
const turn = bars([
  ...Array.from({ length: 20 }, (_, i) => 120 - i),
  ...Array.from({ length: 20 }, (_, i) => 101 + i * 1.5),
]);

test("a signal at the turn meets Elliott, one far above it is not a buy", () => {
  const w1 = { elliottMode: "w1" };
  assert.equal(meetsStrategy(turn, 21, "elliott", w1).ok, true);
  const late = meetsStrategy(turn, 35, "elliott", w1);
  assert.equal(late.ok, false);
  assert.match(late.why, /Elliott/);
});

test("a verdict never reads later candles", () => {
  for (const key of ["elliott", "breakout", "pattern", "hummingbird", "ema"])
    for (let i = 30; i < turn.length; i++)
      assert.deepEqual(
        meetsStrategy(turn, i, key),
        meetsStrategy(turn.slice(0, i + 1), i, key),
        `${key} ${i}`,
      );
});

test("too few candles, High-Cap Dip and unknown trades give no verdict", () => {
  assert.equal(meetsStrategy(turn, 3, "elliott").ok, null);
  assert.equal(meetsStrategy(turn, 35, "highcap").ok, null);
  assert.equal(meetsStrategy(turn, 35, "smallport", { mc: null }).ok, null);
  assert.equal(meetsStrategy(turn, 35, "micro", { trades: [] }).ok, null);
});

test("EMA waves: under the lines fails, wave 0 passes, far above fails", () => {
  const down = meetsStrategy(turn, 19, "ema");
  assert.equal(down.ok, false);
  assert.match(down.why, /not above the EMA/);
  const oks = turn.map((_, i) => meetsStrategy(turn, i, "ema").ok);
  assert.ok(oks.includes(true), "wave 0 is a buy");
  assert.equal(oks.at(-1), false);
});

test("the developer is named only for buys in the signal's candles", () => {
  const t = (at, wallet, kind = "buy", tx = `${at}${wallet}`) => ({
    time: new Date(at * 1000).toISOString(),
    wallet,
    kind,
    usd: 50,
    tx,
  });
  const list = [t(1030, "DEV"), t(1030, "DEV"), t(1029, "bob"), t(1010, "dev")];
  assert.deepEqual(devBuying(list, "dev", turn, 31), { n: 1, usd: 50 });
  assert.equal(devBuying(list, "dev", turn, 25), null);
  assert.equal(devBuying(list, null, turn, 31), null);
  assert.equal(devBuying([t(1031, "dev", "sell")], "dev", turn, 31), null);
});

test("the crowd says NO only when someone does and nobody says yes", () => {
  const q = (sentiment, craze, x) => [
    { key: "sentiment", state: sentiment },
    { key: "craze", state: craze },
    { key: "x", state: x },
    { key: "funny", state: "good" },
  ];
  assert.equal(crowdNo(q("bad", "weak", "unknown")), "SENTIMENT SAYS NO");
  assert.equal(crowdNo(q("bad", "weak", "bad")), "SENTIMENT + X SAY NO");
  assert.equal(crowdNo(q("bad", "good", "unknown")), "");
  assert.equal(crowdNo(q("unknown", "unknown", "unknown")), "");
  assert.equal(crowdNo(q("weak", "weak", "unknown")), "");
});

test("marks: failed rules, a NO from the crowd, the strategy's own buys", () => {
  const t = (i) => turn[i].time;
  const run = (o) =>
    fakeMarks(turn, {
      times: [t(5), t(10), t(20)],
      own: [t(9)],
      verdict: (i) => (i === 5 ? { ok: null } : { ok: false, why: "rule" }),
      ...o,
    });
  const a = run({ dev: () => ({ n: 1, usd: 50 }) });
  assert.deepEqual(
    a.map((m) => m.i),
    [20],
    "5 can't be judged and 10 follows the strategy's own buy",
  );
  assert.match(a[0].lines[0], /^DEVELOPER BUYING \$50/);
  const b = run({ crowd: (x) => (x === t(9) ? "SENTIMENT SAYS NO" : "") });
  assert.deepEqual(
    b.map((m) => m.i),
    [9, 20],
  );
});

test("marks don't overlap and the newest keeps its place", () => {
  const box = { width: 400, height: 300 };
  const s = Array.from({ length: 6 }, () => ({ x: 200, y: 50, w: 70, h: 28 }));
  const at = placeFakes(s, box);
  assert.equal(at.at(-1).top, 76);
  assert.equal(at.filter(Boolean).length, 3);
  // At the bottom of the chart it goes over the candle, and a tiny chart
  // still shows the newest one.
  const low = placeFakes([{ x: 200, y: 290, up: 250, w: 70, h: 28 }], box)[0];
  assert.equal(low.top, 196);
  const tiny = placeFakes([{ x: 50, y: 30, up: 20, w: 70, h: 28 }], {
    width: 100,
    height: 60,
  });
  assert.ok(tiny[0]);
});

test("a legit cause is on every mark, a missing one only on the newest", () => {
  const marks = [{ time: 1 }, { time: 2 }];
  const yes = withCause(marks, { ok: true, text: "LEGIT CAUSE 2 OF 3" });
  assert.ok(yes.every((m) => m.cause.ok));
  const no = withCause(marks, { ok: false, text: "CAUSE UNKNOWN" });
  assert.deepEqual(no.map((m) => !!m.cause), [false, true]);
  assert.deepEqual(withCause(marks, null), marks);
});
