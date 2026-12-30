// 👑 Top holders: who holds the most of a coin, and what else those wallets
// hold (each coin's market cap and theme), to judge how valuable the holders
// are. Read-only, public data, no key:
//   Solana  RugCheck report (the 20 biggest token accounts), then Jupiter's
//           holdings endpoint for each wallet
//   Base    Blockscout token holders, then the wallet's token list
//   both    DEX Screener for the price, market cap and logo of what they hold
// Pools, lockers and other program accounts are not people: they are left out
// of the ranking and counted. What a source can't answer stays unknown; it is
// never filled in. Wallets have no profile pictures, so each thumbnail is a
// pattern drawn from the address (the same wallet always looks the same).

import { API } from "./config.js?v=0385df45";
import { category } from "./toppicks.js?v=0385df45";

export const RUGCHECK = "https://api.rugcheck.xyz/v1";
export const BLOCKSCOUT = "https://base.blockscout.com/api/v2";
export const TOP_N = 5; // wallets that get a full profile
export const LIST_N = 10; // wallets kept from the holder list
export const PRICE_LOOKUPS = 90; // coins priced per wallet (3 DEX Screener calls)
// Under this much liquidity a listed price can't be sold into, so it doesn't
// count towards a wallet's value.
export const MIN_LIQ_USD = 1_000;

const SOL = "So11111111111111111111111111111111111111112";
const WETH = "0x4200000000000000000000000000000000000006";
const STABLES = new Set([
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
  "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", // USDC
  "0xd9aaec86b65d86f6a7b5b1b0c42ffa531710b6ca", // USDbC
  "0xfde4c96c8593536e31f229ea8f37b2ada2699bb2", // USDT
  "0x50c5725949a6f0c72e6c4a641f24049a917db0cb", // DAI
]);

const num = (v) =>
  v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
const toUnits = (raw, decimals) => {
  const n = num(raw);
  return n === null ? null : n / 10 ** (num(decimals) ?? 0);
};
const key = (w) => String(w || "").toLowerCase();

export const shortWallet = (w) =>
  w && w.length > 10 ? `${w.slice(0, 4)}…${w.slice(-4)}` : w || "?";

// ---------- is a Solana address a wallet or a program account? ----------
// A wallet's address is a point on the ed25519 curve. Program accounts (pools,
// bonding curves, vaults) are made to be off it, so this spots them even when
// no source has a label for them.
const P = 2n ** 255n - 19n;
const mod = (a) => ((a % P) + P) % P;
function pow(b, e) {
  let r = 1n;
  for (b = mod(b); e > 0n; e >>= 1n) {
    if (e & 1n) r = (r * b) % P;
    b = (b * b) % P;
  }
  return r;
}
const D = mod(-121665n * pow(121666n, P - 2n));
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function isOnCurve(address) {
  let n = 0n;
  for (const c of address) {
    const i = B58.indexOf(c);
    if (i < 0) return false;
    n = n * 58n + BigInt(i);
  }
  // 32 bytes, little-endian y with the sign of x in the top bit.
  let y = 0n;
  for (let i = 0; i < 32; i++) {
    y = (y << 8n) | (n & 255n);
    n >>= 8n;
  }
  if (n) return false;
  y &= (1n << 255n) - 1n;
  if (y >= P) return false;
  const y2 = (y * y) % P;
  const x2 = mod((y2 - 1n) * pow(D * y2 + 1n, P - 2n));
  return x2 === 0n || pow(x2, (P - 1n) / 2n) === 1n;
}

// ---------- holder lists ----------
// -> { holders: [{ wallet, pct, amount, label, creator, insider }], left: { n, pct }, total }
function finish(rows, total, keep = LIST_N) {
  const by = new Map();
  const left = { n: 0, pct: 0 };
  for (const r of rows) {
    if (!r.wallet || !(r.pct > 0)) continue;
    if (r.notWallet) {
      left.n++;
      left.pct += r.pct;
      continue;
    }
    const had = by.get(r.wallet);
    if (had) {
      had.pct += r.pct;
      had.amount += r.amount;
    } else {
      const { notWallet: _, ...h } = r;
      by.set(r.wallet, h);
    }
  }
  return {
    holders: [...by.values()].sort((a, b) => b.pct - a.pct).slice(0, keep),
    left,
    total: num(total),
  };
}

export function fromRugCheck(report, keep = LIST_N) {
  if (!Array.isArray(report?.topHolders)) return null;
  const known = report.knownAccounts || {};
  return finish(
    report.topHolders.map((h) => {
      const k = known[h.owner] || known[h.address];
      return {
        wallet: h.owner,
        pct: num(h.pct),
        amount: toUnits(h.amount, h.decimals) ?? 0,
        label: k && k.type !== "CREATOR" ? k.name || null : null,
        creator: k?.type === "CREATOR" || h.owner === report.creator,
        insider: h.insider === true,
        notWallet:
          k?.type === "AMM" ||
          k?.type === "LOCKER" ||
          !isOnCurve(h.owner || ""),
      };
    }),
    report.totalHolders,
    keep,
  );
}

export function fromBlockscout(list, token) {
  if (!Array.isArray(list?.items)) return null;
  const supply = num(token?.total_supply);
  if (!supply) return null;
  return finish(
    list.items.map((i) => {
      const a = i.address || {};
      const value = num(i.value) ?? 0;
      // Smart-contract wallets (a Safe, an EIP-7702 account) are still people.
      const smart =
        a.proxy_type === "eip7702" || /safe|wallet/i.test(a.name || "");
      return {
        wallet: a.hash,
        pct: (value / supply) * 100,
        amount: toUnits(value, token.decimals) ?? 0,
        label: a.ens_domain_name || a.name || null,
        creator: false,
        insider: false,
        notWallet: (a.is_contract && !smart) || /^0x0{36}/i.test(a.hash || ""),
      };
    }),
    token.holders_count ?? token.holders,
  );
}

// ---------- what a wallet holds ----------
// Jupiter holdings -> { native, coins: [{ address, amount }] }
export function fromJupiterHoldings(json) {
  const coins = [];
  for (const [address, accts] of Object.entries(json?.tokens || {})) {
    const amount = (accts || []).reduce(
      (s, a) => s + (num(a.uiAmount) || 0),
      0,
    );
    // A balance of one or less is nearly always an NFT or dust.
    if (amount > 1 || (amount > 0 && (STABLES.has(address) || address === SOL)))
      coins.push({ address, amount });
  }
  return { native: num(json?.uiAmount) ?? 0, coins };
}

export function fromBlockscoutTokens(json) {
  return (json?.items || [])
    .map((i) => ({
      address: key(i.token?.address_hash || i.token?.address),
      amount: toUnits(i.value, i.token?.decimals) ?? 0,
      scam: i.token?.reputation === "scam",
    }))
    .filter((c) => c.address && c.amount > 0 && !c.scam)
    .map(({ address, amount }) => ({ address, amount }));
}

// The coins to price: the one on screen first, then cash, then the rest.
export function toPrice(coins, token, limit = PRICE_LOOKUPS) {
  const rank = (c) => (key(c.address) === key(token) ? 0 : 1);
  return coins
    .filter((c) => !STABLES.has(c.address))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, limit)
    .map((c) => c.address);
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export const TIERS = [
  [100_000, "🐋", "Whale"],
  [10_000, "🐬", "Dolphin"],
  [1_000, "🐟", "Fish"],
  [0, "🦐", "Shrimp"],
];
export const tierOf = (usd) => {
  const [, icon, name] = TIERS.find(([min]) => usd >= min) || TIERS.at(-1);
  return { icon, name };
};

// pairs: DEX Screener pools (terminal shape), one per coin.
// Returns the wallet's profile. `priced` of `coinCount` says how much of the
// wallet could be read; valueUsd covers only that part.
export function profile({ coins = [], pairs = [], cashUsd = 0, asked = null }) {
  const amount = new Map(coins.map((c) => [key(c.address), c.amount]));
  const held = [];
  let cash = cashUsd;
  for (const c of coins) if (STABLES.has(c.address)) cash += c.amount;
  for (const p of pairs) {
    const a = amount.get(key(p.token.address));
    if (!a || p.flipped || !(p.priceUsd > 0)) continue;
    if (!((p.liquidity ?? 0) >= MIN_LIQ_USD)) continue;
    const cat = category(p);
    held.push({
      address: p.token.address,
      symbol: p.token.symbol,
      image: p.token.image || "",
      usd: a * p.priceUsd,
      marketCap: p.marketCap ?? null,
      cat: cat.key,
      catLabel: cat.label,
    });
  }
  held.sort((a, b) => b.usd - a.usd);
  const coinsUsd = held.reduce((s, h) => s + h.usd, 0);
  const themes = {};
  for (const h of held) {
    const t = (themes[h.cat] ||= {
      key: h.cat,
      label: h.catLabel,
      usd: 0,
      n: 0,
    });
    t.usd += h.usd;
    t.n++;
  }
  const ranked = Object.values(themes)
    .map((t) => ({ ...t, share: coinsUsd > 0 ? t.usd / coinsUsd : 0 }))
    .sort((a, b) => b.usd - a.usd);
  const valueUsd = coinsUsd + cash;
  return {
    held,
    coinsUsd,
    cashUsd: cash,
    valueUsd,
    tier: tierOf(valueUsd),
    coinCount: coins.filter((c) => !STABLES.has(c.address)).length,
    asked: asked ?? pairs.length,
    themes: ranked,
    medianMc: median(held.map((h) => h.marketCap).filter((v) => v > 0)),
  };
}

// One line on the kind of coins a wallet holds, from their names only.
export function narrativeLine(pr, token) {
  if (!pr.held.length) return "No coins with a readable price";
  if (pr.held.length === 1 && key(pr.held[0].address) === key(token))
    return "Only this coin (that we could price)";
  const named = pr.themes.filter((t) => t.key !== "other" && t.share >= 0.1);
  if (!named.length) return "🎲 No clear theme in the coin names";
  return named
    .slice(0, 3)
    .map((t) => `${t.label} ${Math.round(t.share * 100)}%`)
    .join(" · ");
}

// All loaded profiles of one coin together: how valuable are its holders?
export function crowd(list, profiles, token) {
  const top = list.holders.slice(0, TOP_N);
  const got = top.map((h) => profiles.get(h.wallet)).filter((x) => x?.held);
  const themes = {};
  for (const p of got)
    for (const t of p.themes)
      if (t.key !== "other") themes[t.label] = (themes[t.label] || 0) + t.usd;
  const best = Object.entries(themes).sort((a, b) => b[1] - a[1])[0];
  // What they hold besides this coin: its own price can't inflate this.
  const outside = got.map(
    (p) =>
      p.valueUsd -
      (p.held.find((h) => key(h.address) === key(token))?.usd || 0),
  );
  return {
    of: top.length,
    loaded: got.length,
    valueUsd: got.reduce((s, p) => s + p.valueUsd, 0),
    outsideUsd: outside.reduce((s, v) => s + v, 0),
    big: got.filter((p) => p.valueUsd >= 10_000).length,
    theme: best ? best[0] : null,
    medianMc: median(got.map((p) => p.medianMc).filter((v) => v > 0)),
    topPct: list.holders.reduce((s, h) => s + h.pct, 0),
  };
}

// ---------- buy side / sell side ----------
// trades: [{ time (ISO or ms), kind, usd, wallet, tx, id }]. A holder is on
// the sell side when the newest trade we can read from them is a sell, else on
// the buy side: bought in these trades, or simply still holding.
export function sides(holders, trades) {
  const mine = new Map(holders.map((h) => [key(h.wallet), []]));
  const seen = new Set();
  for (const t of trades) {
    const l = mine.get(key(t.wallet));
    if (!l) continue;
    const at = typeof t.time === "number" ? t.time : Date.parse(t.time);
    if (!Number.isFinite(at)) continue;
    // The same trade can arrive from two feeds: match it by transaction.
    const id = t.tx ? `${t.tx}:${key(t.wallet)}:${t.kind}` : t.id;
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    l.push({ at, kind: t.kind, usd: num(t.usd) || 0 });
  }
  return holders.map((h, i) => {
    const l = mine.get(key(h.wallet)).sort((a, b) => a.at - b.at);
    const last = l.at(-1) || null;
    const sum = (k) =>
      l.filter((t) => t.kind === k).reduce((s, t) => s + t.usd, 0);
    return {
      ...h,
      rank: i + 1,
      side: last?.kind === "sell" ? "sell" : "buy",
      state: !last ? "holding" : last.kind === "sell" ? "sold" : "bought",
      buyUsd: sum("buy"),
      sellUsd: sum("sell"),
      trades: l,
    };
  });
}

// ---------- labels beside the thumbnails on the candles ----------
// spots: [{ left, top, text }] of 20px thumbnails, most important first.
// -> per spot { dx, width } (dx from the thumbnail's left edge), or null when
// the label would cover a thumbnail or another label.
export function placeLabels(spots, chartWidth) {
  const PIC = 20;
  const taken = spots.map((s) => [s.left, s.top, PIC]);
  return spots.map((s) => {
    const width = Math.min(190, Math.ceil(s.text.length * 6.8) + 12);
    for (const dx of [PIC + 3, -width - 3]) {
      const x = s.left + dx;
      if (x < 0 || x + width > chartWidth) continue;
      const hit = taken.some(
        ([l, t, w]) =>
          x < l + w && l < x + width && Math.abs(t - s.top) < PIC - 2,
      );
      if (hit) continue;
      taken.push([x, s.top, width]);
      return { dx, width };
    }
    return null;
  });
}

// ---------- thumbnail ----------
// A 5×5 mirrored pattern from the address, as an SVG data URL.
export function thumb(wallet) {
  let h = 2166136261;
  for (const c of key(wallet)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return h >>> 0;
  };
  const hue = next() % 360;
  let cells = "";
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++) {
      if (next() % 100 < 45) continue;
      const fill = `hsl(${next() % 4 ? hue : (hue + 140) % 360} 75% 62%)`;
      for (const cx of x === 2 ? [2] : [x, 4 - x])
        cells += `<rect x="${cx}" y="${y}" width="1.03" height="1.03" fill="${fill}"/>`;
    }
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 7 7"><rect x="-1" y="-1" width="7" height="7" fill="hsl(${hue} 45% 16%)"/>${cells}</svg>`,
  )}`;
}

// ---------- fetching ----------
export class BusyError extends Error {}
async function getJson(url, fetchFn) {
  const r = await fetchFn(url, { headers: { Accept: "application/json" } });
  if (r.status === 429) throw new BusyError("rate limit");
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// null = the source has no holder list for this coin.
export async function fetchHolderList(token, chain, fetchFn = fetch) {
  if (chain === "solana")
    return fromRugCheck(
      await getJson(`${RUGCHECK}/tokens/${token}/report`, fetchFn),
    );
  const [list, info] = await Promise.all([
    getJson(`${BLOCKSCOUT}/tokens/${token}/holders`, fetchFn),
    getJson(`${BLOCKSCOUT}/tokens/${token}`, fetchFn),
  ]);
  return fromBlockscout(list, info);
}

// Every wallet RugCheck lists (up to 20), for the 📡 radar.
export const fetchAllHolders = async (token, fetchFn = fetch) =>
  fromRugCheck(
    await getJson(`${RUGCHECK}/tokens/${token}/report`, fetchFn),
    20,
  );

// { native, coins } of one Solana wallet.
export const fetchSolanaWallet = async (wallet, fetchFn = fetch) =>
  fromJupiterHoldings(
    await getJson(`${API.jupiter}/ultra/v1/holdings/${wallet}`, fetchFn),
  );

// lookup(addresses) -> pools, one per coin (dexscreener.bestPairs).
export async function fetchProfile(
  wallet,
  { chain, token, lookup, fetchFn = fetch },
) {
  let coins;
  let native = null;
  if (chain === "solana") {
    const h = await fetchSolanaWallet(wallet, fetchFn);
    coins = h.coins;
    native = { address: SOL, amount: h.native };
  } else {
    const [list, info] = await Promise.all([
      getJson(`${BLOCKSCOUT}/addresses/${wallet}/tokens?type=ERC-20`, fetchFn),
      getJson(`${BLOCKSCOUT}/addresses/${wallet}`, fetchFn),
    ]);
    coins = fromBlockscoutTokens(list);
    native = {
      address: WETH,
      amount: toUnits(info?.coin_balance, 18) ?? 0,
      px: num(info?.exchange_rate),
    };
  }
  // Wrapped SOL / ETH is cash, like the native balance.
  const wrapped = coins.find((c) => c.address === native.address)?.amount || 0;
  coins = coins.filter((c) => c.address !== native.address);
  const ask = toPrice(coins, token);
  const { pairs, nativeUsd } = await lookup(ask);
  const px = native.px ?? nativeUsd;
  const out = profile({
    coins,
    pairs,
    cashUsd: px > 0 ? (native.amount + wrapped) * px : 0,
    asked: ask.length,
  });
  return { ...out, nativeKnown: px > 0 };
}
