// Practice wallet: paper funds traded against live quotes. Nothing is signed or
// sent to the chain; balances live in this browser's localStorage only.

let KEY = "pwe.paper";
export const START_ETH = "1"; // starting paper balance in ETH
let START = START_ETH;

// Separate books: the live Base practice wallet, and one per simulator chain.
export function useBook(key, start = START_ETH) {
  if (key === KEY) return;
  KEY = key;
  START = String(start);
  book = null;
}
export const startAmount = () => START;

const WEI = 10n ** 18n;

function blank(startEth = START) {
  const [w, f = ""] = String(startEth).split(".");
  const wei =
    BigInt(w || "0") * WEI + BigInt((f + "0".repeat(18)).slice(0, 18) || "0");
  return {
    eth: wei.toString(),
    startEth: String(startEth),
    tokens: {},
    history: [],
    closed: [], // trade journal: every sell, with entry, exit and P&L
    createdAt: new Date().toISOString(),
  };
}

let book = null;

export function load() {
  if (book) return book;
  try {
    book = JSON.parse(localStorage.getItem(KEY)) || blank();
  } catch {
    book = blank();
  }
  return book;
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(book));
  } catch {
    /* private mode: practice still works for this visit */
  }
}

export function reset(startEth = START) {
  book = blank(startEth);
  save();
  return book;
}

export const ethBalance = () => BigInt(load().eth);
export const tokenBalance = (token) =>
  BigInt(load().tokens[token]?.amount || "0");
export const holdings = () =>
  Object.entries(load().tokens).map(([address, h]) => ({
    address,
    ...h,
    amount: BigInt(h.amount),
  }));
export const history = () => load().history;
export const closed = () => load().closed || [];

// Journal totals: realized P&L, wins, losses and win rate over closed trades.
export function journalStats(list = closed()) {
  const done = list.filter((t) => Number.isFinite(t.pnlUsd));
  const realized = done.reduce((s, t) => s + t.pnlUsd, 0);
  const wins = done.filter((t) => t.pnlUsd > 0).length;
  return {
    count: done.length,
    realized,
    wins,
    losses: done.length - wins,
    winRate: done.length ? (wins / done.length) * 100 : null,
  };
}

// Applies a quoted swap to the paper book. side is "buy" (ETH -> token) or "sell".
export function applyTrade({
  side,
  token,
  symbol,
  decimals,
  amountIn,
  amountOut,
  usdIn,
  usdOut,
}) {
  const b = load();
  let result = { pnlUsd: null, pnlPct: null };
  amountIn = BigInt(amountIn);
  amountOut = BigInt(amountOut);
  const h = b.tokens[token] || { amount: "0", decimals, symbol, costUsd: 0 };
  const held = BigInt(h.amount);
  if (side === "buy") {
    if (amountIn > BigInt(b.eth))
      throw new Error("Not enough practice ETH for this trade");
    b.eth = (BigInt(b.eth) - amountIn).toString();
    h.amount = (held + amountOut).toString();
    h.costUsd += Number.isFinite(usdIn) ? usdIn : 0;
    if (held === 0n || !h.openedAt) h.openedAt = new Date().toISOString();
  } else {
    if (amountIn > held)
      throw new Error(`Not enough practice ${symbol} for this trade`);
    // Cost basis leaves in proportion to the share of the position sold.
    const share =
      held > 0n ? Number((amountIn * 1_000_000n) / held) / 1_000_000 : 1;
    const costOut = h.costUsd * share;
    h.amount = (held - amountIn).toString();
    h.costUsd -= costOut;
    b.eth = (BigInt(b.eth) + amountOut).toString();
    const pnl = (Number.isFinite(usdOut) ? usdOut : 0) - costOut;
    h.realizedUsd = (h.realizedUsd || 0) + pnl;
    // Journal: entry price is the average cost, exit the price of this sale.
    const units = Number(amountIn) / 10 ** (decimals ?? h.decimals ?? 18);
    b.closed = b.closed || [];
    b.closed.unshift({
      token,
      symbol,
      openedAt: h.openedAt || null,
      closedAt: new Date().toISOString(),
      entryPx: units > 0 ? costOut / units : null,
      exitPx: units > 0 && Number.isFinite(usdOut) ? usdOut / units : null,
      costUsd: costOut,
      usdOut: Number.isFinite(usdOut) ? usdOut : null,
      pnlUsd: Number.isFinite(usdOut) ? pnl : null,
      pnlPct:
        Number.isFinite(usdOut) && costOut > 0 ? (pnl / costOut) * 100 : null,
      partial: BigInt(h.amount) > 0n,
    });
    b.closed = b.closed.slice(0, 300);
    if (BigInt(h.amount) === 0n) delete h.openedAt;
    result = {
      pnlUsd: Number.isFinite(usdOut) ? pnl : null,
      pnlPct:
        Number.isFinite(usdOut) && costOut > 0 ? (pnl / costOut) * 100 : null,
    };
  }
  h.symbol = symbol;
  h.decimals = decimals;
  if (BigInt(h.amount) === 0n && !h.realizedUsd) delete b.tokens[token];
  else b.tokens[token] = h;
  b.history.unshift({
    time: new Date().toISOString(),
    side,
    token,
    symbol,
    decimals,
    amountIn: amountIn.toString(),
    amountOut: amountOut.toString(),
    usdIn,
    usdOut,
  });
  b.history = b.history.slice(0, 200);
  save();
  return result;
}
export const bookKey = () => KEY;
