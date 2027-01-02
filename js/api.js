// Market data from the public GeckoTerminal API (no key; the free tier allows a few calls a minute, so calls are spaced out).

import { API, CHAIN, QUOTE_TOKENS, normAddr } from "./config.js?v=4d98d802";
import { num } from "./format.js?v=4d98d802";

const INCLUDE = "include=base_token,quote_token,dex";
const MIN_GAP_MS = 2100;
const MAX_GAP_MS = 7000;
let gapMs = MIN_GAP_MS; // grows after each rate-limit reply, shrinks back on success
let lastCall = 0;
let coolUntil = 0; // after a 429, pause all calls briefly
// Measured 2026-12-26: GeckoTerminal answers again about 1.5 s after a
// refusal. A 20 s pause left the chart blank, so only repeated refusals wait
// that long.
export const COOL_MS = [3_000, 6_000, 12_000, 20_000];
let refused = 0; // refusals in a row
const waiting = []; // { prio, seq, fn, resolve, reject, label, keeps }
let seq = 0;
let pumping = false;

// Priority: 0 = the chart's candles, 1 = pool lists, pool and trades,
// 2 = background extras (token profiles, prices). Background extras are
// dropped when the line is long, so the chart never waits behind them.
export const PRIO = { chart: 0, normal: 1, background: 2 };
const MAX_BACKGROUND_WAITING = 3;

// A request only the coin on screen needs passes `keep`. Once no caller wants
// it any more (Auto moved to another coin) it leaves the line unsent, so the
// next coin's chart and trades don't wait behind coins nobody looks at.
function dropUnwanted() {
  for (let i = waiting.length - 1; i >= 0; i--) {
    const { keeps } = waiting[i];
    if (!keeps || keeps.some((k) => k())) continue;
    const [job] = waiting.splice(i, 1);
    sameWaiting.delete(job.label);
    job.reject(new ApiError("No longer needed", 0));
  }
}

export function apiQueueStats() {
  dropUnwanted();
  return {
    waiting: waiting.length,
    gapMs,
    coolMs: Math.max(0, coolUntil - Date.now()),
    paths: waiting.map(
      (j) =>
        `${j.prio} ${j.label.replace(/0x\w+|\w{32,}/g, "*").split("?")[0]}`,
    ),
  };
}

function noteRateLimit() {
  coolUntil = Date.now() + COOL_MS[Math.min(refused++, COOL_MS.length - 1)];
  gapMs = Math.min(MAX_GAP_MS, gapMs + 1500);
}

function noteOk() {
  refused = 0;
  gapMs = Math.max(MIN_GAP_MS, gapMs - 500);
}

async function pump() {
  if (pumping) return;
  pumping = true;
  try {
    while (waiting.length) {
      const wait = Math.max(lastCall + gapMs, coolUntil) - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      dropUnwanted();
      if (!waiting.length) break;
      waiting.sort((a, b) => a.prio - b.prio || a.seq - b.seq);
      const job = waiting.shift();
      lastCall = Date.now();
      try {
        job.resolve(await job.fn());
      } catch (err) {
        job.reject(err);
      }
    }
  } finally {
    pumping = false;
  }
}

// Spaces calls out so the terminal stays under the free rate limit,
// most important first.
function throttled(fn, prio = PRIO.normal, label = "", keep = null) {
  dropUnwanted();
  if (
    prio >= PRIO.background &&
    waiting.filter((j) => j.prio >= PRIO.background).length >=
      MAX_BACKGROUND_WAITING
  )
    return Promise.reject(new ApiError("Market data busy, skipped", 429));
  return new Promise((resolve, reject) => {
    waiting.push({
      prio,
      seq: seq++,
      fn,
      resolve,
      reject,
      label,
      keeps: keep && [keep],
    });
    pump();
  });
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// One GeckoTerminal request. Its rate-limit (429) replies carry no CORS
// header, so the browser reports them as a network error ("Failed to fetch"):
// treat that the same as a 429, cool down, and try once more.
async function geckoFetch(path) {
  try {
    return await fetch(`${API.gecko}${path}`, {
      headers: { Accept: "application/json;version=20230302" },
      // One call at a time: a hung one would hold every list and chart.
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    noteRateLimit();
    return null;
  }
}

// The same request already waiting in line is shared, not queued twice
// (pollers for the open coin would otherwise stack copies up).
const sameWaiting = new Map(); // path -> promise of the Response
function geckoQueued(path, prio, keep) {
  const had = sameWaiting.get(path);
  if (had) {
    const job = waiting.find((j) => j.label === path);
    if (job && prio < job.prio) job.prio = prio;
    // Someone who always wants the answer keeps it in line for good.
    if (job?.keeps) job.keeps = keep ? [...job.keeps, keep] : null;
    return had;
  }
  const pr = throttled(() => geckoRead(path), prio, path, keep).finally(() => {
    if (sameWaiting.get(path) === pr) sameWaiting.delete(path);
  });
  sameWaiting.set(path, pr);
  return pr;
}

async function gecko(path, retry = true, prio = PRIO.normal, keep = null) {
  const res = await geckoQueued(path, prio, keep);
  if (!res) {
    if (retry && prio < PRIO.background) return gecko(path, false, prio, keep);
    throw new ApiError("Market data busy, retrying shortly", 429);
  }
  return readGecko(res);
}

// Fetches and reads the body once, so a shared request can serve every caller.
async function geckoRead(path) {
  const res = await geckoFetch(path);
  if (!res) return null;
  if (res.status === 429) {
    noteRateLimit();
    return { status: 429 };
  }
  noteOk();
  if (res.status === 404) return { status: 404, json: { data: [] } };
  if (!res.ok) return { status: res.status };
  try {
    return { status: res.status, json: await res.json() };
  } catch {
    return { status: 502 };
  }
}

function readGecko(r) {
  if (r.status === 429)
    throw new ApiError("Market data rate limit hit, retrying shortly", 429);
  if (!r.json) throw new ApiError(`Market data error ${r.status}`, r.status);
  return r.json;
}

const net = () => CHAIN.geckoNetwork;
const idAddress = (id) => (id ? id.split("_").slice(1).join("_") : "");

// Turns a GeckoTerminal pool into the terminal's own shape, with the meme
// coin (not WETH/USDC) as `token`.
export function normalizePool(pool, included = []) {
  const a = pool.attributes || {};
  const rel = pool.relationships || {};
  const byId = new Map(included.map((i) => [i.id, i]));
  const tokenOf = (ref) => {
    const id = ref?.data?.id;
    const inc = id ? byId.get(id)?.attributes : null;
    return {
      address: normAddr(inc?.address || idAddress(id) || ""),
      symbol: inc?.symbol || "?",
      name: inc?.name || "",
      image:
        inc?.image_url && inc.image_url !== "missing.png" ? inc.image_url : "",
    };
  };
  const base = tokenOf(rel.base_token);
  const quote = tokenOf(rel.quote_token);
  const flipped =
    QUOTE_TOKENS.has(base.address) && !QUOTE_TOKENS.has(quote.address);
  const token = flipped ? quote : base;
  const pair = flipped ? base : quote;
  const pc = a.price_change_percentage || {};
  const tx = a.transactions || {};
  const vol = a.volume_usd || {};
  return {
    pool: normAddr(a.address || idAddress(pool.id)),
    name: a.name || `${token.symbol} / ${pair.symbol}`,
    dex: rel.dex?.data?.id || "",
    flipped,
    side: flipped ? "quote" : "base",
    token,
    pair,
    priceUsd: num(flipped ? a.quote_token_price_usd : a.base_token_price_usd),
    // Gecko reports market cap and FDV for the base token only.
    marketCap: flipped ? null : (num(a.market_cap_usd) ?? num(a.fdv_usd)),
    fdv: flipped ? null : num(a.fdv_usd),
    liquidity: num(a.reserve_in_usd),
    createdAt: a.pool_created_at || null,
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
    txns: {
      m5: tx.m5 || {},
      h1: tx.h1 || {},
      h24: tx.h24 || {},
    },
  };
}

function normalizeList(json) {
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.map((p) => normalizePool(p, json.included || []));
}

export async function newPools(page = 1) {
  return normalizeList(
    await gecko(`/networks/${net()}/new_pools?${INCLUDE}&page=${page}`),
  );
}

export async function trendingPools(
  page = 1,
  duration = "",
  prio = PRIO.normal,
) {
  return normalizeList(
    await gecko(
      `/networks/${net()}/trending_pools?${INCLUDE}&page=${page}${duration ? `&duration=${duration}` : ""}`,
      true,
      prio,
    ),
  );
}

export async function searchPools(query) {
  const q = encodeURIComponent(query.trim());
  return normalizeList(
    await gecko(`/search/pools?query=${q}&network=${net()}&${INCLUDE}`),
  );
}

export async function tokenPools(tokenAddress) {
  return normalizeList(
    await gecko(
      `/networks/${net()}/tokens/${tokenAddress}/pools?${INCLUDE}&page=1`,
    ),
  );
}

export async function getPool(poolAddress) {
  const json = await gecko(
    `/networks/${net()}/pools/${poolAddress}?${INCLUDE}`,
  );
  return json?.data && !Array.isArray(json.data)
    ? normalizePool(json.data, json.included || [])
    : null;
}

export async function getPools(poolAddresses) {
  if (!poolAddresses.length) return [];
  const list = poolAddresses.slice(0, 30).join(",");
  return normalizeList(
    await gecko(`/networks/${net()}/pools/multi/${list}?${INCLUDE}`),
  );
}

// Timeframes shown on the chart: label -> GeckoTerminal resolution.
export const TIMEFRAMES = {
  "1m": { tf: "minute", aggregate: 1 },
  // 2m (Eugenius, 2026-12-19): pairs of 1m candles merged.
  "2m": { tf: "minute", aggregate: 1, merge: 2 },
  "5m": { tf: "minute", aggregate: 5 },
  "15m": { tf: "minute", aggregate: 15 },
  // GeckoTerminal's minute candles come in 1, 5 and 15; 30m merges pairs of 15m.
  "30m": { tf: "minute", aggregate: 15, merge: 2 },
  "1h": { tf: "hour", aggregate: 1 },
  "4h": { tf: "hour", aggregate: 4 },
  "1d": { tf: "day", aggregate: 1 },
};

export async function ohlcv(
  poolAddress,
  label,
  side = "base",
  prio = PRIO.chart,
  keep = null,
) {
  const { tf, aggregate, merge = 1 } = TIMEFRAMES[label] || TIMEFRAMES["5m"];
  const json = await gecko(
    `/networks/${net()}/pools/${poolAddress}/ohlcv/${tf}?aggregate=${aggregate}&limit=300&currency=usd&token=${side}`,
    true,
    prio,
    keep,
  );
  const rows = json?.data?.attributes?.ohlcv_list || [];
  const out = rows
    .map(([t, o, h, l, c, v]) => ({
      time: Number(t),
      open: +o,
      high: +h,
      low: +l,
      close: +c,
      volume: +v,
    }))
    .filter((r) => Number.isFinite(r.time) && Number.isFinite(r.close))
    .sort((x, y) => x.time - y.time)
    .filter((r, i, arr) => i === 0 || r.time !== arr[i - 1].time);
  return merge > 1 ? mergeCandles(out, aggregate * 60 * merge) : out;
}

// Combines candles into longer buckets of `seconds` (rows sorted oldest first).
export function mergeCandles(rows, seconds) {
  const out = [];
  for (const r of rows) {
    const t = Math.floor(r.time / seconds) * seconds;
    const last = out[out.length - 1];
    if (last && last.time === t) {
      last.high = Math.max(last.high, r.high);
      last.low = Math.min(last.low, r.low);
      last.close = r.close;
      last.volume += r.volume;
    } else out.push({ ...r, time: t });
  }
  return out;
}

// Public token profile: description, links, holders, GeckoTerminal score.
// Returns null when GeckoTerminal has no profile for the token.
export async function tokenInfo(tokenAddress) {
  try {
    const json = await gecko(
      `/networks/${net()}/tokens/${tokenAddress}/info`,
      true,
      PRIO.background,
    );
    return json?.data?.attributes || null;
  } catch (err) {
    if (/404|not found/i.test(err.message)) return null;
    throw err;
  }
}

// Token decimals from GeckoTerminal (used for Solana mints).
const decCache = new Map();
export async function tokenDecimals(tokenAddress) {
  if (decCache.has(tokenAddress)) return decCache.get(tokenAddress);
  const json = await gecko(`/networks/${net()}/tokens/${tokenAddress}`);
  const d = Number(json?.data?.attributes?.decimals);
  if (!Number.isInteger(d)) throw new Error("Token decimals unknown");
  decCache.set(tokenAddress, d);
  return d;
}

export const TRADES_MAX = 300; // trades in one answer, at most a day back
// minUsd leaves smaller trades out, so the 300 newest reach further back.
export async function trades(
  poolAddress,
  tokenAddress,
  { minUsd = 0, prio = PRIO.normal, keep = null } = {},
) {
  const json = await gecko(
    `/networks/${net()}/pools/${poolAddress}/trades${minUsd ? `?trade_volume_in_usd_greater_than=${minUsd}` : ""}`,
    true,
    prio,
    keep,
  );
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.map((t) => {
    const a = t.attributes || {};
    // Gecko labels "buy"/"sell" from the base token's side; flip for quote coins.
    const buyingToken = normAddr(a.to_token_address || "") === tokenAddress;
    const kind = a.to_token_address ? (buyingToken ? "buy" : "sell") : a.kind;
    return {
      time: a.block_timestamp,
      kind,
      usd: num(a.volume_in_usd),
      amount: buyingToken ? a.to_token_amount : a.from_token_amount,
      wallet: a.tx_from_address || "",
      tx: a.tx_hash || "",
      id: t.id || `${a.tx_hash}-${a.from_token_amount}-${a.to_token_amount}`,
      // USD price of the coin in this trade, used to build 5-second candles.
      priceUsd: num(buyingToken ? a.price_to_in_usd : a.price_from_in_usd),
    };
  });
}

export async function tokenPrices(addresses) {
  if (!addresses.length) return {};
  const json = await gecko(
    `/simple/networks/${net()}/token_price/${addresses.slice(0, 30).join(",")}`,
    true,
    PRIO.background,
  );
  const raw = json?.data?.attributes?.token_prices || {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) out[normAddr(k)] = num(v);
  return out;
}
