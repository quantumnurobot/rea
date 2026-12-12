// Launch simulator: a two-hour stream of SIMULATED meme coin launches on
// Solana and Base for practice. Nothing here is a real coin and nothing is
// fetched from the internet. Each session is generated from a seed, so the
// same session replays the same way after a reload.
//
// Launch types: runners (first push, pullback, buyer injection, new highs),
// clean pullbacks (50% impulse then a 38-60% retrace), fakeouts (injection
// that fails and breaks the floor), rugs (liquidity pulled in seconds) and
// duds (no push). Quality of the published profile varies, and some rugs
// look polished, so the scorecard is not a guarantee.

const KEY = "pwe.sim";
const LIFE = 7200; // each coin trades for 2 hours
const SESSION = 7200; // new launches keep arriving for 2 hours
const PRELOAD = 2400; // launches from the 40 minutes before the session starts
const SUPPLY = 1e9;

export const NATIVE = {
  solana: { symbol: "SOL", usd: 180, start: "20", dex: "Raydium (sim)" },
  base: { symbol: "ETH", usd: 3500, start: "1", dex: "Uniswap (sim)" },
};

export const TIMEFRAME_SECONDS = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "30m": 1800,
  "1h": 3600,
  "4h": 14400,
  "1d": 86400,
};

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (rnd, n = 40) =>
  "0x" +
  Array.from({ length: n }, () => "0123456789abcdef"[(rnd() * 16) | 0]).join(
    "",
  );

const pick = (rnd, list) => list[(rnd() * list.length) | 0];
const weighted = (rnd, table) => {
  let x = rnd();
  for (const [k, w] of table) if ((x -= w) <= 0) return k;
  return table[table.length - 1][0];
};

const FIRST = [
  "Moon",
  "Turbo",
  "Cosmic",
  "Lazy",
  "Hyper",
  "Golden",
  "Pixel",
  "Sunny",
  "Frosty",
  "Zen",
  "Rocket",
  "Chill",
  "Mega",
  "Tiny",
  "Neon",
  "Salty",
];
const SECOND = [
  "Otter",
  "Toad",
  "Kitty",
  "Pup",
  "Panda",
  "Hummer",
  "Duck",
  "Bean",
  "Taco",
  "Whale",
  "Koala",
  "Goat",
  "Llama",
  "Wolf",
  "Bun",
  "Yeti",
];

// ---------- session ----------
let session = null;

function loadSession() {
  if (session) return session;
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch {
    /* new session */
  }
  const now = Math.floor(Date.now() / 1000);
  if (!saved || now - saved.start > SESSION + LIFE)
    saved = { start: now, seed: (Math.random() * 2 ** 31) | 0 };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* private mode */
  }
  session = { ...saved, coins: null, byPool: new Map(), byToken: new Map() };
  buildCoins();
  return session;
}

export function info() {
  const s = loadSession();
  return { start: s.start, end: s.start + SESSION, count: s.coins.length };
}

export function restart() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  session = null;
  return info();
}

const nowSec = () => Math.floor(Date.now() / 1000);

function buildCoins() {
  const s = session;
  const rnd = mulberry32(s.seed);
  const coins = [];
  const used = new Set();
  for (let t = s.start - PRELOAD; t < s.start + SESSION;) {
    const chain = rnd() < 0.55 ? "solana" : "base";
    let first, second, symbol;
    do {
      first = pick(rnd, FIRST);
      second = pick(rnd, SECOND);
      symbol = (first.slice(0, 2) + second).toUpperCase().slice(0, 7);
    } while (used.has(symbol) && used.size < 200);
    used.add(symbol);
    const type = weighted(rnd, [
      ["runner", 0.22],
      ["pullback", 0.26],
      ["fakeout", 0.2],
      ["rug", 0.16],
      ["dud", 0.16],
    ]);
    const quality = weighted(
      rnd,
      {
        runner: [
          ["strong", 0.5],
          ["medium", 0.4],
          ["weak", 0.1],
        ],
        pullback: [
          ["strong", 0.4],
          ["medium", 0.4],
          ["weak", 0.2],
        ],
        fakeout: [
          ["strong", 0.2],
          ["medium", 0.5],
          ["weak", 0.3],
        ],
        rug: [
          ["strong", 0.2],
          ["medium", 0.2],
          ["weak", 0.6],
        ],
        dud: [
          ["medium", 0.5],
          ["weak", 0.5],
        ],
      }[type],
    );
    const coin = {
      chain,
      type,
      quality,
      launch: t,
      seed: (rnd() * 2 ** 31) | 0,
      name: `${first} ${second}`,
      symbol,
      token: hex(rnd),
      pool: hex(rnd),
      p0: (5_000 + rnd() * 25_000) / SUPPLY,
      liq0: 4_000 + rnd() * 21_000,
      data: null,
    };
    coins.push(coin);
    s.byPool.set(coin.pool, coin);
    s.byToken.set(coin.token, coin);
    t += 120 + Math.floor(rnd() * 150);
  }
  s.coins = coins;
}

// ---------- price paths ----------
function keyframes(type, r) {
  const k = [[0, 1]];
  const add = (dt, m, inj = false) => {
    const t = Math.min(LIFE, k[k.length - 1][0] + Math.round(dt));
    k.push([t, m, inj]);
  };
  if (type === "runner") {
    const roof = r(2.2, 4.5);
    add(r(60, 240), roof);
    const dip = 1 + (roof - 1) * r(0.3, 0.5);
    add(r(180, 600), dip);
    add(r(20, 60), dip * r(1.15, 1.35), true);
    const high = roof * r(1.2, 2.2);
    add(r(600, 1500), high);
    add(r(900, 2400), high * r(0.5, 0.9));
  } else if (type === "pullback") {
    const base = r(1.3, 1.8);
    add(r(30, 120), base);
    const top = base * r(1.6, 2.2);
    add(r(60, 180), top);
    const dip = top - (top - base) * r(0.4, 0.6);
    add(r(90, 300), dip);
    add(r(20, 60), dip * r(1.15, 1.3), true);
    add(r(300, 900), top * r(0.95, 1.5));
    add(r(1200, 3000), top * r(0.5, 1.1));
  } else if (type === "fakeout") {
    const roof = r(2, 3.5);
    add(r(60, 200), roof);
    const dip = 1 + (roof - 1) * r(0.35, 0.5);
    add(r(180, 500), dip);
    add(r(20, 60), dip * r(1.1, 1.25), true);
    const broke = r(0.5, 0.85);
    add(r(120, 400), broke);
    add(r(1500, 3000), broke * r(0.3, 0.7));
  } else if (type === "rug") {
    const roof = r(2.5, 6);
    add(r(90, 300), roof);
    add(r(120, 600), roof * r(0.8, 1.1));
    const gone = r(0.02, 0.08);
    add(r(3, 8), gone);
    add(600, gone * 0.8);
  } else {
    add(r(300, 900), r(0.9, 1.4));
    add(r(600, 1800), r(0.6, 1.1));
    add(r(1800, 3600), r(0.3, 0.9));
  }
  if (k[k.length - 1][0] < LIFE)
    k.push([LIFE, k[k.length - 1][1] * r(0.6, 1.4), false]);
  return k;
}

function gauss(rnd) {
  const u = Math.max(1e-9, rnd());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
}

function build(coin) {
  if (coin.data) return coin.data;
  const rnd = mulberry32(coin.seed);
  const r = (a, b) => a + rnd() * (b - a);
  const k = keyframes(coin.type, r);
  const price = new Float64Array(LIFE + 1);
  const vol = new Float64Array(LIFE + 1);
  const kind = new Int8Array(LIFE + 1);
  const rugAt = coin.type === "rug" ? k[3][0] : Infinity;
  const sigma = r(0.004, 0.009);
  const tradeUsd = coin.liq0 * r(0.003, 0.008);
  let seg = 0;
  let noise = 0;
  for (let t = 0; t <= LIFE; t++) {
    while (seg < k.length - 2 && t > k[seg + 1][0]) seg++;
    const [t0, m0] = k[seg];
    const [t1, m1, inj] = k[seg + 1];
    const f = t1 > t0 ? Math.min(1, (t - t0) / (t1 - t0)) : 1;
    const logm = Math.log(m0) + (Math.log(m1) - Math.log(m0)) * f;
    noise = noise * 0.97 + gauss(rnd) * sigma;
    price[t] = coin.p0 * Math.exp(logm + noise);
    const dl = t ? Math.log(price[t] / price[t - 1]) : 0;
    // Trading activity fades with age; injections and big moves draw volume.
    const age = t / LIFE;
    let activity = 0.55 * (1 - age) + 0.08;
    if (t > rugAt) activity = 0.03;
    if (inj && t >= t0) activity = 0.95;
    if (rnd() < Math.min(0.97, activity + Math.abs(dl) * 30)) {
      const up = dl > 0 || (inj && rnd() < 0.8);
      kind[t] = (up ? rnd() < 0.8 : rnd() < 0.25) ? 1 : -1;
      const size =
        tradeUsd *
        Math.exp(gauss(rnd) * 0.8) *
        (inj ? r(3, 6) : 1) *
        (t > rugAt ? 0.05 : 1);
      vol[t] = size;
    }
  }
  if (coin.type === "rug") {
    // The rug itself: one huge sell.
    kind[rugAt] = -1;
    vol[rugAt] = coin.liq0 * 3;
  }
  // Prefix sums for fast window stats.
  const cVol = new Float64Array(LIFE + 2);
  const cBuy = new Int32Array(LIFE + 2);
  const cSell = new Int32Array(LIFE + 2);
  for (let t = 0; t <= LIFE; t++) {
    cVol[t + 1] = cVol[t] + vol[t];
    cBuy[t + 1] = cBuy[t] + (kind[t] === 1 ? 1 : 0);
    cSell[t + 1] = cSell[t] + (kind[t] === -1 ? 1 : 0);
  }
  coin.data = { price, vol, kind, cVol, cBuy, cSell, rugAt, k };
  return coin.data;
}

const idxNow = (coin, now = nowSec()) =>
  Math.max(0, Math.min(LIFE, now - coin.launch));

function liquidityAt(coin, i) {
  const d = build(coin);
  const m = d.price[i] / coin.p0;
  const base = coin.liq0 * Math.sqrt(Math.max(m, 0.0001));
  return coin.launch + i > coin.launch + d.rugAt ? base * 0.02 : base;
}

function windowStats(coin, i, w) {
  const d = build(coin);
  const a = Math.max(0, i - w);
  return {
    change: (d.price[i] / d.price[a] - 1) * 100,
    vol: d.cVol[i + 1] - d.cVol[a],
    buys: d.cBuy[i + 1] - d.cBuy[a],
    sells: d.cSell[i + 1] - d.cSell[a],
  };
}

function toPool(coin, now = nowSec()) {
  const i = idxNow(coin, now);
  const d = build(coin);
  const n = NATIVE[coin.chain];
  const w = { m5: 300, h1: 3600, h6: 21600, h24: 86400 };
  const st = Object.fromEntries(
    Object.entries(w).map(([key, s]) => [key, windowStats(coin, i, s)]),
  );
  const prof = profile(coin);
  return {
    source: "sim",
    sim: true,
    chain: coin.chain,
    simType: coin.type, // hidden from the UI until the coin is reviewed
    pool: coin.pool,
    name: `${coin.symbol} / ${n.symbol}`,
    dex: n.dex,
    flipped: false,
    side: "base",
    token: {
      address: coin.token,
      symbol: coin.symbol,
      name: coin.name,
      image: "",
    },
    pair: { address: "", symbol: n.symbol, name: n.symbol },
    priceUsd: d.price[i],
    marketCap: d.price[i] * SUPPLY,
    fdv: d.price[i] * SUPPLY,
    liquidity: liquidityAt(coin, i),
    volume: Object.fromEntries(
      Object.entries(st).map(([key, v]) => [key, v.vol]),
    ),
    change: Object.fromEntries(
      Object.entries(st).map(([key, v]) => [key, v.change]),
    ),
    txns: Object.fromEntries(
      Object.entries(st).map(([key, v]) => [
        key,
        { buys: v.buys, sells: v.sells },
      ]),
    ),
    createdAt: new Date(coin.launch * 1000).toISOString(),
    links: prof.links,
  };
}

// ---------- published profile (what the scorecard reads) ----------
function profile(coin) {
  if (coin.profile) return coin.profile;
  const rnd = mulberry32(coin.seed ^ 0x5bd1e995);
  const q = coin.quality;
  const handle = coin.symbol.toLowerCase();
  const out = { info: null, links: null };
  if (q !== "weak") {
    out.info = {
      description:
        q === "strong"
          ? `[Simulated] ${coin.name} is a community meme coin about a ${coin.name.toLowerCase()} that never stops vibing. Daily memes, art contests and community calls on ${coin.chain === "solana" ? "Solana" : "Base"}. Fair launch, no team wallet, liquidity locked. Made for fun, with no promise of returns.`
          : `[Simulated] ${coin.name}: memes on ${coin.chain === "solana" ? "Solana" : "Base"}.`,
      websites: q === "strong" ? [`https://${handle}.example`] : [],
      twitter_handle: handle,
      telegram_handle: q === "strong" ? handle : null,
      discord_url:
        q === "strong" && rnd() < 0.5 ? "https://discord.example" : null,
      categories: ["Meme"],
      gt_score: q === "strong" ? 55 + rnd() * 30 : 25 + rnd() * 25,
      holders: {
        count: Math.round(
          q === "strong" ? 600 + rnd() * 2500 : 80 + rnd() * 400,
        ),
        distribution_percentage: {
          top_10: String(q === "strong" ? 18 + rnd() * 20 : 35 + rnd() * 30),
        },
      },
      is_honeypot: false,
    };
    out.links = {
      websites: out.info.websites.map((url) => ({ url })),
      socials: [{ type: "twitter" }],
    };
  }
  coin.profile = out;
  return out;
}

// ---------- market interface (same shape as api.js / dexscreener.js) ----------
const live = (now = nowSec()) =>
  loadSession().coins.filter((c) => c.launch <= now);

export async function newPools() {
  const now = nowSec();
  return live(now)
    .sort((a, b) => b.launch - a.launch)
    .slice(0, 40)
    .map((c) => toPool(c, now));
}

export async function trendingPools() {
  const now = nowSec();
  return live(now)
    .map((c) => toPool(c, now))
    .sort((a, b) => b.volume.h1 - a.volume.h1)
    .slice(0, 30);
}

export async function searchPools(q) {
  const s = q.trim().toLowerCase();
  const now = nowSec();
  return live(now)
    .filter(
      (c) =>
        c.symbol.toLowerCase().includes(s) ||
        c.name.toLowerCase().includes(s) ||
        c.token === s ||
        c.pool === s,
    )
    .map((c) => toPool(c, now));
}

export async function tokenPools(token) {
  const c = loadSession().byToken.get(token.toLowerCase());
  return c && c.launch <= nowSec() ? [toPool(c)] : [];
}

export async function getPool(pool) {
  const c = loadSession().byPool.get(pool.toLowerCase());
  return c && c.launch <= nowSec() ? toPool(c) : null;
}

export async function getPools(pools) {
  const out = [];
  for (const p of pools) {
    const x = await getPool(p);
    if (x) out.push(x);
  }
  return out;
}

export const isSimPool = (pool) => loadSession().byPool.has(pool);
export const isSimToken = (token) => loadSession().byToken.has(token);
export const chainOf = (token) => loadSession().byToken.get(token)?.chain;

export async function ohlcv(pool, label) {
  const c = loadSession().byPool.get(pool);
  if (!c) return [];
  const d = build(c);
  const bs = TIMEFRAME_SECONDS[label] || 300;
  const end = idxNow(c);
  const rows = [];
  let cur = null;
  for (let i = 0; i <= end; i++) {
    const t = Math.floor((c.launch + i) / bs) * bs;
    const p = d.price[i];
    if (!cur || cur.time !== t) {
      cur = { time: t, open: p, high: p, low: p, close: p, volume: 0 };
      rows.push(cur);
    }
    if (p > cur.high) cur.high = p;
    if (p < cur.low) cur.low = p;
    cur.close = p;
    cur.volume += d.vol[i];
  }
  return rows.slice(-300);
}

export async function trades(pool) {
  const c = loadSession().byPool.get(pool);
  if (!c) return [];
  const d = build(c);
  const out = [];
  const rnd = mulberry32(c.seed ^ 0x2c1b3c6d);
  const wallets = Array.from({ length: 40 }, () => hex(rnd));
  for (let i = idxNow(c); i >= 0 && out.length < 60; i--) {
    if (!d.kind[i]) continue;
    const priceUsd = d.price[i];
    out.push({
      time: new Date((c.launch + i) * 1000).toISOString(),
      kind: d.kind[i] === 1 ? "buy" : "sell",
      usd: d.vol[i],
      amount: String(d.vol[i] / priceUsd),
      wallet: wallets[(i * 7) % wallets.length],
      tx: "",
      id: `${c.pool}-${i}`,
      priceUsd,
    });
  }
  return out;
}

export async function tokenInfo(token) {
  const c = loadSession().byToken.get(token);
  return c ? profile(c).info : null;
}

export async function tokenPrices(tokens) {
  const out = {};
  for (const t of tokens) {
    const c = loadSession().byToken.get(t);
    if (c && c.launch <= nowSec()) out[t] = build(c).price[idxNow(c)];
  }
  return out;
}

// Practice fill estimate from a price and pool liquidity: 0.3% pool fee plus
// price impact. Used for simulated coins and for Solana practice trades.
export function estimateQuote({
  side,
  priceUsd,
  liquidity,
  nativeUsd,
  amountIn,
}) {
  if (!(priceUsd > 0) || !(nativeUsd > 0))
    throw new Error("No price for this coin right now");
  const amt = Number(amountIn) / 1e18;
  const usdIn = side === "buy" ? amt * nativeUsd : amt * priceUsd;
  const impactPct = Math.min(90, (usdIn / Math.max(liquidity || 0, 1)) * 100);
  const usdOut = usdIn * (1 - 0.003) * (1 - impactPct / 100);
  const out = side === "buy" ? usdOut / priceUsd : usdOut / nativeUsd;
  return {
    amountIn: BigInt(amountIn),
    amountOut: BigInt(Math.max(0, Math.floor(out * 1e6))) * 10n ** 12n,
    amountInUsd: usdIn,
    amountOutUsd: usdOut,
    impactPct,
    gasUsd: 0,
  };
}

// Practice quote at the simulated price, with a 0.3% pool fee and price
// impact from the pool's liquidity. Amounts are 18-decimal raw integers.
export function quote({ side, pool, amountIn }) {
  const c = loadSession().byPool.get(pool);
  if (!c) throw new Error("This simulated coin has ended");
  const i = idxNow(c);
  return estimateQuote({
    side,
    priceUsd: build(c).price[i],
    liquidity: liquidityAt(c, i),
    nativeUsd: NATIVE[c.chain].usd,
    amountIn,
  });
}

// After the fact: what kind of launch it was (shown once a coin has been traded).
export function reveal(token) {
  const c = loadSession().byToken.get(token);
  if (!c) return null;
  return {
    runner: "Runner: first push, pullback, buyer injection, new highs",
    pullback: "Clean pullback: 50%+ impulse, retrace into the zone, rebound",
    fakeout: "Fakeout: the injection failed and price broke the floor",
    rug: "Rug: liquidity was pulled in seconds",
    dud: "Dud: never made a first push",
  }[c.type];
}
