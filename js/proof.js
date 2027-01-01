// 🧮 Math and 🔬 science on the practice record (Eugenius, 2026-12-29: "can you
// offer safety, math, and science on this build out so we can receive proper
// trading efforts"). A win rate alone says nothing: 66% wins still lose money
// when the losses are bigger than the wins. So this works out what a trade
// earned on average after real costs, which win rate that needs, and whether
// there are enough trades to tell it from luck. Past practice, not a forecast.
// Pure functions, unit tested.

import { COST_PCT } from "./planorder.js?v=a617e5d9";

// Practice fills charge 0.3% each way plus the pool's price move. A real trade
// also pays trading fees, network fees and slippage: the rest of the 2%.
export const PRACTICE_FEE_PCT = 0.6;
export const EXTRA_COST_PCT = COST_PCT - PRACTICE_FEE_PCT;

export const NEED = {
  start: 30, // fewer trades than this say nothing yet
  startCoins: 20,
  trades: 200, // the proof gate of the 📒 journal
  coins: 50,
  best: 3, // it must still earn without its best trades
};

const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);

// Whole trades (paper.positions) that count as evidence: finished buys Auto
// made, filled with today's fill rules. Older rows can hold false results
// from a price bug fixed on 2026-12-29, or too low a cost.
export function evidence(trades, { rules }) {
  const auto = trades.filter(
    (t) =>
      !t.open &&
      t.side !== "short" &&
      t.costUsd > 0 &&
      Number.isFinite(t.pnlUsd) &&
      !/^(✋|Manual|Voice)/u.test(t.entryWhy || ""),
  );
  const list = auto.filter((t) => t.rules === rules);
  return { list, old: auto.length - list.length };
}

// Percent each trade made of what it cost, after the costs practice leaves out.
export const returnsOf = (trades, extraPct = EXTRA_COST_PCT) =>
  trades.map((t) => ({
    coin: t.token,
    at: Date.parse(t.closedAt) || 0,
    pct: Math.max(-100, (t.pnlUsd / t.costUsd) * 100 - extraPct),
  }));

export function mathOf(rets) {
  const wins = rets.filter((r) => r.pct > 0).map((r) => r.pct);
  const losses = rets.filter((r) => r.pct <= 0).map((r) => -r.pct);
  const avgWin = mean(wins);
  const avgLoss = mean(losses);
  return {
    n: rets.length,
    wins: wins.length,
    winRate: rets.length ? wins.length / rets.length : null,
    avgWin,
    avgLoss,
    avg: mean(rets.map((r) => r.pct)),
    // The win rate at which wins and losses of these sizes cancel out.
    needWinRate:
      wins.length && losses.length && avgWin + avgLoss > 0
        ? avgLoss / (avgWin + avgLoss)
        : null,
  };
}

// Same numbers every time, so the verdict doesn't flicker.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Where the true average could lie. Coins are drawn again whole, because
// trades on one coin rise and fall together. alpha is shared out over the
// strategies compared, or the luckiest of ten would look proven.
export function rangeOf(rets, { tests = 1, draws = 4000, seed = 7 } = {}) {
  const by = new Map();
  for (const r of rets) {
    const c = by.get(r.coin) || { sum: 0, n: 0 };
    c.sum += r.pct;
    c.n += 1;
    by.set(r.coin, c);
  }
  const coins = [...by.values()];
  if (coins.length < 2) return null;
  const rand = rng(seed);
  const avgs = new Float64Array(draws);
  for (let d = 0; d < draws; d++) {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < coins.length; i++) {
      const c = coins[Math.floor(rand() * coins.length)];
      sum += c.sum;
      n += c.n;
    }
    avgs[d] = sum / n;
  }
  avgs.sort();
  const tail = 0.025 / Math.max(1, tests);
  const at = (q) => avgs[Math.min(draws - 1, Math.floor(q * draws))];
  return { lo: at(tail), hi: at(1 - tail), coins: coins.length };
}

// -> { key, n, coins, lo, hi, avg, noBest, halves, missing }
//   early: too few trades · losing: loses even at the kind end of the range
//   unproven: could be luck either way · promising: looks good, not all
//   checks passed yet · passed: every check passed
export function scienceOf(rets, { tests = 1 } = {}) {
  const n = rets.length;
  const coins = new Set(rets.map((r) => r.coin)).size;
  const avg = mean(rets.map((r) => r.pct));
  const base = { n, coins, avg, lo: null, hi: null, noBest: null, halves: [] };
  if (n < NEED.start || coins < NEED.startCoins)
    return { ...base, key: "early", missing: [] };
  const { lo, hi } = rangeOf(rets, { tests });
  const sorted = rets.map((r) => r.pct).sort((a, b) => b - a);
  const noBest = mean(sorted.slice(NEED.best));
  const time = [...rets].sort((a, b) => a.at - b.at).map((r) => r.pct);
  const mid = Math.floor(n / 2);
  const halves = [mean(time.slice(0, mid)), mean(time.slice(mid))];
  const missing = [
    n < NEED.trades && `${NEED.trades - n} more trades`,
    coins < NEED.coins && `${NEED.coins - coins} more different coins`,
    !(noBest > 0) && `a gain without its ${NEED.best} best trades`,
    !halves.every((v) => v > 0) && "a gain in both halves of the time",
  ].filter(Boolean);
  const key =
    hi < 0
      ? "losing"
      : !(lo > 0)
        ? "unproven"
        : missing.length
          ? "promising"
          : "passed";
  return { ...base, key, lo, hi, noBest, halves, missing };
}

export const VERDICT = {
  sim: "🎮 Simulated, so it proves nothing",
  early: "⏳ Too few trades to tell",
  losing: "🔴 Losing after costs",
  unproven: "🟡 Could be luck",
  promising: "🟢 Looks good, not proven",
  passed: "✅ Passed every check",
};

// Everything the 🔬 Checks box shows, for one account.
export function proofOf(trades, { rules, sim = false } = {}) {
  const { list, old } = evidence(trades, { rules });
  // The simulator's fills charge every cost already.
  const extra = sim ? 0 : EXTRA_COST_PCT;
  const rets = returnsOf(list, extra);
  const groups = new Map();
  for (const t of list) {
    const k = t.preset || "none";
    const g = groups.get(k) || {
      label: t.presetLabel || t.preset || "No strategy saved",
      list: [],
    };
    g.list.push(t);
    groups.set(k, g);
  }
  const tests = Math.max(
    1,
    [...groups.values()].filter((g) => g.list.length >= NEED.start).length,
  );
  const science = scienceOf(rets);
  return {
    sim,
    old,
    extra,
    math: mathOf(rets),
    science,
    verdict: sim ? "sim" : science.key,
    byStrategy: [...groups.entries()]
      .map(([key, g]) => {
        const s = scienceOf(returnsOf(g.list, extra), { tests });
        return { strategy: key, label: g.label, ...s };
      })
      .sort((a, b) => b.n - a.n),
  };
}
