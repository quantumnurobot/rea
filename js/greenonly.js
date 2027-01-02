// 🟢 Green Only (Eugenius, 2026-12-28: "add a strategy of buy only green hits
// on chart"; later that day "can you buy the coin as soon as you see the white
// candle"). An up candle starts white, the palest of the 7 shades, and turns
// green as the move builds. So a hit is the moment a candle turns up after a
// red one, while it is still forming: BUY at once, without waiting for its
// close or for a deeper green. SELL all of it when a candle closes red ("buy at
// green and sell at red"), the one it was bought on included, with the
// stop-loss underneath. A red candle never buys. The numbers are ours. Pure
// functions, unit tested. For study and practice, not advice: a candle that
// starts up can still close red.

import { candleUp } from "./shades.js?v=c2509e49";

export const GREEN_ONLY = {
  minRows: 5,
  freshBars: 3, // a hit can be bought on its own candle and the next two
  maxChasePct: 8, // not once price ran this far past the hit
};

// Really up: a flat candle without a move in it doesn't count.
const isGreen = (rows, i) =>
  candleUp(rows, i) &&
  (rows[i].close > rows[i].open ||
    (i > 0 && rows[i].close > rows[i - 1].close));

// The candle that started the run of up candles going on now, the last row
// still forming: { i, time, price } or null when the last candle is red.
export function lastHit(rows) {
  let hit = null;
  for (let i = rows.length - 1; i > 0 && candleUp(rows, i); i--)
    if (isGreen(rows, i)) hit = i;
  return hit === null
    ? null
    : { i: hit, time: rows[hit].time, price: rows[hit].close };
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
  if (all.length <= cfg.minRows) {
    step(
      `${cfg.minRows} closed candles`,
      "wait",
      `${Math.max(0, all.length - 1)}/${cfg.minRows}`,
    );
    return out("scout", "🔭 Reading the colors", "Waiting for more candles.");
  }
  const hit = lastHit(all);
  const fresh = !!hit && all.length - 1 - hit.i < cfg.freshBars;
  step(
    "A candle turns up (white) after a red one",
    fresh ? "done" : "wait",
    fresh && hit.i === all.length - 1 ? "now" : "",
  );
  if (!fresh)
    return out(
      "hover",
      hit ? "🟢 Green, no new hit" : "🔴 Red: no buy",
      "Waiting for a white candle after a red one.",
    );
  const px = all.at(-1).close;
  const run = (px / hit.price - 1) * 100;
  const chased = run > cfg.maxChasePct;
  step(
    `Not chasing: within ${cfg.maxChasePct}% of the hit`,
    chased ? "fail" : "done",
    `${run >= 0 ? "+" : ""}${run.toFixed(1)}%`,
  );
  const done = boughtAt === hit.time;
  const buy = !chased && !done;
  // No targets: the trade is sold on the first red candle.
  const seen = all.slice(-60);
  const plan = {
    entry: px,
    entryTime: buy ? hit.time : null,
    low: Math.min(...seen.map((r) => r.low)),
    high: Math.max(...seen.map((r) => r.high)),
  };
  step("Sell it all when a candle closes red", buy ? "done" : "todo");
  if (buy)
    return out(
      "dart",
      "⚪🟢 White candle: BUY",
      "A candle turned up after a red one: buying at once.",
      { plan, buy: true },
    );
  return out(
    "hover",
    "🟢 Green hit, no buy",
    done
      ? "This hit was bought already. The next one comes after a red candle."
      : "Price already ran away from the hit.",
    { plan },
  );
}

// The first closed candle from `since` on that is red, or null: time to sell.
export const firstRed = (closed, since) =>
  closed.find((r, i) => r.time >= since && !candleUp(closed, i)) || null;
