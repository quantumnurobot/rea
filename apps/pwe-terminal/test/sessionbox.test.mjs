import test from "node:test";
import assert from "node:assert/strict";
import { sessionBoxes, findBreak, widen, boxTf } from "../js/sessionbox.js";

// 5m candles over a UTC day; London opens 08:00 local (07:00 UTC in summer,
// 08:00 UTC in winter). 2026-12-18 is winter, so London opens 08:00 UTC.
const day = Date.UTC(2026, 11, 18) / 1000;
function rows(fn) {
  const out = [];
  for (let t = day; t < day + 24 * 3600; t += 300) {
    const c = fn(t);
    out.push({ time: t, open: c, high: c * 1.001, low: c * 0.999, close: c });
  }
  return out;
}

test("London box covers the first 30 minutes and breaks up", () => {
  const lo = day + 8 * 3600;
  const r = rows((t) =>
    t < lo
      ? 1
      : t < lo + 1800
        ? 1 + ((t - lo) / 1800) * 0.1
        : t < lo + 3600
          ? 1.05
          : 1.2,
  );
  const boxes = sessionBoxes(r, {
    lenMin: 30,
    now: day + 24 * 3600,
    sessions: [
      {
        key: "london",
        name: "London",
        flag: "🇬🇧",
        tz: "Europe/London",
        open: 8,
        close: 17,
      },
    ],
  });
  assert.equal(boxes.length, 1);
  const b = boxes[0];
  assert.equal(b.start, lo);
  assert.equal(b.end, lo + 1800);
  assert.ok(b.high < 1.11 && b.high > 1.08);
  assert.ok(b.low < 1);
  assert.equal(b.brk.dir, "up");
  assert.equal(b.brk.time, lo + 3600);
});

test("60-minute box and a downside break", () => {
  const lo = day + 8 * 3600;
  const r = rows((t) => (t < lo + 3600 ? 1 : t < lo + 7200 ? 1.0005 : 0.9));
  const [b] = sessionBoxes(r, {
    lenMin: 60,
    now: day + 24 * 3600,
    sessions: [
      {
        key: "london",
        name: "London",
        flag: "",
        tz: "Europe/London",
        open: 8,
        close: 17,
      },
    ],
  });
  assert.equal(b.end, lo + 3600);
  assert.equal(b.brk.dir, "down");
});

test("launch box from the first candle; forming while inside the window", () => {
  const start = day + 3600;
  const r = rows((t) => 1).filter(
    (x) => x.time >= start && x.time < start + 900,
  );
  const boxes = sessionBoxes(r, {
    lenMin: 30,
    now: start + 900,
    launchAt: start,
    sessions: [],
  });
  assert.equal(boxes.length, 1);
  assert.equal(boxes[0].kind, "launch");
  assert.equal(boxes[0].forming, true);
  assert.equal(boxes[0].brk, null);
});

test("the forming candle is not a break; widen follows finer candles", () => {
  const box = { start: 0, end: 100, until: 1000, high: 2, low: 1 };
  const r = [
    { time: 50, high: 2.5, low: 0.8, close: 1.5 },
    { time: 120, high: 3, low: 1, close: 3 },
  ];
  assert.equal(findBreak(box, r), null);
  assert.equal(findBreak(box, r, { closedOnly: false }).dir, "up");
  const w = widen(box, r);
  assert.equal(w.high, 2.5);
  assert.equal(w.low, 0.8);
});

test("timeframes: seconds, 1m, 2m, 5m only", () => {
  for (const tf of ["1s", "15s", "30s", "1m", "2m", "5m"])
    assert.ok(boxTf(tf), tf);
  for (const tf of ["15m", "1h", "1d"]) assert.ok(!boxTf(tf), tf);
});
