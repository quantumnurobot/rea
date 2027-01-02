// 🧪 Simulated markets for PWE Demo Auto Trading (demodesk.html): forex,
// crypto and futures. Prices are a random walk with each market's own size of
// move; the starting prices are made up. Memecoins use the terminal's own
// launch simulator. Nothing here reads a real price.

export const MARKETS = {
  forex: {
    name: "Forex",
    mark: "💱",
    list: [
      ["EURUSD", "EUR/USD", 1.085, 5, 0.00004],
      ["GBPUSD", "GBP/USD", 1.27, 5, 0.00005],
      ["USDJPY", "USD/JPY", 148.2, 3, 0.00005],
      ["AUDUSD", "AUD/USD", 0.66, 5, 0.00005],
      ["USDCAD", "USD/CAD", 1.36, 5, 0.00004],
      ["USDCHF", "USD/CHF", 0.88, 5, 0.00004],
    ],
  },
  crypto: {
    name: "Crypto",
    mark: "₿",
    list: [
      ["BTC", "Bitcoin", 95000, 0, 0.00025],
      ["ETH", "Ethereum", 3400, 2, 0.0003],
      ["SOL", "Solana", 190, 2, 0.0004],
      ["XRP", "XRP", 2.2, 4, 0.0004],
      ["DOGE", "Dogecoin", 0.32, 5, 0.0005],
    ],
  },
  futures: {
    name: "Futures",
    mark: "📈",
    list: [
      ["ES", "S&P 500 (ES)", 6000, 2, 0.00012],
      ["NQ", "Nasdaq 100 (NQ)", 21500, 2, 0.00015],
      ["GC", "Gold (GC)", 2650, 1, 0.0001],
      ["CL", "Crude oil (CL)", 72, 2, 0.0002],
      ["6E", "Euro (6E)", 1.085, 5, 0.00004],
    ],
  },
};

export const instruments = (market) =>
  (MARKETS[market]?.list || []).map(([id, name, start, digits, vol]) => ({
    id,
    name,
    start,
    digits,
    vol, // typical move per second, as a share of price
    market,
  }));
export const allInstruments = () => Object.keys(MARKETS).flatMap(instruments);

// Box-Muller, from a plain Math.random (the demo needs no repeatable seed).
const gauss = (rnd = Math.random) => {
  const u = 1 - rnd();
  const v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
// One step of the walk: a small drift that wanders so trends form.
export function step(price, vol, trend, rnd) {
  const t = trend * 0.995 + gauss(rnd) * vol * 0.08;
  const p = price * (1 + t + gauss(rnd) * vol);
  return { price: Math.max(p, price * 0.5), trend: Math.max(-vol * 2, Math.min(vol * 2, t)) };
}

// One-minute candles ending at `last` (the walk is run backwards from it).
export function history(inst, last, endSec, bars = 240, rnd) {
  const out = [];
  let p = last;
  let trend = 0;
  for (let i = 0; i < bars; i++) {
    const open = p;
    let hi = p;
    let lo = p;
    for (let s = 0; s < 60; s += 5) {
      ({ price: p, trend } = step(p, inst.vol * Math.sqrt(5), trend, rnd));
      hi = Math.max(hi, p);
      lo = Math.min(lo, p);
    }
    // Backwards: this candle runs from p (older) to open (newer).
    out.push({ time: endSec - (i + 1) * 60, open: p, high: hi, low: lo, close: open });
  }
  return out.reverse();
}

// Push one price into the candles (one-minute buckets).
export function push(rows, price, nowSec) {
  const t = nowSec - (nowSec % 60);
  const last = rows[rows.length - 1];
  if (last && last.time === t) {
    last.high = Math.max(last.high, price);
    last.low = Math.min(last.low, price);
    last.close = price;
  } else {
    rows.push({ time: t, open: last ? last.close : price, high: price, low: price, close: price });
    if (rows.length > 600) rows.shift();
  }
  return rows;
}

export function ema(values, n) {
  const k = 2 / (n + 1);
  const out = [];
  let e = values[0];
  for (const v of values) out.push((e = e + k * (v - e)));
  return out;
}
export function atr(rows, n = 14) {
  if (rows.length < 2) return 0;
  const tr = rows.slice(1).map((r, i) => {
    const pc = rows[i].close;
    return Math.max(r.high - r.low, Math.abs(r.high - pc), Math.abs(r.low - pc));
  });
  const last = tr.slice(-n);
  return last.reduce((a, b) => a + b, 0) / last.length;
}

// The demo's Auto rule: EMA 9 crossing EMA 21 on closed one-minute candles.
// "buy", "sell" or "" for the candle that just closed.
export function signal(rows) {
  const closed = rows.slice(0, -1).map((r) => r.close);
  if (closed.length < 30) return "";
  const f = ema(closed, 9);
  const s = ema(closed, 21);
  const n = closed.length - 1;
  if (f[n - 1] <= s[n - 1] && f[n] > s[n]) return "buy";
  if (f[n - 1] >= s[n - 1] && f[n] < s[n]) return "sell";
  return "";
}

// Practice account: $10,000, 1% risk a trade, stop 1.5 ATR, target 2 stops.
export const START = 10_000;
export const RISK = 0.01;
export function open(acct, inst, side, price, a, now) {
  if (!(a > 0) || acct.open.some((t) => t.id === inst.id)) return null;
  const stopDist = a * 1.5;
  const qty = (acct.balance * RISK) / stopDist;
  const t = {
    id: inst.id,
    name: inst.name,
    market: inst.market,
    side,
    qty,
    entry: price,
    stop: side === "buy" ? price - stopDist : price + stopDist,
    target: side === "buy" ? price + stopDist * 2 : price - stopDist * 2,
    at: now,
  };
  acct.open.push(t);
  return t;
}
export const pnlOf = (t, price) => (t.side === "buy" ? price - t.entry : t.entry - price) * t.qty;
export function close(acct, id, price, why, now) {
  const i = acct.open.findIndex((t) => t.id === id);
  if (i < 0) return null;
  const [t] = acct.open.splice(i, 1);
  const pnl = pnlOf(t, price);
  acct.balance += pnl;
  const done = { ...t, exit: price, pnl, why, closedAt: now };
  acct.closed.unshift(done);
  if (acct.closed.length > 200) acct.closed.pop();
  return done;
}
// Stops and targets hit by this price.
export function hits(acct, id, price) {
  const t = acct.open.find((x) => x.id === id);
  if (!t) return "";
  if (t.side === "buy" ? price <= t.stop : price >= t.stop) return "stop";
  if (t.side === "buy" ? price >= t.target : price <= t.target) return "target";
  return "";
}
