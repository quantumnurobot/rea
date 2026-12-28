// Pro picks: an alternative candidate source for the auto scanner.
//
// Two signals, both read-only:
//  1. Pro holdings: which coins the public Solana wallets of tracked memecoin
//     traders hold right now, and which ones they bought since the last check.
//     Read from Jupiter's public holdings endpoint (browser, no key).
//  2. Pro style: how well a coin fits the entry rules those traders actually
//     used on chain over their last ~4 weeks (mined from their fills, see
//     PROS below). A coin can score here even if no pro holds it.
//
// It only ranks candidates. The scanner still runs the full Hummingbird check
// on each pick, and buys stay practice-only. A pro holding a coin says nothing
// about where it goes next: their recent public records were mixed to negative.

import { API, CHAIN } from "./config.js?v=a6ce3b90";
import { normalizePair } from "./dexscreener.js?v=a6ce3b90";
import { fomoPros, fomoSignals, loadFomo } from "./fomo.js?v=a6ce3b90";

// Wallet labels come from public trackers and on-chain analysis, not from the
// traders themselves. Traders often use several wallets, and a public wallet
// can be used to attract copy-traders that a side wallet then sells into.
export const PROS = [
  {
    id: "orangie",
    name: "Orangie",
    style: "swing",
    wallets: ["83b2LMf12aLec92kur3duRA8VvUkLaXUtML31aCcZNCM"],
    // StalkChain wallet decode, 28 days to 2026-12-05.
    record:
      "43 trades, 60% wins, -$99k over 28 days; no proven edge (StalkChain, Dec 2026)",
  },
  {
    id: "cupsey",
    name: "Cupsey",
    style: "scalp",
    wallets: [
      "suqh5sHtr8HyJ7q8scBimULPkPpA557prMG47xCHQfK",
      "2fg5QD1eD7rzNNCsvnhmXFm5hqNgwTTG8p7kQ6f3rx6f",
    ],
    // StalkChain wallet decode of suqh…, 29 days to 2026-11-17.
    record:
      "589 trades, 41% wins, -$4.1k over 29 days; picks no better than random (StalkChain, Nov 2026)",
  },
];

// Entry rules mined from the wallets' fills (Nov-Dec 2026).
//  swing (Orangie): pump.fun coins days to weeks old, $30k-$36M cap, about
//    $2k a trade, first take-profit ~1.23x, holds hours to days. Best results
//    at $167k-$2.2M cap; the big losses came above $2.2M.
//  scalp (Cupsey): pump.fun coins 3s-38m old, $3.8k-$37.7k cap, about $100 a
//    trade, take-profit ~1.26x, cuts losers at ~0.78x within ~74s. A browser
//    page sees new coins too late to copy this, so it is scored as a fit only.
export const STYLES = {
  swing: { label: "Orangie-style swing" },
  scalp: { label: "Cupsey-style scalp" },
};

const STORE_EXTRA = "pwe.pro.wallets";
const STORE_SEEN = "pwe.pro.seen";
const SKIP_MINTS = new Set([
  "So11111111111111111111111111111111111111112",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So",
  "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn",
]);

const store = () => (typeof localStorage === "undefined" ? null : localStorage);
const readJson = (k, d) => {
  try {
    const v = store()?.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};

const isSolAddr = (a) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);

// Your own extra wallets to follow: [{ name, wallet, style }].
export const extraPros = () =>
  readJson(STORE_EXTRA, []).filter((p) => isSolAddr(p?.wallet));
export function addPro(name, wallet, style = "swing") {
  if (!isSolAddr(wallet))
    throw new Error("That is not a Solana wallet address");
  const list = extraPros().filter((p) => p.wallet !== wallet);
  list.push({ name: String(name || "Custom").slice(0, 24), wallet, style });
  store()?.setItem(STORE_EXTRA, JSON.stringify(list));
}
export function removePro(wallet) {
  store()?.setItem(
    STORE_EXTRA,
    JSON.stringify(extraPros().filter((p) => p.wallet !== wallet)),
  );
}
export const allPros = () => [
  ...PROS,
  ...extraPros().map((p) => ({
    id: `x:${p.wallet}`,
    name: p.name,
    style: STYLES[p.style] ? p.style : "swing",
    wallets: [p.wallet],
  })),
];

// ---- pure scoring ---------------------------------------------------------

const ageMin = (pair, now) =>
  pair.createdAt ? (now - Date.parse(pair.createdAt)) / 60000 : null;
const between = (v, lo, hi) => v != null && v >= lo && v <= hi;

// 0-100: fit to the Orangie-like swing rule.
export function swingFit(pair, now = Date.now()) {
  const why = [];
  let s = 0;
  const cap = pair.marketCap;
  if (between(cap, 150e3, 2.5e6))
    ((s += 30), why.push("cap in the $150k-$2.5M sweet spot"));
  else if (between(cap, 30e3, 10e6))
    ((s += 12), why.push("cap in swing range"));
  const age = ageMin(pair, now);
  if (age != null && age >= 24 * 60) ((s += 15), why.push("over a day old"));
  else if (age != null && age >= 60) s += 8;
  const liq = pair.liquidity ?? 0;
  if (liq >= 25e3) ((s += 15), why.push("liquidity over $25k"));
  else if (liq >= 10e3) s += 6;
  const h1 = pair.txns?.h1 || {};
  if (h1.buys > h1.sells && h1.buys >= 20)
    ((s += 15), why.push("more buys than sells this hour"));
  if ((pair.volume?.h24 ?? 0) >= 50e3)
    ((s += 10), why.push("$50k+ 24h volume"));
  const ch = pair.change?.h1;
  if (between(ch, -15, 40)) ((s += 15), why.push("not chasing a spike"));
  else if (ch != null && ch > 100) s -= 15;
  return { score: Math.max(0, Math.min(100, s)), why };
}

// 0-100: fit to the Cupsey-like early scalp rule.
export function scalpFit(pair, now = Date.now()) {
  const why = [];
  let s = 0;
  const age = ageMin(pair, now);
  if (age != null && age <= 40) ((s += 30), why.push("under 40 minutes old"));
  else if (age != null && age <= 180) s += 10;
  if (between(pair.marketCap, 3.5e3, 60e3))
    ((s += 25), why.push("cap under $60k"));
  const m5 = pair.txns?.m5 || {};
  if (m5.buys + m5.sells >= 50) ((s += 15), why.push("busy last 5 minutes"));
  if (m5.sells ? m5.buys / m5.sells >= 1.2 : m5.buys >= 10)
    ((s += 15), why.push("buyers ahead of sellers"));
  if ((pair.liquidity ?? 0) >= 5e3) s += 5;
  if ((pair.change?.m5 ?? 0) > 0) s += 10;
  return { score: Math.max(0, Math.min(100, s)), why };
}

// holdings: Map(mint -> [{ pro, name, fresh }]) from loadProHoldings().
// Returns [{ pair, score, style, pros, reasons }] best first.
export function rankProPicks(pairs, holdings = new Map(), opts = {}) {
  const {
    minScore = 45,
    minLiquidity = 5e3,
    maxCap = 50e6,
    now = Date.now(),
  } = opts;
  const seen = new Set();
  const out = [];
  for (const pair of pairs || []) {
    const mint = pair?.token?.address;
    if (!mint || seen.has(mint)) continue;
    seen.add(mint);
    if ((pair.liquidity ?? 0) < minLiquidity) continue;
    if ((pair.marketCap ?? 0) > maxCap) continue; // majors, wrapped coins, stables
    // More pool liquidity than the whole coin is worth: bad data or a wrapped asset.
    if (pair.marketCap != null && pair.liquidity > pair.marketCap) continue;
    const sw = swingFit(pair, now);
    const sc = scalpFit(pair, now);
    const best =
      sw.score >= sc.score ? { k: "swing", ...sw } : { k: "scalp", ...sc };
    const held = holdings.get(mint) || [];
    const names = [...new Set(held.map((h) => h.name))];
    const fresh = held.some((h) => h.fresh);
    const bonus = Math.min(40, names.length * 25 + (fresh ? 15 : 0));
    const fs = fomoSignals(opts.fomo, mint, now);
    const score = Math.min(
      100,
      Math.round(best.score * 0.6 + bonus + (fs?.bonus || 0)),
    );
    if (score < minScore) continue;
    const reasons = [];
    if (names.length)
      reasons.push(
        `${fresh ? "just bought by" : "held by"} ${names.join(" + ")}`,
      );
    reasons.push(
      `${STYLES[best.k].label}: ${best.why.slice(0, 3).join(", ") || "weak fit"}`,
    );
    if (fs?.reasons.length) reasons.push(...fs.reasons);
    out.push({ pair, score, style: best.k, pros: names, fresh, reasons });
  }
  return out.sort((a, b) => b.score - a.score);
}

// ---- data -----------------------------------------------------------------

// Coins with a non-zero balance in one wallet, Map(mint -> amount), from
// Jupiter's public holdings endpoint (no key, allowed by the page's CSP).
// Public Solana RPCs refuse getTokenAccountsByOwner from a browser without a
// key.
export async function walletBalances(wallet, fetchFn = fetch) {
  const res = await fetchFn(`${API.jupiter}/ultra/v1/holdings/${wallet}`, {
    headers: { Accept: "application/json" },
  });
  if (res.status === 429)
    throw new Error("Jupiter rate limit, try again shortly");
  if (!res.ok) throw new Error(`Jupiter holdings error ${res.status}`);
  const json = await res.json();
  const out = new Map();
  for (const [mint, accts] of Object.entries(json?.tokens || {})) {
    if (SKIP_MINTS.has(mint)) continue;
    const n = (accts || []).reduce((t, a) => t + (Number(a.uiAmount) || 0), 0);
    if (n > 0) out.set(mint, n);
  }
  return out;
}
export const walletMints = async (wallet, fetchFn = fetch) =>
  new Set((await walletBalances(wallet, fetchFn)).keys());

let holdCache = { at: 0, value: null, inflight: null };
// loadProHoldings() result, reused for up to 2 minutes.
export async function cachedHoldings(opts = {}) {
  if (holdCache.value && Date.now() - holdCache.at < 120_000)
    return holdCache.value;
  holdCache.inflight ||= (
    opts.pros
      ? Promise.resolve(opts)
      : loadFomo().then((f) => ({
          ...opts,
          pros: [...allPros(), ...fomoPros(f)],
        }))
  )
    .then((o) => loadProHoldings(o))
    .then(
      (v) => (holdCache = { at: Date.now(), value: v, inflight: null }).value,
    )
    .finally(() => (holdCache.inflight = null));
  return holdCache.inflight;
}

// Map(mint -> [{ pro, name, fresh }]). "fresh" = not in this wallet at the
// previous check (in this browser), so it is a recent buy.
export async function loadProHoldings({
  fetchFn = fetch,
  pros = allPros(),
} = {}) {
  const prev = readJson(STORE_SEEN, {});
  const next = {};
  const out = new Map();
  const errors = [];
  for (const pro of pros) {
    for (const w of pro.wallets) {
      try {
        const mints = await walletMints(w, fetchFn);
        const before = prev[w] ? new Set(prev[w]) : null;
        next[w] = [...mints].slice(0, 2000);
        for (const m of mints) {
          const fresh = before ? !before.has(m) : false;
          if (!out.has(m)) out.set(m, []);
          out.get(m).push({
            pro: pro.id,
            record: pro.record || null,
            fomo: !!pro.fomo,
            name: pro.name,
            wallet: w,
            fresh,
            walletSize: mints.size,
          });
        }
      } catch (e) {
        errors.push(`${pro.name}: ${e.message}`);
        if (prev[w]) next[w] = prev[w];
      }
    }
  }
  store()?.setItem(STORE_SEEN, JSON.stringify(next));
  return { holdings: out, errors };
}

// Which held mints are worth a price lookup. Busy scalp wallets hold
// thousands of dead coins, so for them only fresh buys count; small wallets
// are looked up in full. Fresh buys first, most pros first.
export function mintsToLookUp(
  holdings,
  { limit = 120, fullWalletMax = 150 } = {},
) {
  const rank = (hs) => (hs.some((h) => h.fresh) ? 100 : 0) + hs.length;
  return [...holdings.entries()]
    .filter(([, hs]) =>
      hs.some((h) => h.fresh || h.walletSize <= fullWalletMax),
    )
    .sort((a, b) => rank(b[1]) - rank(a[1]))
    .map(([m]) => m)
    .slice(0, limit);
}

// DEX Screener pools for held mints (30 per call).
export async function holdingPairs(holdings, fetchFn = fetch, opts = {}) {
  const mints = mintsToLookUp(holdings, opts);
  const best = new Map();
  for (let i = 0; i < mints.length; i += 30) {
    const res = await fetchFn(
      `${API.dexscreener}/tokens/v1/solana/${mints.slice(i, i + 30).join(",")}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) continue;
    const json = await res.json();
    for (const p of Array.isArray(json) ? json : []) {
      if (p?.chainId !== "solana" || !p.pairAddress) continue;
      const n = normalizePair(p);
      if (n.flipped || !holdings.has(n.token.address)) continue;
      const cur = best.get(n.token.address);
      if (!cur || (n.liquidity ?? 0) > (cur.liquidity ?? 0))
        best.set(n.token.address, n);
    }
  }
  return [...best.values()];
}

// One call for the scanner: pro holdings + the screener lists it already has.
// Returns { picks, errors, held } where picks come from rankProPicks().
export async function proPicks(screenerPairs = [], opts = {}) {
  const { fetchFn = fetch } = opts;
  if (CHAIN.key !== "solana")
    return {
      picks: [],
      errors: ["Pro picks follows Solana wallets: switch the chain to Solana"],
      held: 0,
    };
  const fomo = opts.fetchFn ? opts.fomo || null : await loadFomo();
  const pros = [...allPros(), ...fomoPros(fomo)];
  const { holdings, errors } = opts.fetchFn
    ? await loadProHoldings({ fetchFn, pros })
    : await cachedHoldings({ pros });
  let heldPairs = [];
  try {
    heldPairs = await holdingPairs(holdings, fetchFn);
  } catch (e) {
    errors.push(`DEX Screener: ${e.message}`);
  }
  const picks = rankProPicks([...heldPairs, ...screenerPairs], holdings, {
    ...opts,
    fomo,
  });
  return { picks, errors, held: holdings.size };
}
