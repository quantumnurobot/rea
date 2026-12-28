// 🎯 One coin (Eugenius, 2026-12-26: "I only selected one coin, and the chart
// should stay on that one coin"): when Auto may move the chart to another coin.
//   a coin you picked       stays until you pick another or press Next coin
//   a coin Auto bought      stays until its trade closes
//   a coin in the 🌊 EMA waves plan stays until its wave 3 is over
//   a coin Auto is checking gets a full look before the next one
// Pure rules; main.js asks before every automatic change of coin.

export const LOOK_MS = 12_000; // was 30 s (Eugenius, 2026-12-28: "scan it faster")
export const LOOK_MAX_MS = 30_000; // while the coin's candles are still loading
export const LOOK_MIN_MS = 5_000; // a coin Auto can't buy is left after this

// -> { why: "pick" | "held" | "look" | "" (free to move), until (ms) }
export function stayOn({
  on,
  pool,
  pick,
  held,
  wave, // the 🌊 EMA waves plan is on this coin, bought or waiting for wave 2
  rugged,
  freed, // the coin Next coin was pressed on
  since, // when it came on screen, or when its trade closed
  now,
  loading = false, // no candles yet
  no = false, // Auto has already ruled it out, or another coin is starting
}) {
  const free = { why: "", until: 0 };
  if (!pool || freed === pool) return free;
  if (wave) return { why: "wave", until: Infinity };
  if (!on) return free;
  if (pick === pool) return { why: "pick", until: Infinity };
  if (held) return { why: "held", until: Infinity };
  const until =
    (since || 0) + (loading ? LOOK_MAX_MS : no ? LOOK_MIN_MS : LOOK_MS);
  return !rugged && now < until ? { why: "look", until } : free;
}

export function focusText(why, symbol) {
  if (why === "wave")
    return `🌊 staying on ${symbol} until its wave 3 is over (Next coin lets Auto move on)`;
  if (why === "pick")
    return `🎯 staying on ${symbol}, you picked it (Next coin lets Auto move on)`;
  if (why === "held")
    return `🎯 staying on ${symbol} until its trade closes (Next coin lets Auto move on)`;
  return "";
}
