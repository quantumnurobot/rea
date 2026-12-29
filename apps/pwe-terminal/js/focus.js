// 🎯 One coin (Eugenius, 2026-12-26: "I only selected one coin, and the chart
// should stay on that one coin"): when Auto may move the chart to another coin.
//   a coin you picked       stays until you pick another or press Next coin,
//     until it crashes, or until its trade closed and Auto holds another coin
//     (2026-12-29: "whats going on when another coin should be active")
//   a coin Auto bought      stays until its trade closes
//   a coin in the 🌊 EMA waves plan stays until its wave 3 is over
//   a coin Auto is checking stays 30 to 60 seconds before the next one
//   a coin whose trade just closed stays 30 to 60 seconds too
// Pure rules; main.js asks before every automatic change of coin.

// Eugenius, 2026-12-29: "one chart to stay vigilant for at least 30 seconds or
// up to a minute before and also at the closing of it". Buys and sells never
// wait for this, only the move to another coin does.
export const LOOK_MIN_MS = 30_000; // always, unless a rug alarm or Next coin
export const LOOK_MS = 60_000; // while Auto could still buy the coin

// -> { why: "pick" | "held" | "closed" | "look" | "" (free to move), until (ms) }
export function stayOn({
  on,
  pool,
  pick,
  held,
  wave, // the 🌊 EMA waves plan is on this coin, bought or waiting for wave 2
  closed = false, // a trade on this coin closed while it was on screen
  active = false, // Auto has a trade open on another coin
  dead = false, // its price crashed
  rugged,
  freed, // the coin Next coin was pressed on
  since, // when it came on screen, or when its trade closed
  now,
  no = false, // Auto has already ruled it out, or another coin is starting
}) {
  const free = { why: "", until: 0 };
  if (!pool || freed === pool) return free;
  if (wave) return { why: "wave", until: Infinity };
  if (!on) return free;
  const mine = pick === pool;
  if (mine && !rugged && !dead && !(closed && active))
    return { why: "pick", until: Infinity };
  if (held) return { why: "held", until: Infinity };
  const until =
    (since || 0) + (no || active || dead || rugged ? LOOK_MIN_MS : LOOK_MS);
  // One you opened by hand after its rug alarm still shows for 30 seconds.
  if ((rugged && (closed || !mine)) || now >= until) return free;
  return { why: closed ? "closed" : "look", until };
}

export const CRASH = 0.1; // of the highest price on the chart
export function crashed(rows) {
  if (rows.length < 3) return false;
  const high = Math.max(...rows.map((r) => r.high));
  return high > 0 && rows.at(-1).close <= high * CRASH;
}

export function focusText(why, symbol, left = 0) {
  if (why === "wave")
    return `🌊 staying on ${symbol} until its wave 3 is over (Next coin lets Auto move on)`;
  if (why === "pick")
    return `🎯 staying on ${symbol}, you picked it (Next coin lets Auto move on)`;
  if (why === "held")
    return `🎯 staying on ${symbol} until its trade closes (Next coin lets Auto move on)`;
  if (why === "closed")
    return `🎯 staying on ${symbol} for ${left} s more, its trade just closed (Next coin lets Auto move on)`;
  return "";
}
