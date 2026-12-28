// 🟢 Green Only (Eugenius, 2026-12-28: "add a strategy of buy only green hits
// on chart"). A green hit is a candle that closes green, at least shade 3 of 7
// (the same green his color rule asks for), right after one that wasn't. BUY
// on the hit while every candle since is green too, the one still forming
// included. SELL all of it when a candle closes red ("buy at green and sell at
// red", same day), with the stop-loss underneath. A red candle never buys.
// The numbers are ours. Pure functions, unit tested. For study and practice,
// not advice: a green candle doesn't say the next one is green.

import { candleUp, momentumSeries, shadeLevel } from "./shades.js?v=28352f7";

export const GREEN_ONLY = {
  minRows: 20,
  minLevel: 2, // 0 (palest) … 6: 2 is shown as 3/7
  freshBars: 3, // a hit can be bought for this many closed candles
  maxChasePct: 8, // not once price ran this far past the hit
};

// Green, and really up: a flat candle without a trade in it doesn't count.
const isGreen = (rows, i) =>
  candleUp(rows, i) &&
  (rows[i].close > rows[i].open ||
    (i > 0 && rows[i].close > rows[i - 1].close));

// The last green hit on closed candles: { i, time, price, level } or null.
export function lastHit(closed, cfg = GREEN_ONLY) {
  const m = momentumSeries(closed);
  const level = (i) => (isGreen(closed, i) ? shadeLevel(true, m[i]) : -1);
  for (let i = closed.length - 1; i > 0; i--)
    if (level(i) >= cfg.minLevel && level(i - 1) < cfg.minLevel)
      return {
        i,
        time: closed[i].time,
        price: closed[i].close,
        level: level(i),
      };
  return null;
}

// rows: chart candles, the last one still forming. boughtAt: time of the hit
// that was bought already on this coin, so one hit is one trade.
export function greenOnlyStrategy({
  rows = [],
  boughtAt = null,
  name = "🟢 Green Only",
  cfg = GREEN_ONLY,
} = {}) {
  const steps = [];
  const step = (label, state, note = "") => steps.push({ label, state, note });
  const out = (phase, title, note, x = {}) => ({
    name,
    phase,
    title,
    note,
    steps,
    plan: null,
    buy: false,
    ...x,
  });
  const all = rows.filter((r) => r.close > 0);
  const closed = all.slice(0, -1);
  if (closed.length < cfg.minRows) {
    step(
      `${cfg.minRows} closed candles`,
      "wait",
      `${closed.length}/${cfg.minRows}`,
    );
    return out("scout", "🔭 Reading the colors", "Waiting for more candles.");
  }
  const hit = lastHit(closed, cfg);
  const fresh = !!hit && closed.length - 1 - hit.i < cfg.freshBars;
  step(
    `A candle closes green, ${cfg.minLevel + 1}/7 or deeper, after one that didn't`,
    fresh ? "done" : "wait",
    fresh ? `green ${hit.level + 1}/7` : "",
  );
  // Every candle since the hit, the forming one too.
  let red = false;
  if (fresh)
    for (let i = hit.i + 1; i < all.length; i++)
      if (!candleUp(all, i)) red = true;
  step("No red candle since", !fresh ? "todo" : red ? "fail" : "done");
  if (!fresh)
    return out(
      "hover",
      candleUp(closed, closed.length - 1)
        ? "🟢 Green, no new hit"
        : "🔴 Red: no buy",
      "Waiting for a candle to turn green.",
    );
  const run = (all.at(-1).close / hit.price - 1) * 100;
  const chased = run > cfg.maxChasePct;
  step(
    `Not chasing: within ${cfg.maxChasePct}% of the hit`,
    chased ? "fail" : "done",
    `${run >= 0 ? "+" : ""}${run.toFixed(1)}%`,
  );
  const done = boughtAt === hit.time;
  const buy = !red && !chased && !done;
  // Entry is the hit's close, so a hit is announced once. No targets: the
  // trade is sold on the first red candle.
  const seen = closed.slice(-60);
  const plan = {
    entry: hit.price,
    entryTime: buy ? hit.time : null,
    low: Math.min(...seen.map((r) => r.low)),
    high: Math.max(...seen.map((r) => r.high)),
  };
  step("Sell it all when a candle closes red", buy ? "done" : "todo");
  if (buy)
    return out(
      "dart",
      "🟢 Green hit: BUY",
      "A candle turned green and nothing red came after it.",
      { plan, buy: true },
    );
  return out(
    "hover",
    red ? "🔴 Red: no buy" : "🟢 Green hit, no buy",
    red
      ? "A red candle came after the green one."
      : done
        ? "This hit was bought already. The next one comes after a red or pale candle."
        : "Price already ran away from the hit.",
    { plan },
  );
}

// The first closed candle after `since` that is red, or null: time to sell.
export const firstRed = (closed, since) =>
  closed.find((r, i) => r.time > since && !candleUp(closed, i)) || null;
