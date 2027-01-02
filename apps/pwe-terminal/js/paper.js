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
// Read the book again next time (another window of the terminal changed it).
export function forget() {
  if (!inside) book = null;
}

// Runs fn on another book and puts the open one back as it was.
let inside = false;
export function inBook(key, start, fn) {
  const was = [KEY, START, book, inside];
  KEY = key;
  START = String(start);
  book = null;
  inside = true;
  try {
    return fn();
  } finally {
    [KEY, START, book, inside] = was;
  }
}
// One listener hears every filled trade { key, side, token, ... }, except the
// ones made through inBook. It can't stop or fail a trade.
let listener = null;
export const onTrade = (fn) => (listener = fn);
function tell(ev) {
  if (!listener || inside) return;
  try {
    listener({ key: KEY, ...ev });
  } catch (err) {
    console.error(err);
  }
}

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

// Adds the starting amount once more. Trades, holdings and the journal stay.
export function topUp() {
  const b = load();
  b.eth = (BigInt(b.eth) + BigInt(blank().eth)).toString();
  b.topUps = [...(b.topUps || []), new Date().toISOString()];
  save();
}

// Reset another book (for example the other chain's practice wallet) to its
// own starting balance; the open book resets in memory too.
export function resetKey(key) {
  if (key === KEY) return reset();
  let start = START_ETH;
  try {
    start = JSON.parse(localStorage.getItem(key))?.startEth || START_ETH;
  } catch {
    /* unreadable: start fresh */
  }
  try {
    localStorage.setItem(key, JSON.stringify(blank(start)));
  } catch {
    /* private mode */
  }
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

// Open positions from several books (for example both chains), with the book
// key. The open book is read from memory, others from storage.
export function holdingsFrom(keys) {
  const out = [];
  for (const k of new Set(keys)) {
    let t = {};
    if (k === KEY) t = load().tokens || {};
    else
      try {
        t = JSON.parse(localStorage.getItem(k))?.tokens || {};
      } catch {
        t = {};
      }
    for (const [address, h] of Object.entries(t))
      if (BigInt(h.amount || "0") > 0n)
        out.push({ address, ...h, amount: BigInt(h.amount), book: k });
  }
  return out;
}

// Closed trades from several books (for example the Solana and Base practice
// wallets), newest first. The open book is read from memory, others from
// storage, so the journal covers every chain instead of the one on screen.
export function closedFrom(keys) {
  const all = [];
  for (const k of new Set(keys)) {
    let c = [];
    if (k === KEY) c = load().closed || [];
    else
      try {
        c = JSON.parse(localStorage.getItem(k))?.closed || [];
      } catch {
        c = [];
      }
    for (const t of c) all.push({ ...t, book: k });
  }
  return all.sort((a, b) =>
    String(b.closedAt || "").localeCompare(String(a.closedAt || "")),
  );
}
export const closed = () => load().closed || [];

// Groups journal rows into whole trades: every sell of one position (same coin,
// same open time) counts once, so TP1/TP2/TP3 scale-outs are not three wins.
// R = P&L ÷ the money at risk at the planned stop (cost × riskPct).
export function positions(list = closed()) {
  const byKey = new Map();
  list.forEach((t, i) => {
    const key = t.openedAt
      ? `${t.side || "long"}|${t.token}|${t.openedAt}`
      : `row${i}`;
    const g = byKey.get(key) || {
      token: t.token,
      symbol: t.symbol,
      side: t.side || "long",
      openedAt: t.openedAt || null,
      closedAt: t.closedAt,
      pnlUsd: 0,
      costUsd: 0,
      sells: 0,
      open: false,
      preset: null,
      presetLabel: null,
      riskPct: null,
      pattern: null,
      priced: true,
    };
    if (!Number.isFinite(t.pnlUsd)) g.priced = false;
    g.pnlUsd += Number.isFinite(t.pnlUsd) ? t.pnlUsd : 0;
    g.costUsd += Number.isFinite(t.costUsd) ? t.costUsd : 0;
    g.sells += 1;
    if (t.closedAt > g.closedAt) g.closedAt = t.closedAt;
    g.preset = g.preset || t.preset || null;
    g.presetLabel = g.presetLabel || t.presetLabel || null;
    g.riskPct = g.riskPct ?? (t.riskPct > 0 ? t.riskPct : null);
    g.pattern = g.pattern || t.pattern || null;
    g.area = g.area || t.area || null;
    g.entryWhy = g.entryWhy || t.entryWhy || null;
    g.rules = g.rules ?? t.rules ?? null;
    // Rows are newest first: the first exit seen is the last one.
    g.exitWhy = g.exitWhy || t.exitWhy || null;
    byKey.set(key, g);
  });
  // The newest row of a position says whether it is still partly open.
  for (const t of list) {
    const key = t.openedAt
      ? `${t.side || "long"}|${t.token}|${t.openedAt}`
      : null;
    const g = key && byKey.get(key);
    if (g && g.newest === undefined) g.newest = t.partial === true;
  }
  return [...byKey.values()]
    .filter((g) => g.priced)
    .map(({ newest, ...g }) => ({
      ...g,
      open: newest === true,
      r:
        g.riskPct > 0 && g.costUsd > 0
          ? g.pnlUsd / ((g.costUsd * g.riskPct) / 100)
          : null,
    }));
}

// Journal totals over whole trades (see positions()).
export function journalStats(list = closed()) {
  const done = positions(list).filter((g) => !g.open);
  const realized = list.reduce(
    (s, t) => s + (Number.isFinite(t.pnlUsd) ? t.pnlUsd : 0),
    0,
  );
  const wins = done.filter((g) => g.pnlUsd > 0).length;
  return {
    count: done.length,
    sells: list.filter((t) => Number.isFinite(t.pnlUsd)).length,
    realized,
    wins,
    losses: done.length - wins,
    winRate: done.length ? (wins / done.length) * 100 : null,
  };
}

// Per-strategy scorecard over finished trades: win rate, average R, average
// P&L and progress toward the 200-trade proof gate. Not a forecast.
export const PROOF_TRADES = 200;
// Goes up when practice fills change so much that older results can't be
// compared. 2 (2026-12-29): the full price move on real coins, and no more
// closes at another coin's price.
export const FILL_RULES = 2;
// Sells kept in the journal. 200 trades sold in three parts are 600 rows; the
// simulator's many books stay shorter to save the browser's space.
const JOURNAL_ROWS = () => (KEY.startsWith("pwe.paper.sim.") ? 300 : 600);
export function presetStats(list = closed()) {
  const out = new Map();
  for (const g of positions(list).filter((x) => !x.open)) {
    const k = g.side === "short" ? "short" : g.preset || "untagged";
    const st = out.get(k) || {
      preset: k,
      label:
        k === "short"
          ? "📉 Paper shorts"
          : k === "untagged"
            ? "Earlier trades (no strategy tag)"
            : g.presetLabel || k,
      count: 0,
      wins: 0,
      pnlUsd: 0,
      rSum: 0,
      rCount: 0,
    };
    st.count += 1;
    if (g.pnlUsd > 0) st.wins += 1;
    st.pnlUsd += g.pnlUsd;
    if (Number.isFinite(g.r)) {
      st.rSum += g.r;
      st.rCount += 1;
    }
    out.set(k, st);
  }
  return [...out.values()]
    .map((st) => ({
      ...st,
      winRate: (st.wins / st.count) * 100,
      avgPnl: st.pnlUsd / st.count,
      avgR: st.rCount ? st.rSum / st.rCount : null,
      progress: Math.min(1, st.count / PROOF_TRADES),
    }))
    .sort((a, b) => b.count - a.count);
}

// Tags an open position with the strategy that bought it and the planned risk
// (percent from entry to stop). Kept until the position is fully sold.
export function tagPosition(token, tag) {
  const b = load();
  const h = b.tokens[token];
  if (!h || BigInt(h.amount) === 0n) return;
  h.tag = { ...(h.tag || {}), ...tag };
  save();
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
  why = null, // what closed it (sells): stop label, "manual", rug…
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
    if (held === 0n || !h.openedAt) {
      h.openedAt = new Date().toISOString();
      h.rules = FILL_RULES;
    }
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
      preset: h.tag?.preset || null,
      presetLabel: h.tag?.label || null,
      riskPct: h.tag?.riskPct ?? null,
      pattern: h.tag?.pattern || null,
      area: h.tag?.area || null, // the coin list it came from (areas.js)
      entryWhy: h.tag?.why || null,
      rules: h.rules ?? null, // the fill rules it was bought under
      x: h.tag?.x || null,
      exitWhy: why || null,
    });
    b.closed = b.closed.slice(0, JOURNAL_ROWS());
    if (BigInt(h.amount) === 0n) {
      delete h.openedAt;
      delete h.rules;
      delete h.tag;
    }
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
  tell({
    side,
    token,
    symbol,
    decimals,
    amountIn,
    amountOut,
    usdIn,
    usdOut,
    why,
    held, // before this trade
  });
  return result;
}
// Takes a position off the book and gives back amountOut without a journal
// row: for a coin whose price is gone, so it is neither a win nor a loss.
export function refund(token, amountOut, why = "") {
  const b = load();
  const h = b.tokens[token];
  if (!h || BigInt(h.amount) === 0n) return false;
  b.eth = (BigInt(b.eth) + BigInt(amountOut)).toString();
  b.history.unshift({
    time: new Date().toISOString(),
    side: "sell",
    token,
    symbol: h.symbol,
    decimals: h.decimals,
    amountIn: h.amount,
    amountOut: BigInt(amountOut).toString(),
    usdIn: h.costUsd,
    usdOut: h.costUsd,
    why,
  });
  b.history = b.history.slice(0, 200);
  delete b.tokens[token];
  save();
  tell({ side: "refund", token, why });
  return true;
}
export const bookKey = () => KEY;

// ---------- paper shorts (practice only) ----------
// A paper short "sells first": it locks practice ETH/SOL as collateral at the
// entry price and gains when the price falls. P&L = size × (1 − now/entry).
// The loss is capped at the collateral (liquidated at 2× the entry price).
export const shorts = () => load().shorts || [];

export function shortPnl(s, px) {
  if (!(px > 0) || !(s.entryPx > 0)) return { pnlUsd: null, pnlPct: null };
  const pct = Math.max(-100, (1 - px / s.entryPx) * 100);
  return { pnlUsd: (s.usd * pct) / 100, pnlPct: pct };
}

export function openShort({
  token,
  symbol,
  pool,
  sim,
  chain,
  entryPx,
  collateral,
  nativeUsd,
}) {
  const b = load();
  const wei = BigInt(collateral);
  if (wei <= 0n) throw new Error("Enter a size for the paper short");
  if (wei > BigInt(b.eth))
    throw new Error("Not enough practice balance for this short");
  if (!(entryPx > 0)) throw new Error("No live price for this coin yet");
  b.eth = (BigInt(b.eth) - wei).toString();
  b.shorts = b.shorts || [];
  const s = {
    id: `${token}:${Date.now()}`,
    token,
    symbol,
    pool,
    sim: !!sim,
    chain,
    entryPx,
    collateral: wei.toString(),
    usd: (Number(wei) / 1e18) * (nativeUsd || 0),
    openedAt: new Date().toISOString(),
  };
  b.shorts.push(s);
  b.history.unshift({ side: "short", symbol, usdIn: s.usd, time: s.openedAt });
  b.history = b.history.slice(0, 100);
  save();
  return s;
}

export function coverShort(id, px, why = "") {
  const b = load();
  const i = (b.shorts || []).findIndex((s) => s.id === id);
  if (i < 0) return null;
  const s = b.shorts[i];
  const { pnlUsd, pnlPct } = shortPnl(s, px);
  if (pnlPct === null) throw new Error("No live price to cover at");
  const back =
    (BigInt(s.collateral) * BigInt(Math.round((100 + pnlPct) * 1e4))) /
    1_000_000n;
  b.eth = (BigInt(b.eth) + back).toString();
  b.shorts.splice(i, 1);
  b.closed = b.closed || [];
  b.closed.unshift({
    side: "short",
    token: s.token,
    symbol: s.symbol,
    openedAt: s.openedAt,
    closedAt: new Date().toISOString(),
    entryPx: s.entryPx,
    exitPx: px,
    costUsd: s.usd,
    usdOut: s.usd + pnlUsd,
    pnlUsd,
    pnlPct,
    partial: false,
    why,
  });
  b.closed = b.closed.slice(0, JOURNAL_ROWS());
  b.history.unshift({
    side: "cover",
    symbol: s.symbol,
    usdOut: s.usd + pnlUsd,
    time: new Date().toISOString(),
  });
  b.history = b.history.slice(0, 100);
  save();
  return { ...s, pnlUsd, pnlPct, exitPx: px };
}

// Adds to (or takes from) the open book's SOL/ETH without a trade: deposits
// and withdrawals seen in the 👻 Phantom wallet, and the network fee of a
// failed practice transaction. Never below zero. Not in the trade history.
export function adjust(weiDelta, note = "") {
  const b = load();
  let v = BigInt(b.eth) + BigInt(weiDelta);
  if (v < 0n) v = 0n;
  b.eth = v.toString();
  b.moves = [
    { wei: BigInt(weiDelta).toString(), note, at: new Date().toISOString() },
    ...(b.moves || []),
  ].slice(0, 100);
  save();
  return v;
}
