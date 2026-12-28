// 🏅 Wallet tracker (Eugenius, 2026-12-23: "a wallet tracker tab that collects
// all the profitable best pump.fun traders"). There is no free ranking of
// pump.fun wallets a sold app may reuse, so the terminal builds its own from
// public trades: every coin it reads adds buys and sells to each wallet's
// record. It is a partial view: only the coins, sizes and hours it has read.
// Pure functions, unit tested. For study and practice, not advice.

export const TRACK = {
  minTradeUsd: 200, // smaller trades are not read, so 300 trades span hours
  minBuyers: 500, // different buyers in 24h
  minLiq: 10_000,
  maxPerBuyer: 1_000, // more 24h volume per buyer than this = traded in circles
  coins: 20, // coins read in turn
  minCoins: 3, // coins closed before a wallet is ranked
  minWinPct: 50,
  maxBestShare: 0.7, // of all gains from one coin = one lucky hit
  maxUnseen: 0.5, // of its sales, coins it was never seen buying
  flipSec: 15, // sold this soon after buying = a bot
  keepMs: 14 * 86_400_000,
  maxWallets: 2_500,
};

export const newBook = () => ({ coins: {}, wallets: {} });

// The pump.fun coins worth reading: many different buyers, real liquidity.
export function pickCoins(pools, skip = () => false, cfg = TRACK) {
  const seen = new Set();
  return pools
    .filter((p) => {
      const t = p.token?.address || "";
      const buyers = p.txns?.h24?.buyers || 0;
      if (!t.endsWith("pump") || seen.has(t) || skip(t)) return false;
      if (buyers < cfg.minBuyers || !(p.liquidity >= cfg.minLiq)) return false;
      if ((p.volume?.h24 || 0) / buyers > cfg.maxPerBuyer) return false;
      seen.add(t);
      return true;
    })
    .slice(0, cfg.coins);
}

// Adds one coin's newest trades to the book (in place). Trades already
// counted are left out. Returns the new ones, oldest first.
export function addTrades(book, coin, trades, now = Date.now(), cfg = TRACK) {
  const c = (book.coins[coin.address] ||= { last: 0, ids: [] });
  c.symbol = coin.symbol;
  c.pool = coin.pool;
  c.at = now;
  const old = new Set(c.ids);
  const fresh = trades
    .map((t) => ({ ...t, at: Date.parse(t.time), qty: Number(t.amount) }))
    .filter(
      (t) =>
        t.wallet &&
        t.at >= c.last &&
        !old.has(t.id) &&
        t.usd >= cfg.minTradeUsd &&
        t.qty > 0,
    )
    .reverse() // the source lists the newest first
    .sort((a, b) => a.at - b.at);
  for (const t of fresh) {
    const w = (book.wallets[t.wallet] ||= { seen: 0, coins: {} });
    const p = (w.coins[coin.address] ||= {
      held: 0, // amount bought and not sold yet, as far as seen
      cost: 0,
      pnl: 0,
      sold: 0, // USD from sales
      unseen: 0, // USD from sales of coins it wasn't seen buying
      buys: 0,
      sells: 0,
      flips: 0,
      buyAt: 0,
      at: 0,
    });
    if (t.kind === "buy") {
      p.held += t.qty;
      p.cost += t.usd;
      p.buys++;
      p.buyAt = t.at;
    } else {
      const part = Math.min(p.held, t.qty);
      const got = (t.usd * part) / t.qty;
      const paid = p.held > 0 ? (p.cost * part) / p.held : 0;
      p.pnl += got - paid;
      p.held -= part;
      p.cost -= paid;
      p.sold += t.usd;
      p.unseen += t.usd - got;
      p.sells++;
      if (part > 0 && t.at - p.buyAt <= cfg.flipSec * 1000) p.flips++;
    }
    p.at = t.at;
    w.seen = Math.max(w.seen, t.at);
  }
  if (fresh.length) {
    c.last = fresh.at(-1).at;
    c.ids = [
      ...(c.last === fresh[0].at ? c.ids : []),
      ...fresh.filter((t) => t.at === c.last).map((t) => t.id),
    ];
  }
  return fresh;
}

const ADDR = /[1-9A-HJ-NP-Za-km-z]{32,44}/g;
const cleanName = (s) =>
  String(s || "")
    .replace(/[<>"{}[\]]/g, "")
    .replace(/^[\s,:;|=-]+|[\s,:;|=-]+$/g, "")
    .slice(0, 24);
// A pasted wallet list -> [{ name, wallet }]. Takes an exported JSON list or
// one wallet per line with its name before or after it. Text only: nothing in
// it is run, and lines without exactly one address are left out.
export function parseWallets(text, max = 300) {
  const out = new Map();
  const add = (wallet, name) => {
    if (out.size < max && !out.has(wallet))
      out.set(wallet, {
        wallet,
        name: cleanName(name) || `Wallet ${wallet.slice(0, 4)}`,
      });
  };
  try {
    const j = JSON.parse(text);
    for (const r of Array.isArray(j) ? j : Object.values(j).flat()) {
      const v = typeof r === "string" ? [r] : Object.values(r || {});
      const wallet = v.find(
        (s) => typeof s === "string" && s.match(ADDR)?.[0] === s,
      );
      if (wallet) add(wallet, r.name || r.label || r.handle);
    }
  } catch {
    for (const line of String(text).split(/\r?\n/)) {
      const m = line.match(ADDR);
      if (m?.length === 1) add(m[0], line.replace(m[0], " "));
    }
  }
  return [...out.values()];
}

// One wallet's record -> its numbers and where it stands:
// "ranked" (passes every rule), "early" (ahead, too few coins yet) or "out".
export function judge(w, cfg = TRACK) {
  const all = Object.values(w.coins);
  // A coin counts once it was seen bought and sold.
  const done = all.filter((p) => p.sold - p.unseen > 0);
  const sum = (l, k) => l.reduce((s, p) => s + p[k], 0);
  const wins = done.filter((p) => p.pnl > 0);
  const gains = sum(wins, "pnl");
  const best = Math.max(0, ...wins.map((p) => p.pnl));
  const sold = sum(all, "sold");
  const r = {
    pnl: sum(all, "pnl"),
    coins: done.length,
    wins: wins.length,
    trades: sum(all, "buys") + sum(all, "sells"),
    seen: w.seen,
    unseen: sold ? sum(all, "unseen") / sold : 0,
  };
  const sells = sum(all, "sells");
  const flips = sum(all, "flips");
  let why = "";
  if (flips >= 3 && flips / sells > 0.3) why = "bot: sells within seconds";
  else if (r.unseen > cfg.maxUnseen) why = "sells coins it wasn't seen buying";
  else if (!done.length) why = "nothing bought and sold yet";
  else if (r.pnl <= 0) why = "not in profit";
  else if (done.length >= cfg.minCoins) {
    if ((wins.length / done.length) * 100 < cfg.minWinPct)
      why = "wins less than half";
    else if (best / gains > cfg.maxBestShare) why = "one lucky coin";
  }
  r.why = why;
  r.state = why ? "out" : done.length >= cfg.minCoins ? "ranked" : "early";
  return r;
}

// A wallet's page on Solscan; `trades` opens its list of swaps there. Solscan's
// data API needs a paid key that may not sit in a web page or be relayed to
// users, so the app links to Solscan and shows only what it read itself.
export const solscan = (wallet, trades = false) =>
  `https://solscan.io/account/${encodeURIComponent(wallet)}${trades ? "#defiactivities" : ""}`;

// The coins a wallet traded last, newest first, with the profit seen on each.
export function recent(book, wallet, n = 6) {
  return Object.entries(book.wallets[wallet]?.coins || {})
    .map(([token, p]) => ({
      token,
      symbol: book.coins[token]?.symbol || `${token.slice(0, 4)}…`,
      buys: p.buys,
      sells: p.sells,
      at: p.at,
      pnl: p.sold - p.unseen > 0 ? p.pnl : null, // null: nothing closed yet
    }))
    .sort((a, b) => b.at - a.at)
    .slice(0, n);
}

// Ranked wallets first, then the promising ones, each by profit seen.
export function ranking(book, cfg = TRACK) {
  const order = { ranked: 0, early: 1 };
  return Object.entries(book.wallets)
    .map(([wallet, w]) => ({ wallet, ...judge(w, cfg) }))
    .filter((r) => r.state !== "out")
    .sort((a, b) => order[a.state] - order[b.state] || b.pnl - a.pnl);
}

// The top five to follow by themselves (Eugenius, 2026-12-25): the first five
// of the ranking, without the ones he removed. The list moves with every
// reading, so places change at most every `everyMs`; until then a free place is
// filled and the rest stay.
export const TOP = { size: 5, everyMs: 10 * 60_000 };
export function topFive(rows, now = [], { skip = [], renew = true } = {}) {
  const off = new Set(skip);
  const can = rows.filter((r) => !off.has(r.wallet));
  const had = new Set(now);
  const first = renew ? [] : can.filter((r) => had.has(r.wallet));
  const kept = new Set(first.map((r) => r.wallet));
  const pick = new Set(
    [...first, ...can.filter((r) => !kept.has(r.wallet))]
      .slice(0, TOP.size)
      .map((r) => r.wallet),
  );
  return can.filter((r) => pick.has(r.wallet)); // best first
}

// Drops old records, and the least useful wallets when there are too many.
export function prune(book, now = Date.now(), cfg = TRACK) {
  for (const [id, w] of Object.entries(book.wallets)) {
    for (const [t, p] of Object.entries(w.coins))
      if (now - p.at > cfg.keepMs) delete w.coins[t];
    if (!Object.keys(w.coins).length) delete book.wallets[id];
  }
  for (const [t, c] of Object.entries(book.coins))
    if (now - c.at > cfg.keepMs) delete book.coins[t];
  const ids = Object.keys(book.wallets);
  if (ids.length > cfg.maxWallets) {
    const worth = (id) => {
      const w = book.wallets[id];
      const j = judge(w, cfg);
      return (
        (j.state === "ranked" ? 1e6 : j.state === "early" ? 1e5 : 0) +
        Object.keys(w.coins).length * 1e3 +
        w.seen / 1e12
      );
    };
    const by = new Map(ids.map((id) => [id, worth(id)]));
    ids.sort((a, b) => by.get(b) - by.get(a));
    for (const id of ids.slice(cfg.maxWallets)) delete book.wallets[id];
  }
  return book;
}
