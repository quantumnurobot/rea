import { test } from "node:test";
import assert from "node:assert/strict";
import { computeLevels, weekStart, rsi, strength } from "../js/levels.js";

const DAY = 86400;
// 2026-12-17 (Thursday) 12:00 UTC
const now = Date.UTC(2026, 11, 17, 12) / 1000;
const d = (daysAgo, high, low) => {
  const t = Math.floor(now / DAY) * DAY - daysAgo * DAY;
  return { time: t, open: low, high, low, close: high };
};

test("weekStart is Monday 00:00 UTC", () => {
  assert.equal(weekStart(now), Date.UTC(2026, 11, 14) / 1000);
});

test("levels: today, previous day, this week and last week", () => {
  const daily = [
    d(8, 50, 40), // Tue last week
    d(5, 80, 30), // Sat last week
    d(3, 60, 45), // Mon
    d(1, 70, 55), // Wed (previous day)
    d(0, 66, 58), // today
  ];
  const L = computeLevels(daily, 64, now);
  assert.deepEqual(L.prevDay, { high: 70, low: 55 });
  assert.deepEqual(L.today, { high: 66, low: 58 });
  assert.deepEqual(L.week, { high: 70, low: 45 });
  assert.deepEqual(L.prevWeek, { high: 80, low: 30 });
  assert.equal(L.abovePdh, false);
  assert.ok(Math.abs(L.dayPos - 0.75) < 1e-9);
  assert.equal(L.lines[0].key, "pwh");
  assert.ok(L.lines.every((l, i, a) => !i || a[i - 1].price >= l.price));
});

test("levels: a coin born today has no previous day", () => {
  const L = computeLevels([d(0, 2, 1)], 2.5, now);
  assert.equal(L.prevDay, null);
  assert.equal(L.prevWeek, null);
  assert.equal(L.today.high, 2.5);
});

test("rsi: rising closes read high, falling low", () => {
  const up = Array.from({ length: 30 }, (_, i) => ({
    close: 10 + i + (i % 3 === 0 ? -0.5 : 0),
  }));
  const dn = up.map((r) => ({ close: 100 - r.close }));
  assert.ok(rsi(up) > 70);
  assert.ok(rsi(dn) < 30);
  assert.equal(rsi(up.slice(0, 5)), null);
});

test("strength averages its parts", () => {
  const s = strength({
    vsIndex: 20,
    rsi: 70,
    momentum: 0.8,
    buyShare: 0.7,
    dayPos: 0.9,
  });
  assert.equal(s.label, "Strong");
  assert.equal(strength({ rsi: 20, momentum: -0.9 }).label, "Weak");
  assert.equal(strength({}), null);
});
