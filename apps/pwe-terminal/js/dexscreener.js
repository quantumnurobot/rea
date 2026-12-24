// Market data from the public DEX Screener API (no key; 60-300 calls a minute).
// DEX Screener has no public candle or trade history, so charts and the
// trades list always come from GeckoTerminal.

import { API, CHAIN, QUOTE_TOKENS, normAddr } from "./config.js";
import { num } from "./format.js";

const MIN_GAP_MS = 400;
let lastCall = 0;
let queue = Promise.resolve();

function throttled(fn) {
  const run = queue.then(async () => {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  queue = run.catch(() => {});
  return run;
}

async function ds(path) {
  return throttled(async () => {
    const res = await fetch(`${API.dexscreener}${path}`, {
      headers: { Accept: "application/json" },
    });
    if (res.status === 429)
      throw new Error("DEX Screener rate limit hit, retrying shortly");
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`DEX Screener error ${res.status}`);
    return res.json();
  });
}

const chain = () => CHAIN.dexscreenerChain;
const lower = normAddr;
const tx = (t) => ({ buys: t?.buys ?? 0, sells: t?.sells ?? 0 });

// Turns a DEX Screener pair into the terminal's pool shape.
export function normalizePair(p) {
  const base = {
    address: lower(p.baseToken?.address),
    symbol: p.baseToken?.symbol || "?",
    name: p.baseToken?.name || "",
  };
  const quote = {
    address: lower(p.quoteToken?.address),
    symbol: p.quoteToken?.symbol || "?",
    name: p.quoteToken?.name || "",
  };
  const flipped =
    QUOTE_TOKENS.has(base.address) && !QUOTE_TOKENS.has(quote.address);
  const token = {
    ...(flipped ? quote : base),
    image: flipped ? "" : p.info?.imageUrl || "",
  };
  const pair = flipped ? base : quote;
  const priceUsd = num(p.priceUsd);
  const priceNative = num(p.priceNative);
  const pc = p.priceChange || {};
  const vol = p.volume || {};
  const t = p.txns || {};
  return {
    source: "dexscreener",
    pool: lower(p.pairAddress),
    // Project links the team published on DEX Screener (used by the launch scorecard).
    links: flipped
      ? null
      : { websites: p.info?.websites || [], socials: p.info?.socials || [] },
    name: `${token.symbol} / ${pair.symbol}`,
    dex: p.dexId || "",
    flipped,
    side: flipped ? "quote" : "base",
    token,
    pair,
    // DEX Screener prices the base token; a flipped pair's coin price is the inverse.
    priceUsd: flipped
      ? priceUsd && priceNative
        ? priceUsd / priceNative
        : null
      : priceUsd,
    marketCap: flipped ? null : (num(p.marketCap) ?? num(p.fdv)),
    fdv: flipped ? null : num(p.fdv),
    liquidity: num(p.liquidity?.usd),
    createdAt: p.pairCreatedAt ? new Date(p.pairCreatedAt).toISOString() : null,
    change: {
      m5: num(pc.m5),
      h1: num(pc.h1),
      h6: num(pc.h6),
      h24: num(pc.h24),
    },
    volume: {
      m5: num(vol.m5),
      h1: num(vol.h1),
      h6: num(vol.h6),
      h24: num(vol.h24),
    },
    txns: { m5: tx(t.m5), h1: tx(t.h1), h24: tx(t.h24) },
    boosts: Number(p.boosts?.active) || 0, // paid DEX Screener boosts
    url:
      typeof p.url === "string" && p.url.startsWith("https://dexscreener.com/")
        ? p.url
        : "",
  };
}

const onChain = (pairs) =>
  (Array.isArray(pairs) ? pairs : []).filter(
    (p) => p?.chainId === chain() && p.pairAddress,
  );

// One pool per token: the one with the most liquidity.
function bestPerToken(pairs) {
  const best = new Map();
  for (const p of pairs) {
    const key = p.token.address;
    if (!best.has(key) || (p.liquidity ?? 0) > (best.get(key).liquidity ?? 0))
      best.set(key, p);
  }
  return [...best.values()];
}

async function pairsForTokens(addresses) {
  if (!addresses.length) return [];
  const json = await ds(
    `/tokens/v1/${chain()}/${addresses.slice(0, 30).join(",")}`,
  );
  return bestPerToken(onChain(json).map(normalizePair));
}

// The deepest pool of each token, for any number of tokens (30 per call).
export async function bestPairs(addresses) {
  const out = [];
  for (let i = 0; i < addresses.length; i += 30)
    out.push(...(await pairsForTokens(addresses.slice(i, i + 30))));
  return out;
}

// USD price of each token as the base coin of a pool: the pool it was bought
// in when `pools` (token -> pool) names one, else its deepest pool.
export function pricesFrom(pairs, addresses, pools = {}) {
  const out = {};
  for (const a of addresses) {
    const own = onChain(pairs).filter(
      (p) => lower(p.baseToken?.address) === lower(a),
    );
    const mine = own.find((p) => lower(p.pairAddress) === lower(pools[a]));
    const px = num(mine?.priceUsd) || deepestPrice(own, a);
    if (px > 0) out[a] = px;
  }
  return out;
}
export async function tokenPrices(addresses, pools = {}) {
  const out = {};
  for (let i = 0; i < addresses.length; i += 30) {
    const part = addresses.slice(i, i + 30);
    Object.assign(
      out,
      pricesFrom(
        await ds(`/tokens/v1/${chain()}/${part.join(",")}`),
        part,
        pools,
      ),
    );
  }
  return out;
}

// USD price of the chain's native coin (SOL, or ETH as WETH) from its deepest
// pool, reused for 5 minutes. null when it can't be read.
let nativeMemo = { key: "", at: 0, usd: null };
export function deepestPrice(pairs, address) {
  const own = onChain(pairs)
    .filter((p) => lower(p.baseToken?.address) === lower(address))
    .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
  return num(own[0]?.priceUsd);
}
export async function nativeUsd() {
  const key = CHAIN.key;
  if (nativeMemo.key === key && Date.now() - nativeMemo.at < 300_000)
    return nativeMemo.usd;
  const address = CHAIN.nativePriceToken;
  const usd = deepestPrice(
    await ds(`/tokens/v1/${chain()}/${address}`),
    address,
  );
  if (usd > 0) nativeMemo = { key, at: Date.now(), usd };
  return usd;
}

async function listedTokens(path) {
  const json = await ds(path);
  const items = (Array.isArray(json) ? json : []).filter(
    (x) => x?.chainId === chain() && x.tokenAddress,
  );
  const order = [...new Set(items.map((x) => lower(x.tokenAddress)))];
  const pairs = await pairsForTokens(order);
  const icon = new Map(items.map((x) => [lower(x.tokenAddress), x.icon]));
  for (const p of pairs)
    if (!p.token.image && icon.get(p.token.address))
      p.token.image = icon.get(p.token.address);
  return pairs.sort(
    (a, b) => order.indexOf(a.token.address) - order.indexOf(b.token.address),
  );
}

// Tokens whose profiles were most recently listed on DEX Screener.
export const newPools = () => listedTokens("/token-profiles/latest/v1");
// Tokens with the most active DEX Screener boosts.
export const trendingPools = () => listedTokens("/token-boosts/top/v1");

export async function searchPools(query) {
  const json = await ds(
    `/latest/dex/search?q=${encodeURIComponent(query.trim())}`,
  );
  return onChain(json?.pairs).map(normalizePair);
}

export async function tokenPools(tokenAddress) {
  const json = await ds(`/token-pairs/v1/${chain()}/${tokenAddress}`);
  return onChain(json)
    .map(normalizePair)
    .sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0));
}

export async function getPools(poolAddresses) {
  if (!poolAddresses.length) return [];
  const json = await ds(
    `/latest/dex/pairs/${chain()}/${poolAddresses.slice(0, 30).join(",")}`,
  );
  return onChain(json?.pairs).map(normalizePair);
}

export async function getPool(poolAddress) {
  return (await getPools([poolAddress]))[0] || null;
}

// 🔗 AutoBundle reads every pool of a coin, on any chain, as DEX Screener
// lists them. Ten coins a call: with more, a coin's smaller pools are cut off.
export async function rawPairs(addresses) {
  const out = [];
  for (let i = 0; i < addresses.length; i += 10) {
    const part = addresses.slice(i, i + 10).join(",");
    out.push(...((await ds(`/tokens/v1/${chain()}/${part}`)) || []));
  }
  return out;
}
export async function rawSearch(query) {
  const q = encodeURIComponent(query.trim());
  return (await ds(`/latest/dex/search?q=${q}`))?.pairs || [];
}
