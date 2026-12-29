// 📋 "Terminal offer setting" (Eugenius, 2026-12-29: "add your settings into my
// terminal of trading of paper trading and call it Terminal offer setting and
// set it up for trend and migration and my pwecoins are just practice").
// One named choice: real coin prices, practice money, trending coins and coins
// that left their launchpad for the open market in the last day. The switches
// are what replays of real coins pointed to: don't chase, don't sell on the
// first red candle, trade less. None of those replays made money after costs.
// Pure rules, unit tested; main.js switches them on and back.

import { hummingbird } from "./strategy.js?v=a73d31c7";
import { detect } from "./signals.js?v=a73d31c7";
import * as strat from "./strategies.js?v=a73d31c7";
import { entryCheck, smartPlan } from "./smartplan.js?v=a73d31c7";

export const OFFER = {
  name: "Terminal offer setting",
  book: "offer",
  maxOpen: 3,
  hours: 24, // how long a coin counts as migrated
  minLiq: 10_000, // dollars in the pool
  minVolH1: 5_000, // dollars traded in the last hour, as in the replay
  maxH1: 16, // % in an hour: the entry check calls more than this chasing
};
// Starts the reason of its own buys; nothing else buys while it is on.
export const OFFER_WHY = `Auto practice buy on 📋 ${OFFER.name}`;
export const isOfferBuy = (why) => String(why).startsWith(OFFER_WHY);

// [state key, saved under, button, value while the setting is on]
export const OFFER_FLAGS = [
  ["original", "pwe.original.v1", "original", true], // no extra triggers
  ["oneStrat", "pwe.oneStrat", "onestrat", true],
  ["smartPlan", "pwe.smartPlan", "smartplan", true], // doesn't chase
  ["forecast", "pwe.forecast", "forecast", true],
  ["mevGuard", "pwe.mevGuard", "mevguard", true],
  ["flowBuy", "pwe.flowBuy", "flowbuy", false], // buys pushes: chasing
  ["maxLoss", "pwe.maxLoss", "maxloss", true],
  ["rugOnly", "pwe.rugOnly", "rugonly", true], // no selling on a red candle
  ["myExits", "pwe.myExits", "myexits", true],
  ["secExits", "pwe.secExits", "secexits", false],
  ["strictBuy", "pwe.strictBuy", "strictbuy", false],
  ["pakAlways", "pwe.pakAlways.v1", "pakalways", false],
  ["gatesOff", "pwe.gatesOff", "gatesoff", true],
  ["focus", "pwe.focus", "focus", false], // up to maxOpen coins, not one
];

// Jupiter's lists that carry the time a coin graduated; read in turns.
export const LISTS = ["toptrending/5m", "toptraded/5m", "toptrending/1h"];

// Coins of a Jupiter list that migrated within the last `hours`:
// [{ mint, at }], newest first.
export function migratedIn(list, now, hours = OFFER.hours) {
  if (!Array.isArray(list)) return [];
  return list
    .map((t) => ({ mint: t?.id, at: Date.parse(t?.graduatedAt ?? "") }))
    .filter(
      (t) => t.mint && t.at <= now + 60_000 && now - t.at <= hours * 3_600_000,
    )
    .sort((a, b) => b.at - a.at);
}

// Remembers them between reads: a coin that drops out of the trending list
// still counts until its day is over.
export class Migrated {
  constructor() {
    this.at = new Map(); // mint -> time it migrated
  }
  add(list, now) {
    for (const t of migratedIn(list, now)) this.at.set(t.mint, t.at);
    for (const [m, t] of this.at)
      if (now - t > OFFER.hours * 3_600_000) this.at.delete(m);
  }
  // Newest first, as many as two DEX Screener requests hold.
  mints(max = 60) {
    return [...this.at]
      .sort((a, b) => b[1] - a[1])
      .slice(0, max)
      .map(([m]) => m);
  }
}

// Migrated coins first, then trending ones; a coin on both is migrated.
// `blocked` keeps the PWE coins out: they are for practice in the simulator.
export function offerCoins({ migrated = [], trending = [], blocked }) {
  const out = new Map();
  for (const [area, list] of [
    ["migrated", migrated],
    ["trending", trending],
  ])
    for (const p of list) {
      const mint = p?.token?.address;
      if (!mint || p.placeholder || out.has(mint) || blocked?.(mint)) continue;
      if (area === "migrated" && !((p.liquidity ?? 0) >= OFFER.minLiq))
        continue;
      out.set(mint, { ...p, area });
    }
  return [...out.values()];
}

// The coin's own list numbers already rule it out, so its candles aren't read.
export const worthReading = (p) =>
  !(Number(p.change?.h1) >= OFFER.maxH1) &&
  !(p.volume?.h1 != null && Number(p.volume.h1) < OFFER.minVolH1);

// The strategy setups on the last closed candle, as [key, reading].
export function setups(rows) {
  const last = detect(rows).at(-1)?.signal?.time;
  return [
    ["elliott", strat.elliottWave({ rows })],
    ["elliott", strat.elliottWave({ rows, mode: "w1" })],
    ["breakout", strat.atrBreakout({ rows })],
    ["pattern", strat.patternStrategy({ rows })],
    last >= rows.at(-1).time - 120 && [
      "hummingbird",
      hummingbird({ rows, setups: detect(rows) }),
    ],
  ].filter((x) => x && x[1].buy && x[1].plan);
}

// The buy rule: a setup on the coin's closed one-minute candles, the entry
// check says it isn't chasing, and targets that pay for the costs. The same
// rule as "after" in tools/smartplan-test.mjs, so its results are known: 40 to
// 42% of the trades won, and it lost about 3.5% a trade after costs.
// minutes: closed one-minute candles, oldest first -> { buy, why, plan }
export function offerSignal(minutes, { now, capPct, costPct }) {
  const no = (why) => ({ buy: false, why, plan: null });
  const last = minutes.at(-1);
  if (!last) return no("no candles yet");
  if (now / 1000 - last.time > 240) return no("no trades in the last minutes");
  const traded = minutes
    .filter((r) => last.time - r.time < 3600)
    .reduce((a, r) => a + (r.volume || 0), 0);
  if (traded < OFFER.minVolH1) return no("too little trading in the last hour");
  const check = entryCheck(minutes);
  if (!check.known || !check.ok) return no(check.why);
  const seen = minutes.slice(-120);
  const found = setups(seen);
  if (!found.length) return no("calm, no buy setup yet");
  const plan = smartPlan({
    entry: last.close,
    minutes: seen,
    capPct,
    costPct,
  });
  if (!plan?.check.ok) return no("the targets don't pay for the costs");
  const key = found[0][0];
  return { buy: true, why: strat.STRATEGIES[key].label, plan };
}
