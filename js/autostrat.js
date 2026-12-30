// 🧠 One strategy per coin, chosen by the market (Eugenius, 2026-12-26: "Focus
// on one strategy at a time per coin ... detect the market condition, pick the
// best strategy such as Elliott wave, stay on it for that coin").
//   1. readMarket() names what the coin is doing now, from its last candles.
//   2. choose() gives the strategy whose own rules look for exactly that.
//      Where two fit, the practice journal decides once both have 5 trades.
//   3. main.js locks the answer to the coin, and only that strategy may buy.
// The fit comes from what each strategy waits for. It is not a forecast, and it
// hasn't been shown to win more than another choice. Pure, unit tested.

import { MICRO, STRATEGIES } from "./strategies.js?v=0385df45";
import { SMALL_PORT, readDip } from "./smallport.js?v=0385df45";

export const MIN_ROWS = 20;
const LOOKBACK = 60; // candles read
const LAUNCH_MIN = 3; // a coin this young has nothing on its chart to read
const MIN_TRADES = 5; // closed practice trades before the journal counts

const MARKETS = {
  launch: { text: "just launched", fit: ["micro"] },
  bigdip: { text: "bigger coin, deep pullback", fit: ["highcap", "elliott"] },
  pattern: { text: "chart pattern", fit: ["pattern", "breakout"] },
  dip: { text: "spike, now pulling back", fit: ["smallport", "elliott"] },
  turn: { text: "turning up from a low", fit: ["elliott"] },
  push: { text: "very strong push", fit: ["hummingbird", "primeswing"] },
  climb: { text: "steady climb", fit: ["primeswing", "hummingbird"] },
  range: { text: "sideways", fit: ["breakout"] },
  falling: { text: "still falling, waiting for a low", fit: ["elliott"] },
};

// big: the coin passes 🏔 High-Cap Dip's own size, liquidity and age checks.
// pattern: name of a bullish chart pattern on the chart, or "".
// -> { market, text } or null while there are too few candles.
export function readMarket({
  rows = [],
  ageMin = null,
  mc = null,
  big = false,
  h24 = null,
  pattern = "",
}) {
  const is = (market, more = "") => ({
    market,
    text: MARKETS[market].text + more,
  });
  if (ageMin !== null && ageMin <= LAUNCH_MIN) return is("launch");
  if (big && Number(h24) <= -25) return is("bigdip");
  const win = rows.slice(-LOOKBACK).filter((r) => r.close > 0);
  if (win.length < MIN_ROWS) return null;
  if (pattern) return is("pattern", ` (${pattern})`);

  const n = win.length;
  let lo = 0;
  let hi = 0;
  win.forEach((r, i) => {
    if (r.low <= win[lo].low) lo = i;
    if (r.high >= win[hi].high) hi = i;
  });
  const L = win[lo].low;
  const H = win[hi].high;
  const last = win[n - 1].close;
  const range = (H / L - 1) * 100;
  const where = H > L ? (last - L) / (H - L) : 0.5; // 0 at the low, 1 at the top
  if (range < 5) return is("range");

  const cap = Number(mc);
  const dip = readDip(win);
  if (
    cap >= SMALL_PORT.minMc &&
    cap < 250_000 &&
    dip?.quiet &&
    dip.dipped &&
    dip.spikePct >= 20 &&
    dip.nowRetrace >= 25 &&
    dip.nowRetrace <= SMALL_PORT.retraceMax
  )
    return is("dip");
  // The low came after the top: down, and turning only once it is off the low.
  if (lo > hi) return is(lo < n - 2 && last > L * 1.005 ? "turn" : "falling");
  if (where >= 0.6) return is(range >= 50 ? "push" : "climb");
  return is(where <= 0.3 ? "falling" : "range");
}

// stats: paper.presetStats() rows. skip: strategies that can't run here.
// -> { key, market, why }
export function choose(read, { stats = [], skip = [], ageMin = null } = {}) {
  if (!read && ageMin !== null && ageMin <= MICRO.maxAgeMin)
    return {
      key: "micro",
      market: "launch",
      why: "new coin with few candles, so it follows the buyers",
    };
  if (!read)
    return {
      key: "elliott",
      market: "",
      why: "too few candles to read the market, so it waits for wave 0",
    };
  const fit = MARKETS[read.market].fit.filter((k) => !skip.includes(k));
  const [a, b] = fit.map((key) => ({
    key,
    ...stats.find((s) => s.preset === key && s.count >= MIN_TRADES),
  }));
  if (!a) return { key: "elliott", market: read.market, why: read.text };
  const better =
    b && Number.isFinite(a.avgR) && Number.isFinite(b.avgR) && b.avgR > a.avgR;
  return {
    key: better ? b.key : a.key,
    market: read.market,
    why: read.text + (better ? ", and better in your practice trades" : ""),
  };
}

// The strategy an Auto buy belongs to, from its reason; null for a buy that is
// no strategy's (one you set up yourself, like copying a wallet).
const NAMES = Object.entries(STRATEGIES).map(([key, s]) => [
  key,
  s.label.replace(/^\S+ /, ""),
]);
const TRIGGERS = [
  [/^(🌊 wave [02]|📐 Fibonacci)/u, "elliott"],
  [/^(⚡ Flow|💉 dev|🔬 Micro)/u, "micro"],
  [/^(📈 price over the EMAs|📣 PWE CALL|🎯 consensus)/u, "hummingbird"],
  [/^📦 /u, "breakout"],
  [/^signal$/, "custom"],
];
export function ownerOf(why) {
  const m = /^Auto practice buy on (.*)$/s.exec(String(why));
  if (!m) return null;
  return (
    NAMES.find(([, name]) => m[1].startsWith(name))?.[0] ||
    TRIGGERS.find(([re]) => re.test(m[1]))?.[1] ||
    null
  );
}
