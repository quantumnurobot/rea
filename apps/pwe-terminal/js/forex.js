// 💱 Forex practice (Eugenius, 2026-12-23: "build a secondary option of trading
// forex for both major and minor currencies", "both directions of long and
// short"). Pure maths: pairs, pips, spreads, candles for cross pairs, the
// practice account and the rule check on past candles. forexfeed.js brings the
// prices, forexdesk.js the screen. No broker, no real orders, no Auto.

// In market order, so EUR before USD gives EURUSD and USD before JPY USDJPY.
const ORDER = ["EUR", "GBP", "AUD", "NZD", "USD", "CAD", "CHF", "JPY"];
const NAMES = {
  EUR: "Euro",
  GBP: "British pound",
  AUD: "Australian dollar",
  NZD: "New Zealand dollar",
  USD: "US dollar",
  CAD: "Canadian dollar",
  CHF: "Swiss franc",
  JPY: "Japanese yen",
};

// Practice spreads in pips. The free feeds show exchange prices, whose spread
// is not what a retail forex account pays, so these typical sizes are used.
const SPREAD = {
  EURUSD: 1,
  GBPUSD: 1.4,
  USDJPY: 1.2,
  USDCHF: 1.5,
  AUDUSD: 1.3,
  USDCAD: 1.6,
  NZDUSD: 1.8,
  EURGBP: 1.5,
  EURJPY: 1.8,
  EURCHF: 1.9,
  AUDJPY: 2,
  GBPJPY: 2.6,
};
const MINOR_SPREAD = 3;

export const PAIRS = ORDER.flatMap((base, i) =>
  ORDER.slice(i + 1).map((quote) => {
    const id = base + quote;
    const major = base === "USD" || quote === "USD";
    return Object.freeze({
      id,
      base,
      quote,
      name: `${NAMES[base]} / ${NAMES[quote]}`,
      major,
      pip: quote === "JPY" ? 0.01 : 0.0001,
      digits: quote === "JPY" ? 3 : 5,
      spread: SPREAD[id] ?? MINOR_SPREAD,
      // The most US retail accounts may use: 50:1 on majors, 20:1 on the rest.
      leverage: major ? 50 : 20,
      // No free feed has intraday candles for the New Zealand dollar.
      slow: base === "NZD" || quote === "NZD",
    });
  }),
);
const byId = new Map(PAIRS.map((p) => [p.id, p]));
export const pairOf = (id) => byId.get(id) || null;

export const TFS = ["1m", "5m", "15m", "1h", "4h", "1d"];
export const TF_SEC = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "1h": 3600,
  "4h": 14400,
  "1d": 86400,
};
export const tfsFor = (pair) => (pair.slow ? ["1d"] : TFS);

// ---------- prices ----------
// `usd` holds what one unit of each currency is worth in dollars.
export function midOf(pair, usd) {
  const b = usd[pair.base];
  const q = usd[pair.quote];
  return b > 0 && q > 0 ? b / q : null;
}
export function quoteOf(pair, usd) {
  const mid = midOf(pair, usd);
  if (!mid) return null;
  const half = (pair.spread * pair.pip) / 2;
  return { mid, bid: mid - half, ask: mid + half };
}

// ---------- candles ----------
// A minor pair is two dollar pairs combined. The two highs of a candle don't
// happen at the same moment, so each candle is built from the opens and closes
// of finer ones: its wicks are close, not exact.
export const FINER = {
  "1m": "1m",
  "5m": "1m",
  "15m": "5m",
  "1h": "15m",
  "4h": "1h",
  "1d": "4h",
};
const inverse = (c) => ({
  time: c.time,
  open: 1 / c.open,
  high: 1 / c.low,
  low: 1 / c.high,
  close: 1 / c.close,
});
// A dollar pair's candles as dollars per unit of its other currency.
export const inUsd = (pair, rows) =>
  pair.base === "USD" ? rows.map(inverse) : rows;

export function crossCandles(baseRows, quoteRows, sec) {
  const out = [];
  let i = -1;
  let j = -1;
  const times = [
    ...new Set([...baseRows, ...quoteRows].map((c) => c.time)),
  ].sort((a, b) => a - b);
  for (const t of times) {
    while (i + 1 < baseRows.length && baseRows[i + 1].time <= t) i++;
    while (j + 1 < quoteRows.length && quoteRows[j + 1].time <= t) j++;
    if (i < 0 || j < 0) continue;
    // A leg with no trade in this slot stays at its last price.
    const at = (c, k) => (c.time === t ? c[k] : c.close);
    const open = at(baseRows[i], "open") / at(quoteRows[j], "open");
    const close = baseRows[i].close / quoteRows[j].close;
    const time = Math.floor(t / sec) * sec;
    const last = out.at(-1);
    if (last?.time === time) {
      last.high = Math.max(last.high, open, close);
      last.low = Math.min(last.low, open, close);
      last.close = close;
    } else
      out.push({
        time,
        open,
        high: Math.max(open, close),
        low: Math.min(open, close),
        close,
      });
  }
  return out;
}

// The newest price moves the last candle, or starts the next one.
export function pushPrice(rows, price, nowSec, sec) {
  const last = rows.at(-1);
  if (!last || !(price > 0)) return null;
  const time = Math.floor(nowSec / sec) * sec;
  if (time < last.time) return null;
  if (time === last.time) {
    last.high = Math.max(last.high, price);
    last.low = Math.min(last.low, price);
    last.close = price;
    return last;
  }
  const next = {
    time,
    open: last.close,
    high: Math.max(last.close, price),
    low: Math.min(last.close, price),
    close: price,
  };
  rows.push(next);
  return next;
}

// ---------- practice account ----------
export const START = 10_000;
const LOT = 100_000;
const CLOSE_OUT = 0.5; // equity under half the margin in use closes everything
const HISTORY = 500;
export const newAccount = () => ({
  balance: START,
  open: [],
  closed: [],
  nextId: 1,
});
// Anything unreadable in the browser's storage starts a fresh account.
export function readAccount(saved) {
  const ok =
    saved &&
    Number.isFinite(saved.balance) &&
    Array.isArray(saved.open) &&
    Array.isArray(saved.closed) &&
    saved.open.every((t) => pairOf(t?.pair) && t.units > 0 && t.entry > 0);
  return ok ? saved : newAccount();
}

const sign = (side) => (side === "long" ? 1 : -1);
export const pipsOf = (pair, side, from, to) =>
  ((to - from) * sign(side)) / pair.pip;
// What the trade would close at now: a long sells at the bid, a short buys
// back at the ask.
const exitPrice = (side, q) => (side === "long" ? q.bid : q.ask);

// Dollars, for a move of the pair from the entry to `price`.
const dollars = (t, price, usd) =>
  (price - t.entry) * sign(t.side) * t.units * usd[pairOf(t.pair).quote];

export function plan({ pair, side, lots, stopPips, targetPips }, usd) {
  const q = quoteOf(pair, usd);
  if (!q) return null;
  const units = Math.round(lots * LOT);
  const entry = side === "short" ? q.bid : q.ask;
  const pipUsd = units * pair.pip * usd[pair.quote];
  const s = sign(side);
  return {
    units,
    entry,
    pipUsd,
    margin: (units * usd[pair.base]) / pair.leverage,
    spreadUsd: pipUsd * pair.spread,
    stop: stopPips > 0 ? entry - s * stopPips * pair.pip : null,
    target: targetPips > 0 ? entry + s * targetPips * pair.pip : null,
    riskUsd: stopPips > 0 ? pipUsd * stopPips : null,
    gainUsd: targetPips > 0 ? pipUsd * targetPips : null,
  };
}

// The lots that lose `riskPct` of the balance at the stop.
export function lotsForRisk({ pair, balance, riskPct, stopPips }, usd) {
  const perLot = LOT * pair.pip * (usd[pair.quote] || 0) * stopPips;
  if (!(perLot > 0)) return null;
  return Math.floor(((balance * riskPct) / 100 / perLot) * 100) / 100;
}

export function worth(acct, usd) {
  let profit = 0;
  let margin = 0;
  for (const t of acct.open) {
    const pair = pairOf(t.pair);
    const q = quoteOf(pair, usd);
    margin += t.margin;
    if (q) profit += dollars(t, exitPrice(t.side, q), usd);
  }
  const equity = acct.balance + profit;
  return { profit, margin, equity, free: equity - margin };
}

export function openTrade(acct, order, usd, now) {
  const { pair, side, lots, stopPips, targetPips } = order;
  if (side !== "long" && side !== "short")
    throw new Error("Pick long or short");
  if (!(lots >= 0.01 && lots <= 100))
    throw new Error("Pick a size from 0.01 to 100 lots");
  if (stopPips < 0 || targetPips < 0)
    throw new Error("Stop and target can't be negative");
  if (stopPips > 0 && stopPips <= pair.spread)
    throw new Error(
      `The stop must be wider than the ${pair.spread} pip spread`,
    );
  const p = plan(order, usd);
  if (!p) throw new Error("No price yet");
  // A far stop on a short fall below zero is a typing slip.
  if ((p.stop ?? 1) <= 0 || (p.target ?? 1) <= 0)
    throw new Error("That stop or target is out of range");
  const { free } = worth(acct, usd);
  if (p.margin > free)
    throw new Error(
      `Needs $${p.margin.toFixed(2)} margin, $${Math.max(0, free).toFixed(2)} is free`,
    );
  const trade = {
    id: acct.nextId,
    pair: pair.id,
    side,
    lots,
    units: p.units,
    entry: p.entry,
    stop: p.stop,
    target: p.target,
    margin: p.margin,
    at: now,
  };
  return {
    trade,
    acct: { ...acct, nextId: acct.nextId + 1, open: [...acct.open, trade] },
  };
}

export function closeTrade(acct, id, usd, now, why = "closed by you", price) {
  const t = acct.open.find((o) => o.id === id);
  const pair = t && pairOf(t.pair);
  const q = pair && quoteOf(pair, usd);
  if (!q) return { acct, trade: null };
  const exit = price ?? exitPrice(t.side, q);
  const trade = {
    ...t,
    exit,
    closedAt: now,
    why,
    pips: pipsOf(pair, t.side, t.entry, exit),
    profit: dollars(t, exit, usd),
  };
  return {
    trade,
    acct: {
      ...acct,
      balance: acct.balance + trade.profit,
      open: acct.open.filter((o) => o.id !== id),
      closed: [trade, ...acct.closed].slice(0, HISTORY),
    },
  };
}

// Stops, targets and the margin close-out. A stop fills at the price seen, so
// a jump past it costs more than planned, like in a real market.
export function settle(acct, usd, now) {
  const done = [];
  const close = (id, why, price) => {
    const r = closeTrade(acct, id, usd, now, why, price);
    acct = r.acct;
    if (r.trade) done.push(r.trade);
  };
  for (const t of acct.open) {
    const q = quoteOf(pairOf(t.pair), usd);
    if (!q) continue;
    const px = exitPrice(t.side, q);
    const s = sign(t.side);
    if (t.stop && (px - t.stop) * s <= 0) close(t.id, "stop");
    else if (t.target && (px - t.target) * s >= 0)
      close(t.id, "target", t.target);
  }
  const w = worth(acct, usd);
  // Judged only when every open trade has a price.
  const priced = acct.open.every((t) => quoteOf(pairOf(t.pair), usd));
  if (acct.open.length && priced && w.equity < w.margin * CLOSE_OUT)
    for (const t of acct.open) close(t.id, "margin close-out");
  return { acct, done };
}

export function stats(acct) {
  const n = acct.closed.length;
  const wins = acct.closed.filter((t) => t.profit > 0).length;
  return {
    n,
    wins,
    winPct: n ? (wins / n) * 100 : null,
    profit: acct.closed.reduce((a, t) => a + t.profit, 0),
  };
}

// ---------- rule check on past candles ----------
// Only counts what a rule did on the candles on the chart, both directions and
// after the spread. It never says what to do now.
function ema(values, len) {
  const k = 2 / (len + 1);
  let e = values[0];
  return values.map((v) => (e = v * k + e * (1 - k)));
}
export const RULES = {
  breakout: {
    name: "20-candle breakout",
    make: (c) => (i) => {
      if (i < 20) return 0;
      const before = c.slice(i - 20, i);
      if (c[i].close > Math.max(...before.map((x) => x.high))) return 1;
      if (c[i].close < Math.min(...before.map((x) => x.low))) return -1;
      return 0;
    },
  },
  ema: {
    name: "EMA 9 / 21 cross",
    make: (c) => {
      const close = c.map((x) => x.close);
      const f = ema(close, 9);
      const s = ema(close, 21);
      return (i) => {
        if (i < 22) return 0;
        const now = f[i] > s[i];
        return now === f[i - 1] > s[i - 1] ? 0 : now ? 1 : -1;
      };
    },
  },
  // His code: GR = the longer move up, the last candle down → long; RG mirrors.
  pakwone: {
    name: "Pakwone GR / RG (12 candles vs 1)",
    make: (c) => (i) => {
      if (i < 13) return 0;
      const long = Math.sign(c[i - 1].close - c[i - 13].close);
      const short = Math.sign(c[i].close - c[i].open);
      return long && short === -long ? long : 0;
    },
  },
};
const STOP_ATR = 1.5;
const TARGET_R = 1.5;
export const EXITS = `stop ${STOP_ATR} × ATR(14), target ${TARGET_R} × the stop`;

function atrs(c, len = 14) {
  let sum = 0;
  const tr = c.map((x, i) =>
    i
      ? Math.max(x.high, c[i - 1].close) - Math.min(x.low, c[i - 1].close)
      : x.high - x.low,
  );
  return tr.map((v, i) => {
    sum += v - (i >= len ? tr[i - len] : 0);
    return i >= len ? sum / len : null;
  });
}
// One trade from the open of candle i+1. Returns its result in R and the
// candle it ended on, or null when it never ended.
function runOne(c, i, dir, atr, spread) {
  const risk = atr * STOP_ATR;
  const entry = c[i + 1].open;
  const cost = spread / risk;
  for (let k = i + 1; k < c.length; k++) {
    // Both touched in one candle: count the stop.
    if (dir > 0 ? c[k].low <= entry - risk : c[k].high >= entry + risk)
      return { r: -1 - cost, end: k };
    const goal = entry + dir * risk * TARGET_R;
    if (dir > 0 ? c[k].high >= goal : c[k].low <= goal)
      return { r: TARGET_R - cost, end: k };
  }
  return null;
}
const summary = (list) => ({
  n: list.length,
  winPct: list.length
    ? (list.filter((r) => r > 0).length / list.length) * 100
    : null,
  avgR: list.length ? list.reduce((a, r) => a + r, 0) / list.length : null,
});
// `rows` must hold finished candles only.
export function checkRule(ruleId, rows, pair) {
  const rule = RULES[ruleId].make(rows);
  const atr = atrs(rows);
  const spread = pair.spread * pair.pip;
  const trades = [];
  const any = [];
  let busyTo = -1;
  for (let i = 0; i < rows.length - 1; i++) {
    if (!(atr[i] > 0)) continue;
    // The yardstick: every candle, both ways, same stop, target and spread.
    for (const dir of [1, -1]) {
      const r = runOne(rows, i, dir, atr[i], spread);
      if (r) any.push(r.r);
    }
    const dir = i > busyTo ? rule(i) : 0;
    if (!dir) continue;
    const r = runOne(rows, i, dir, atr[i], spread);
    busyTo = r ? r.end : rows.length;
    if (r) trades.push(r.r);
  }
  return { ...summary(trades), any: summary(any), candles: rows.length };
}
