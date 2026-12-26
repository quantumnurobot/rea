import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateLaunch, scoreNarrative } from "../js/launch.js";

const series = (list) =>
  list.map(([o, h, l, c, v], i) => ({
    time: i * 60,
    open: o,
    high: h,
    low: l,
    close: c,
    volume: v,
  }));
// Launch at 1.0, push to 3.0 (+200%), pull back toward the 1.0 floor.
const push = [
  [1, 1.05, 0.95, 1.02, 10],
  [1.02, 1.8, 1.0, 1.75, 50],
  [1.75, 3.0, 1.7, 2.8, 80],
  [2.8, 2.85, 2.2, 2.3, 30],
  [2.3, 2.35, 1.8, 1.85, 20],
  [1.85, 1.9, 1.6, 1.7, 10],
];

test("waits while the push is still making highs", () => {
  assert.equal(evaluateLaunch(series(push.slice(0, 3))).state, "pushing");
});

test("no first push, no setup", () => {
  const flat = series([
    [1, 1.1, 0.9, 1, 10],
    [1, 1.2, 0.95, 1.1, 10],
    [1.1, 1.3, 1, 1.2, 10],
    [1.2, 1.25, 1.1, 1.15, 10],
  ]);
  assert.equal(evaluateLaunch(flat).state, "no-push");
});

test("roof, floor and depth of the pullback", () => {
  const r = evaluateLaunch(series(push));
  assert.equal(r.roof, 3);
  assert.equal(r.floor, 0.95);
  assert.ok(Math.abs(r.pushPct - 200) < 1e-9);
  assert.equal(r.state, "zone", "deep pullback, no buyer injection yet");
  assert.ok(r.depthPct > 50 && r.depthPct < 100);
});

test("a green high-volume candle in the zone is a buyer injection", () => {
  const rows = series([...push, [1.7, 1.95, 1.65, 1.9, 70]]);
  const r = evaluateLaunch(rows);
  assert.equal(r.state, "signal");
  assert.equal(r.injection.time, rows[6].time);
  assert.equal(
    evaluateLaunch(rows, {}, { buys: 2, sells: 9 }).state,
    "zone",
    "sellers leading live trades blocks it",
  );
});

test("a close below the floor is skipped, a shallow dip keeps waiting", () => {
  assert.equal(
    evaluateLaunch(series([...push, [1.7, 1.7, 0.8, 0.85, 40]])).state,
    "broke-floor",
  );
  const shallow = series([
    ...push.slice(0, 3),
    [2.8, 2.85, 2.5, 2.6, 30],
    [2.6, 2.7, 2.5, 2.55, 20],
  ]);
  assert.equal(evaluateLaunch(shallow).state, "waiting");
});

test("scorecard rewards a real project and flags an empty one", () => {
  const strong = scoreNarrative({
    info: {
      description: "x".repeat(250),
      categories: ["Meme"],
      websites: ["https://pwe.example"],
      twitter_handle: "pwe",
      telegram_handle: "pwe",
      gt_score: 80,
      holders: { count: 2500, distribution_percentage: { top_10: "22" } },
    },
    pool: {
      liquidity: 80_000,
      volume: { h24: 400_000 },
      txns: { h24: { buys: 900, sells: 400 } },
    },
    ctx: { trending: true },
  });
  assert.ok(strong.total >= 80, `strong total ${strong.total}`);
  const empty = scoreNarrative({
    pool: {
      liquidity: 3000,
      volume: { h24: 100 },
      txns: { h24: { buys: 5, sells: 0 } },
    },
  });
  assert.ok(empty.total < 30, `empty total ${empty.total}`);
  assert.equal(empty.parts.length, 4);
  assert.ok(empty.missing.length >= 3);
  const honeypot = scoreNarrative({
    info: { is_honeypot: true, gt_score: 90 },
  });
  assert.equal(honeypot.parts.find((p) => p.key === "cred").score, 0);
});
