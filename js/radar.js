// 📡 Wallet Radar (Eugenius, 2026-12-23: "scan several tokens for shared
// holders and high-profit wallets, filter them, and let me track those
// wallets"). One scan reads each coin's biggest holders (RugCheck) and its
// newest larger trades (GeckoTerminal) and puts them together per wallet.
// It is a partial view: smaller holders and older trades are not in it.
// Pure functions, unit tested. For study and practice, not advice.

import { TRACK, addTrades, judge, newBook } from "./wallets.js?v=437513d5";

export const RADAR = {
  maxCoins: 12,
  minCoins: 2, // coins needed for a scan
  minTradeUsd: 100,
  highProfit: 100, // the least that counts as "high profit", in USD
  dustUsd: 20, // a smaller rest is not "holding"
  quietUsd: 250_000, // this much held with no trade seen = maybe an exchange
  botTrades: 20, // trades per coin
  confirm: 40, // wallets whose balances are read after a scan
  keepRows: 120,
  maxTracked: 8, // so each one is read again within about two minutes
  copyLiq: 10_000,
  copyMinUsd: 50,
};
export const FILTERS = {
  view: "all", // all | shared | profit
  minCoins: 1,
  minProfit: 0,
  minWin: 0,
  hideBots: true,
  hideQuiet: true,
};

const ADDR = /[1-9A-HJ-NP-Za-km-z]{32,44}/g;
// Coin addresses in a pasted text (also inside links), each once.
export const parseTokens = (text) => [
  ...new Set(String(text || "").match(ADDR) || []),
];

// pairs: DEX Screener pools (terminal shape), one per coin.
export const newScan = (pairs, at = Date.now()) => ({
  at,
  coins: pairs.map((p) => ({
    address: p.token.address,
    symbol: p.token.symbol,
    pool: p.pool,
    px: p.priceUsd || 0,
    holders: null, // number read, or null when they could not be read
    trades: null,
    since: 0, // time of the oldest trade read
  })),
  held: {}, // wallet -> token -> { pct, amount, creator, insider, label }
  checked: {}, // wallet -> token -> amount in the wallet now
  unread: {}, // wallet -> true when its balances could not be read
  book: newBook(),
});
const coinOf = (scan, token) => scan.coins.find((c) => c.address === token);

// list: holders.fromRugCheck(report)
export function addHolders(scan, token, list) {
  coinOf(scan, token).holders = list.holders.length;
  for (const h of list.holders)
    (scan.held[h.wallet] ||= {})[token] = {
      pct: h.pct,
      amount: h.amount,
      creator: !!h.creator,
      insider: !!h.insider,
      label: h.label || "",
    };
}

// trades: api.trades(...), newest first
export function addCoinTrades(scan, token, trades, now = Date.now()) {
  const c = coinOf(scan, token);
  const times = trades.map((t) => Date.parse(t.time)).filter(Number.isFinite);
  c.trades = trades.length;
  c.since = times.length ? Math.min(...times) : 0;
  addTrades(scan.book, c, trades, now, {
    ...TRACK,
    minTradeUsd: RADAR.minTradeUsd,
  });
}

// What a wallet really holds of the scanned coins: { coins: [{ address, amount }] }
export function addBalances(scan, wallet, holdings) {
  const has = new Map(holdings.coins.map((c) => [c.address, c.amount]));
  scan.checked[wallet] = Object.fromEntries(
    scan.coins.map((c) => [c.address, has.get(c.address) || 0]),
  );
}

function row(scan, wallet) {
  const held = scan.held[wallet] || {};
  const now = scan.checked[wallet];
  const seen = scan.book.wallets[wallet] || { seen: 0, coins: {} };
  const j = judge(seen);
  const coins = [];
  let open = 0;
  for (const c of scan.coins) {
    const h = held[c.address];
    const t = seen.coins[c.address];
    if (!h && !t && !now?.[c.address]) continue;
    // Only a balance read from the chain counts as holding. A buy with no sale
    // seen does not: on 2026-12-23 four wallets that looked like they held 3 or
    // 4 of the coins held one at most (smaller sales aren't in the trades).
    const amount = now ? now[c.address] : (h?.amount ?? 0);
    const usd = amount * c.px;
    const holds = usd >= RADAR.dustUsd || (!now && !!h);
    // Open profit only for coins it was seen buying and still has.
    const part = t?.held > 0 ? Math.min(1, amount / t.held) : 0;
    if (holds && part) open += part * (t.held * c.px - t.cost);
    if (!holds && !t) continue;
    coins.push({
      address: c.address,
      symbol: c.symbol,
      holds,
      // Bought with no sale seen, balance not read: may still hold it.
      maybe: !holds && !now && t.held * c.px >= RADAR.dustUsd,
      usd: holds ? usd : 0,
      pct: h?.pct ?? null,
      pnl: t?.pnl ?? 0,
      traded: !!t,
      creator: !!h?.creator,
      insider: !!h?.insider,
    });
  }
  const heldUsd = coins.reduce((s, c) => s + c.usd, 0);
  return {
    wallet,
    label: Object.values(held).find((h) => h.label)?.label || "",
    coins,
    n: coins.length,
    held: coins.filter((c) => c.holds).length,
    heldUsd,
    pnl: j.pnl,
    open,
    closed: j.coins,
    wins: j.wins,
    winPct: j.coins ? (j.wins / j.coins) * 100 : null,
    trades: j.trades,
    seen: j.seen,
    checked: !!now,
    unread: !!scan.unread[wallet],
    bot:
      j.why.startsWith("bot") ||
      (j.trades > 0 &&
        j.trades / Object.keys(seen.coins).length >= RADAR.botTrades),
    quiet: !j.trades && heldUsd >= RADAR.quietUsd,
    unseen: j.unseen > TRACK.maxUnseen,
    creator: coins.some((c) => c.creator),
    insider: coins.some((c) => c.insider),
  };
}

const order = {
  all: (a, b) =>
    (b.held > 1 ? b.held : 0) - (a.held > 1 ? a.held : 0) || b.pnl - a.pnl,
  shared: (a, b) => b.held - a.held || b.heldUsd - a.heldUsd,
  profit: (a, b) => b.pnl - a.pnl,
};
const shared = (r) => r.held >= 2;

// Every wallet worth listing: it holds two or more of the coins, or it is
// ahead on what it was seen buying and selling. The rest is left out.
export function rows(scan) {
  const ids = new Set([
    ...Object.keys(scan.held),
    ...Object.keys(scan.book.wallets),
  ]);
  return [...ids]
    .map((w) => row(scan, w))
    .filter((r) => shared(r) || r.pnl > 0)
    .sort(order.all);
}
// The wallets whose balances are worth reading, best first: those that may hold
// several of the coins, then the biggest known holders, who may own smaller
// amounts of the other coins too.
export function toConfirm(scan, limit = RADAR.confirm) {
  const ids = new Set([
    ...Object.keys(scan.held),
    ...Object.keys(scan.book.wallets),
  ]);
  const may = (r) => r.held + r.coins.filter((c) => c.maybe).length;
  return [...ids]
    .filter((w) => !scan.checked[w] && !scan.unread[w])
    .map((w) => row(scan, w))
    .filter((r) => !r.bot && !r.quiet && (r.held || may(r) >= 2))
    .sort(
      (a, b) =>
        Math.max(2, may(b)) - Math.max(2, may(a)) ||
        Number(may(b) >= 2) - Number(may(a) >= 2) ||
        b.heldUsd - a.heldUsd,
    )
    .slice(0, limit)
    .map((r) => r.wallet);
}

// The part that is saved: the best of both lists, so a long list of shared
// holders can't push the profitable wallets out.
export function trim(list, keep = RADAR.keepRows) {
  const half = [
    ...[...list].sort(order.shared).slice(0, keep / 2),
    ...[...list].sort(order.profit).slice(0, keep / 2),
  ];
  return [...new Set(half)].sort(order.all);
}

export function applyFilters(list, f = FILTERS) {
  return list
    .filter((r) => {
      if (f.view === "shared" && !shared(r)) return false;
      if (f.view === "profit" && !(r.pnl >= RADAR.highProfit)) return false;
      if ((f.view === "shared" ? r.held : r.n) < f.minCoins) return false;
      if (f.minProfit > 0 && r.pnl < f.minProfit) return false;
      if (f.minWin > 0 && !(r.winPct >= f.minWin)) return false;
      if (f.hideBots && r.bot) return false;
      return !(f.hideQuiet && r.quiet);
    })
    .sort(order[f.view] || order.all);
}
export const cleanFilters = (f = {}) => {
  const n = (k) => (Number(f?.[k]) >= 0 ? Number(f[k]) : FILTERS[k]);
  return {
    view: Object.hasOwn(order, f?.view) ? f.view : FILTERS.view,
    minCoins: n("minCoins"),
    minProfit: n("minProfit"),
    minWin: n("minWin"),
    hideBots: f?.hideBots !== false,
    hideQuiet: f?.hideQuiet !== false,
  };
};

// What to be careful about with this wallet, in plain words.
export function warnings(r) {
  return [
    r.bot && "trades like a bot",
    r.quiet && "big and quiet: may be an exchange or a team",
    r.creator && "made one of these coins",
    r.insider && "insider (RugCheck)",
    r.unseen && "sold coins it wasn't seen buying",
    r.wins === 1 && "profit from one coin",
    r.unread && "balances not readable, so it may not be trackable",
  ].filter(Boolean);
}

// "" when a tracked wallet's buy can be copied on paper, else the reason.
export function copyProblem({ pair, amount, paid, open }) {
  if (!pair || amount * pair.priceUsd < RADAR.copyMinUsd) return "too small";
  if (!paid) return "it didn't pay for it";
  if ((pair.liquidity || 0) < RADAR.copyLiq) return "too little liquidity";
  if (open.some((c) => c.token === pair.token.address)) return "already copied";
  if (open.length >= 3) return "3 copies already open";
  return "";
}
