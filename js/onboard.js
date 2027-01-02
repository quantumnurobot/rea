// 🌱 Starter set-up (Eugenius, 2026-12-24: "people ... just click on and give
// them few survey questions first and keep it minimum to execute auto
// trading"). Four answers pick one of the terminal's own Auto set-ups.
// Pure functions, unit tested; start.js asks, starter.js runs it.
//
// The answers live in this browser only. Practice money is the default. For
// real SOL the answers can only lower 🔴 Live's limits; switching Live on and
// approving each trade stays with the person and their own wallet.

import { LIMITS, readLimits } from "./livecap.js?v=c2509e49";

export const BOOK = "starter";
export const START_USD = 1000; // practice money
export const MIN_USD = 2; // less room than this: done for today

export const QUESTIONS = [
  {
    key: "money",
    ask: "Practice money or real money?",
    options: [
      {
        key: "practice",
        label: "Practice money",
        note: "Live prices, $1,000 of made-up money. Start here.",
      },
      {
        key: "real",
        label: "Real SOL, later",
        note: "Starts in practice too. You switch real money on yourself, with your own wallet.",
      },
    ],
  },
  {
    key: "loss",
    ask: "What is the most you could lose in one day and be fine?",
    options: [
      { key: "low", label: "A little" },
      { key: "mid", label: "Some" },
      { key: "high", label: "More" },
    ],
  },
  {
    key: "pace",
    ask: "How patient are you?",
    options: [
      {
        key: "quick",
        label: "Quick trades",
        note: "Sells early, on the first sign of a turn.",
      },
      {
        key: "runs",
        label: "Bigger moves",
        note: "Holds longer and gives back more before it sells.",
      },
    ],
  },
  {
    key: "coins",
    ask: "Which coins?",
    options: [
      {
        key: "trending",
        label: "Coins already trending",
        note: "People already trade them. They can still crash.",
      },
      {
        key: "new",
        label: "Brand-new coins",
        note: "Just launched. The riskiest kind: most go to zero.",
      },
    ],
  },
];

// Daily loss, size of a trade and trades at once. The SOL column never passes
// 🔴 Live's own defaults (a test checks it).
export const LOSS = {
  low: {
    dayUsd: 25,
    tradeUsd: 10,
    maxOpen: 2,
    live: { perTrade: 0.04, dailyLoss: 0.05, walletMax: 0.25, maxOpen: 1 },
  },
  mid: {
    dayUsd: 50,
    tradeUsd: 20,
    maxOpen: 2,
    live: { perTrade: 0.04, dailyLoss: 0.1, walletMax: 0.5, maxOpen: 2 },
  },
  high: {
    dayUsd: 100,
    tradeUsd: 25,
    maxOpen: 3,
    live: { perTrade: 0.05, dailyLoss: 0.15, walletMax: 1, maxOpen: 2 },
  },
};

// The terminal's own strategies with the stops their menu entries use.
const SETUPS = {
  "quick-new": {
    strategy: "micro",
    name: "🔬 Micro Strategy",
    stops: { stopPct: 12, trailPct: 8 },
  },
  "runs-new": {
    strategy: "hummingbird",
    name: "🐦 PWE Hummingbird Hover",
    stops: { stopPct: 15, trailPct: 10 },
  },
  "quick-trending": {
    strategy: "breakout",
    name: "📏 PWE ATR Breakout",
    stops: { stopPct: 20, trailPct: 12 },
  },
  "runs-trending": {
    strategy: "highcap",
    name: "🏔 High-Cap Dip",
    stops: { stopPct: 35, trailPct: 20 },
    rare: true,
  },
};

const has = (key, v) =>
  QUESTIONS.find((q) => q.key === key).options.some((o) => o.key === v);
export const complete = (a) => QUESTIONS.every((q) => has(q.key, a?.[q.key]));

export function planFor(a) {
  if (!complete(a)) return null;
  const size = LOSS[a.loss];
  return {
    ...size,
    ...SETUPS[`${a.pace}-${a.coins}`],
    real: a.money === "real",
    quick: a.pace === "quick",
    feeds: a.coins === "new" ? ["new", "launch"] : ["trending"],
  };
}

// Live's limits for these answers: never over what was set before.
export function liveLimits(plan, before) {
  const was = readLimits(before);
  const out = { stopPct: was.stopPct };
  for (const k of Object.keys(plan.live))
    out[k] = Math.max(LIMITS[k].min, Math.min(was[k], plan.live[k]));
  return out;
}

// Every setting the starter set-up changes, as { key: value }. `get(key)`
// reads what is saved now.
export function settingsFor(a, get) {
  const p = planFor(a);
  if (!p) return null;
  const out = {
    "pwe.starter": { answers: { ...a } },
    "pwe.book": BOOK,
    "pwe.practice": true,
    "pwe.chain": "solana",
    // The page's one-time switches would pick another book or chain.
    "pwe.chainSol.v1": true,
    "pwe.book.v1": true,
    "pwe.bookPak.v1": true,
    "pwe.maxOpen.v2": true,
    "pwe.maxOpen.v3": true,
    "pwe.maxOpen.v5": true,
    "pwe.maxOpen.v10": true,
    "pwe.signals": {
      ...get("pwe.signals"),
      auto: false, // switched on by the terminal once it is ready
      maxOpen: p.maxOpen,
      targetExit: true,
      waveExit: true,
      flashExit: true,
    },
    "pwe.stopcfg": { ...get("pwe.stopcfg"), ...p.stops, on: true, lock: true },
    "pwe.profile": null,
    "pwe.strategy": p.strategy,
    "pwe.stratAuto": false,
    "pwe.stratAuto.v2": true,
    "pwe.scanMode": "strategy",
    "pwe.scanFeeds": p.feeds,
    "pwe.scanFeeds.areas.v1": true, // the answers pick the lists
    "pwe.begin": false,
    // Nobody is expected to press SELL: every exit may close a trade.
    "pwe.rugOnly": false,
    "pwe.myExits": false,
    "pwe.secExits": p.quick,
    "pwe.highHold": true,
    "pwe.maxLoss": true,
    "pwe.sizeDown": true,
    "pwe.capSize": true,
    // Safety checks on.
    "pwe.rug": { ...get("pwe.rug"), on: true },
    "pwe.mevGuard": true,
    "pwe.devSellExit": true,
    "pwe.bundleCheck": true,
  };
  if (p.real) {
    const prev = get("pwe.starter.prev");
    out["pwe.live.limits"] = liveLimits(
      p,
      prev && "pwe.live.limits" in prev
        ? prev["pwe.live.limits"]
        : get("pwe.live.limits"),
    );
  }
  return out;
}

const put = (storage, k, v) =>
  v === null || v === undefined
    ? storage.removeItem(k)
    : storage.setItem(k, JSON.stringify(v));

// Saves the set-up. The settings from before are kept once, for leave().
export function apply(a, storage, now = Date.now()) {
  const get = (k) => {
    try {
      return JSON.parse(storage.getItem(k));
    } catch {
      return null;
    }
  };
  const next = settingsFor(a, get);
  if (!next) return false;
  const prev = get("pwe.starter.prev") || {};
  for (const k of Object.keys(next))
    if (k !== "pwe.starter" && !(k in prev)) prev[k] = get(k);
  storage.setItem("pwe.starter.prev", JSON.stringify(prev));
  // Back to practice after a real-SOL answer: the old limits return.
  if (!("pwe.live.limits" in next) && "pwe.live.limits" in prev)
    put(storage, "pwe.live.limits", prev["pwe.live.limits"]);
  for (const [k, v] of Object.entries(next)) put(storage, k, v);
  storage.setItem("pwe.starter.go", String(now));
  return true;
}

// Puts the settings from before back. The practice record stays.
export function leave(storage) {
  let prev = {};
  try {
    prev = JSON.parse(storage.getItem("pwe.starter.prev")) || {};
  } catch {
    /* nothing kept */
  }
  for (const [k, v] of Object.entries(prev))
    put(storage, k, k === "pwe.signals" && v ? { ...v, auto: false } : v);
  for (const k of ["pwe.starter", "pwe.starter.prev", "pwe.starter.go"])
    storage.removeItem(k);
}

// A link alone never starts Auto: only the Start button leaves this mark, and
// it works once, for five minutes.
export function takeGo(storage, now = Date.now()) {
  const at = Number(storage.getItem("pwe.starter.go"));
  storage.removeItem("pwe.starter.go");
  return at > 0 && now - at >= 0 && now - at < 5 * 60_000;
}

// ---------- the daily loss stop ----------
// Like 🔴 Live's: today's losses plus everything still at risk never pass the
// limit. Winning trades don't buy more room.
export function dayUse({ closed = [], open = [], pending = 0, now }) {
  const day = new Date(now).toDateString();
  const today = closed.filter(
    (t) => t.closedAt && new Date(t.closedAt).toDateString() === day,
  );
  const pnl = (t) => (Number.isFinite(t.pnlUsd) ? t.pnlUsd : 0);
  return {
    lost: today.reduce((s, t) => s + Math.max(0, -pnl(t)), 0),
    net: today.reduce((s, t) => s + pnl(t), 0),
    atRisk: pending + open.reduce((s, h) => s + (h.costUsd || 0), 0),
  };
}
export const room = (plan, use) =>
  Math.max(0, plan.dayUsd - use.lost - use.atRisk);
export const doneToday = (plan, use) => plan.dayUsd - use.lost < MIN_USD;

// What the review step and the terminal say about a set-up.
export function describe(plan) {
  return [
    `$${START_USD.toLocaleString("en-US")} of practice money on live Solana prices`,
    `At most $${plan.tradeUsd} a trade, ${plan.maxOpen} trades at once. Small coins get less`,
    `No new trades once $${plan.dayUsd} is lost or at risk today`,
    plan.strategy === "highcap"
      ? `Stop-loss at ${plan.stops.stopPct}% down. Half is sold at +150%, the rest later`
      : `Stop-loss at ${plan.stops.stopPct}% down, and a stop that follows the price up`,
    `Strategy: ${plan.name}, on ${plan.feeds.includes("new") ? "brand-new" : "trending"} coins`,
    ...(plan.rare
      ? ["This set-up waits for deep dips. It can go days without a trade"]
      : []),
  ];
}
