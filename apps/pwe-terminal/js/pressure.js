// ⚖️ Buy and sell pressure under the chart, in place of the volume bars
// (Eugenius, 2026-12-28: "put something else and you decide"). Per candle: the
// dollars bought minus the dollars sold, from the coin's own trades. Only
// candles whose every trade was read get a bar; the candle feed itself has one
// volume number with no buy/sell split, so older candles stay empty instead of
// showing a guess. Information only: nothing here buys, sells or blocks.

const DAY = 86_400_000; // the trades feed goes back at most one day
const timeOf = (t) =>
  typeof t.time === "number" ? t.time : Date.parse(t.time);

// From when on (ms) every trade is known, after one more read of the newest
// trades. since: the answer so far (null = none). known(id): was that trade
// already read. full: how many trades a read holds at most; a full read that
// meets no known trade left a gap behind it, so the count starts over there.
export function knownSince(since, batch, known, full, now = Date.now()) {
  if (batch.length < full) return Math.min(since ?? Infinity, now - DAY);
  // The simulator lists its labelled developer buys however old they are.
  const run = batch.filter((t) => !t.label);
  if (since !== null && run.some((t) => known(t.id))) return since;
  return run.reduce((a, t) => Math.min(a, timeOf(t)), Infinity);
}

// rows: the candles on screen ({ time } in seconds), seconds: their length.
// -> [{ time, buy, sell, net }] for the candles known from their first second.
export function pressureBars(trades, rows, seconds, since) {
  if (since === null || !(seconds > 0)) return [];
  const bars = new Map();
  for (const r of rows)
    if (r.time * 1000 >= since)
      bars.set(r.time, { time: r.time, buy: 0, sell: 0, net: 0 });
  if (!bars.size) return [];
  // The same trade can come from the feed and from the live stream, under two
  // ids: count a transaction from the source that had it first.
  const from = new Map();
  for (const t of trades) {
    const at = timeOf(t);
    const b = bars.get(Math.floor(at / 1000 / seconds) * seconds);
    if (!b || !(t.usd > 0)) continue;
    if (t.tx) {
      const src = t.live ? "stream" : "feed";
      if (!from.has(t.tx)) from.set(t.tx, src);
      if (from.get(t.tx) !== src) continue;
    }
    if (t.kind === "buy") b.buy += t.usd;
    else if (t.kind === "sell") b.sell += t.usd;
  }
  for (const b of bars.values()) b.net = b.buy - b.sell;
  return [...bars.values()];
}
