// 🗂 Paper trading areas (Eugenius, 2026-12-28: "i want to paper trade all
// three areas - new pairs, trending, launch scan, axiom, and fomo", "tab filter
// of all headers of paper trading name"): every coin list is an area, a
// practice trade remembers the list its coin came from, and the P&L box can
// show one area at a time. Pure rules, no screen code.

export const AREAS = {
  early: "🌱 Early",
  new: "New pairs",
  trending: "Trending",
  migrated: "🎓 Migrated", // 📋 Terminal offer setting (offer.js)
  launch: "Launch scan",
  axiom: "🔺 Axiom",
  fomo: "🔥 FOMO",
  pwe: "PWE coins",
  pwelaunch: "🚀 Launch only",
  watch: "Watchlist",
};
// The ones Auto reads together with the list on screen.
export const PAPER_AREAS = ["new", "trending", "launch", "axiom", "fomo"];

// Copies, so one list's name can't end up on another list's coin.
export const inArea = (pools, area) =>
  AREAS[area] ? pools.map((p) => (p.placeholder ? p : { ...p, area })) : pools;

const sum = (list) =>
  list.reduce((t, v) => t + (Number.isFinite(v) ? v : 0), 0);

// Results of one area. `trades` are whole trades (paper.positions), `rows` the
// journal's sells, `open` the open positions with their P&L in `pnl`. A trade
// from before areas were saved has none and counts under All only.
export function areaStats(
  area,
  { trades = [], rows = [], open = [], now = Date.now() },
) {
  const mine = (x) => area === "all" || x.area === area;
  const day = new Date(now).toDateString();
  const isToday = (x) =>
    !!x.closedAt && new Date(x.closedAt).toDateString() === day;
  const done = trades.filter((t) => mine(t) && !t.open);
  const sells = rows.filter(mine);
  const realized = sum(sells.map((t) => t.pnlUsd));
  return {
    n: done.length,
    wins: done.filter((t) => t.pnlUsd > 0).length,
    realized,
    today: sum(sells.filter(isToday).map((t) => t.pnlUsd)),
    todayN: trades.filter((t) => mine(t) && isToday(t)).length,
    total: realized + sum(open.filter(mine).map((h) => h.pnl)),
  };
}

// ---- pasted coin links ----------------------------------------------------

const SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const EVM = /^0x[0-9a-fA-F]{40}$/;

// The coin or pool address in a pasted link (Axiom, DEX Screener,
// GeckoTerminal, pump.fun, Solscan, Basescan…) or a bare address:
// { address, chain, axiom }, or null for ordinary search words.
export function coinFromText(text) {
  const t = String(text || "").trim();
  if (!t || /\s/.test(t)) return null;
  const of = (address, axiom = false) => ({
    address,
    chain: EVM.test(address) ? "base" : "solana",
    axiom,
  });
  if (SOL.test(t) || EVM.test(t)) return of(t);
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
  } catch {
    return null;
  }
  const hit = u.pathname
    .split("/")
    .reverse()
    .find((x) => SOL.test(x) || EVM.test(x));
  return hit ? of(hit, /(^|\.)axiom\.trade$/i.test(u.hostname)) : null;
}

// ---- coins still on a launchpad's bonding curve ---------------------------

// DEX Screener gives no liquidity for these, and a practice fill priced
// against a pool of $0 lost 90% on the buy itself. pump.fun's curve starts
// with 30 virtual SOL against 1.073 billion virtual coins (1 billion supply)
// and keeps their product, so the market cap gives the SOL side. Other
// launchpads differ somewhat; for them it is an estimate.
const CURVE_K = 30 * 1.073;
export const CURVE_DEX = /pump|dbc|launch|bonk|moonshot|believe/i;

// What a practice fill is priced against, in dollars (both sides of the pool).
export function fillDepth(p, nativeUsd) {
  const listed = p?.liquidity > 0 ? p.liquidity : 0;
  const dex = p?.dex || "";
  // On pump.fun's own curve the listed number is only the SOL paid in so far
  // ($14 for a coin seconds old), without the virtual SOL that sets the price.
  if (listed && !/^pump-?fun$/i.test(dex)) return listed;
  const cap = p?.marketCap || p?.fdv || 0;
  if (!CURVE_DEX.test(dex) || !(cap > 0) || !(nativeUsd > 0)) return listed;
  return Math.max(
    listed,
    2 * Math.sqrt(CURVE_K * (cap / nativeUsd)) * nativeUsd,
  );
}
