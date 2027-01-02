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
import { sandwichRisk } from "./mev.js?v=e363210a";
import { impactOf } from "./safety.js?v=e363210a";

const KEY = "pwe.sim";
// 🎯 Realistic mode (default on): a launch mix closer to real memecoin
// launches (most coins die), slow rugs and sniper-bundle dumps, plus trading
// costs on every practice fill: 1% bot fee, network/priority fee, 1-3 s fill
// delay, sandwich bots on some Solana buys and the odd failed transaction.
const REAL_KEY = "pwe.sim.realistic";
export function isRealistic() {
  try {
    return JSON.parse(localStorage.getItem(REAL_KEY)) ?? true;
  } catch {
    return true;
  }
}
// 🚀 PWE launch practice: the nine PWE coins launch inside the simulator
// (Solana, 2 SOL Raydium-style pool each, as in the launch guide), one every
// 6 minutes, each with a random fate from the current mix. Simulation only.
const PWE_KEY = "pwe.sim.pweLaunch";
export const PWE_SIM_COINS = [
  ["PWE3D", "PWE3D"],
  ["PWEDATING", "PWE Dating"],
  ["PWEBFP", "PWE BFP"],
  ["PWEFXAUTO", "PWE FX Auto"],
  ["PWELOCK", "PWE Lock"],
  ["PWEMEMEAUTO", "PWE Meme Auto"],
  ["PWEVETTERLAND", "PWE Vetterland"],
  ["PWESNMR", "PWE SNMR"],
  ["PWEVVUE", "PWE VVUE"],
];
export const PWE_POOL_SOL = 2;
export function isPweLaunch() {
  try {
    return JSON.parse(localStorage.getItem(PWE_KEY)) ?? false;
  } catch {
    return false;
  }
}
export function setPweLaunch(on) {
  try {
    localStorage.setItem(PWE_KEY, JSON.stringify(!!on));
  } catch {
    /* private mode */
  }
  return restart();
}
// 🚀 PWE coins only (Eugenius, 2026-12-26: "trade only the PWE coins, as a
// simulation only"): a session with the nine simulated PWE launches and no
// other coin, all nine 6 minutes apart.
const ONLY_KEY = "pwe.sim.pweOnly";
export function isPweOnly() {
  try {
    return JSON.parse(localStorage.getItem(ONLY_KEY)) ?? false;
  } catch {
    return false;
  }
}
export function setPweOnly(on) {
  try {
    localStorage.setItem(ONLY_KEY, JSON.stringify(!!on));
  } catch {
    /* private mode */
  }
  return restart();
}
// 🔥 Quick launches: a new coin every 20 to 40 seconds instead of every 2 to 4
// minutes, so 🏁 Begin has something to buy right away (Eugenius, 2026-12-28:
// "still no firing"). Same coins, mix and costs; only the pace differs.
const QUICK_KEY = "pwe.sim.quick";
export function isQuick() {
  try {
    return JSON.parse(localStorage.getItem(QUICK_KEY)) === true;
  } catch {
    return false;
  }
}
export function setQuick(on) {
  try {
    localStorage.setItem(QUICK_KEY, JSON.stringify(!!on));
  } catch {
    /* private mode */
  }
  return restart();
}
// 👨‍💻 Developer buys (Eugenius, 2026-12-28: "increase sol size by 25% right
// after 30 seconds and 1 minute only", then "use the each coin pool and if there
// is not enough sol then use the pools size"). In these simulated launches the
// developer of a PWE coin buys with 25% of the SOL in that coin's own pool, at
// these seconds and never else. The pool alone sets the size: no developer
// wallet balance limits it. Simulation only, never a real order: on a real coin
// buys timed to lift its price can be market manipulation. The screen names
// them as the developer's own, so they don't pass for other people's demand.
const DEV_KEY = "pwe.sim.devAdds";
export const DEV_BUY_AT = [30, 60];
export const DEV_BUY_SHARE = 0.25;
export function isDevAdds() {
  try {
    return JSON.parse(localStorage.getItem(DEV_KEY)) ?? true;
  } catch {
    return true;
  }
}
export function setDevAdds(on) {
  try {
    localStorage.setItem(DEV_KEY, JSON.stringify(!!on));
  } catch {
    /* private mode */
  }
  return restart();
}
// Pace: "daily" (Eugenius: PWE3D is the main attraction, then one more coin
// each day) or "fast" (all nine in one session, 6 minutes apart).
const PACE_KEY = "pwe.sim.pwePace";
const DAY0_KEY = "pwe.sim.pweDay0";
export function pwePace() {
  try {
    return JSON.parse(localStorage.getItem(PACE_KEY)) || "daily";
  } catch {
    return "daily";
  }
}
export function setPwePace(pace) {
  try {
    localStorage.setItem(PACE_KEY, JSON.stringify(pace));
  } catch {
    /* private mode */
  }
  return restart();
}
// Day 0 is the first day PWE launch practice ran; one more coin unlocks at
// each local midnight after it.
function pweDay0() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let d0 = null;
  try {
    d0 = Number(JSON.parse(localStorage.getItem(DAY0_KEY)));
  } catch {
    /* first run */
  }
  if (!(d0 > 0) || d0 > today.getTime()) {
    d0 = today.getTime();
    try {
      localStorage.setItem(DAY0_KEY, JSON.stringify(d0));
    } catch {
      /* private mode */
    }
  }
  return d0;
}
export function pweSchedule(now = Date.now()) {
  const d0 = pweDay0();
  const daily = pwePace() === "daily" && !isPweOnly();
  const days = Math.floor((now - d0) / 86_400_000);
  return PWE_SIM_COINS.map(([symbol, name], k) => ({
    symbol,
    name,
    day: k,
    unlockAt: d0 + k * 86_400_000,
    open: !daily || k <= days,
    today: daily && k === Math.min(days, PWE_SIM_COINS.length - 1),
  }));
}
export const isPweSim = (token) => !!loadSession().byToken.get(token)?.pwe;
export function pweLaunches() {
  const s = loadSession();
  return s.coins
    .filter((c) => c.pwe)
    .map((c) => ({
      symbol: c.symbol,
      name: c.name,
      pool: c.pool,
      token: c.token,
      launch: c.launch,
      type: c.type,
      featured: !!c.featured,
    }));
}
export function setRealistic(on) {
  try {
    localStorage.setItem(REAL_KEY, JSON.stringify(!!on));
  } catch {
    /* private mode */
  }
  return restart();
}
const LIFE = 7200; // each coin trades for 2 hours
const SESSION = 7200; // new launches keep arriving for 2 hours
const PRELOAD = 2400; // launches from the 40 minutes before the session starts
const SUPPLY = 1e9;

export const NATIVE = {
  solana: { symbol: "SOL", usd: 180, start: "20", dex: "Raydium (sim)" },
  base: { symbol: "ETH", usd: 3500, start: "1", dex: "Uniswap (sim)" },
};

export const TIMEFRAME_SECONDS = {
  "1s": 1,
  "2s": 2,
  "3s": 3,
  "5s": 5,
  "15s": 15,
  "30s": 30,
  "1m": 60,
  "2m": 120,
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
    saved = {
      start: now,
      seed: (Math.random() * 2 ** 31) | 0,
      realistic: isRealistic(),
      pwe: isPweLaunch() || isPweOnly(),
      devAdds: isDevAdds(),
      only: isPweOnly(),
      quick: isQuick() && !isPweOnly(),
      pace: isPweOnly() ? "fast" : pwePace(),
    };
  if (saved.realistic === undefined) saved.realistic = false;
  if (saved.pwe === undefined) saved.pwe = false;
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
  return {
    start: s.start,
    end: s.start + SESSION,
    count: s.coins.length,
    realistic: !!s.realistic,
    pwe: !!s.pwe,
    devAdds: !!s.devAdds,
    only: !!s.only,
    quick: !!s.quick,
    pace: s.pace || "daily",
  };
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

// Is a coin still to launch, or launched at most maxAgeSec ago?
export const launchesLeft = (maxAgeSec) =>
  loadSession().coins.some((c) => nowSec() - c.launch <= maxAgeSec);
// Does any coin of this session still trade?
export const coinsLeft = () =>
  loadSession().coins.some((c) => nowSec() - c.launch < LIFE);
// The next session: the one another tab already started, or else a new one.
export function renew() {
  const mine = loadSession().start;
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch {
    /* start a new one */
  }
  if (!(saved?.start > mine)) return restart();
  session = null;
  return info();
}

// Launch mix. Classic is the original practice mix; realistic leans the way
// real launches do: few runners, many fakeouts, rugs and duds.
const CLASSIC_MIX = [
  ["runner", 0.22],
  ["pullback", 0.26],
  ["fakeout", 0.2],
  ["rug", 0.16],
  ["dud", 0.16],
];
export const REAL_MIX = [
  ["runner", 0.07],
  ["pullback", 0.12],
  ["fakeout", 0.2],
  ["rug", 0.18],
  ["slowrug", 0.14],
  ["bundle", 0.12],
  ["dud", 0.17],
];

// How polished the published profile is, by kind of launch.
const QUALITY = {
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
  slowrug: [
    ["strong", 0.3],
    ["medium", 0.4],
    ["weak", 0.3],
  ],
  bundle: [
    ["strong", 0.25],
    ["medium", 0.35],
    ["weak", 0.4],
  ],
  dud: [
    ["medium", 0.5],
    ["weak", 0.5],
  ],
};

function buildCoins() {
  const s = session;
  const rnd = mulberry32(s.seed);
  const coins = [];
  const used = new Set();
  const until = s.only ? -Infinity : s.start + SESSION;
  for (let t = s.start - (s.quick ? 600 : PRELOAD); t < until;) {
    const chain = rnd() < 0.55 ? "solana" : "base";
    let first, second, symbol;
    do {
      first = pick(rnd, FIRST);
      second = pick(rnd, SECOND);
      symbol = (first.slice(0, 2) + second).toUpperCase().slice(0, 7);
    } while (used.has(symbol) && used.size < 200);
    used.add(symbol);
    const type = weighted(rnd, s.realistic ? REAL_MIX : CLASSIC_MIX);
    const quality = weighted(rnd, QUALITY[type]);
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
    t += s.quick ? 20 + Math.floor(rnd() * 21) : 120 + Math.floor(rnd() * 150);
  }
  if (s.pwe) {
    // Own seed stream, so the regular launches stay the same.
    const pr = mulberry32(s.seed ^ 0x9e3779b9);
    const pool = NATIVE.solana.usd * PWE_POOL_SOL; // the SOL side of the pool
    const sched = pweSchedule(s.start * 1000);
    PWE_SIM_COINS.forEach(([symbol, name], k) => {
      const type = weighted(pr, s.realistic ? REAL_MIX : CLASSIC_MIX);
      const quality = weighted(pr, [
        ["strong", 0.35],
        ["medium", 0.4],
        ["weak", 0.25],
      ]);
      const seed = (pr() * 2 ** 31) | 0;
      const token = hex(pr);
      const poolAddr = hex(pr);
      if (!sched[k].open) return;
      // ⭐ PWE3D opens every session; on the daily pace the coin that
      // unlocked today launches 10 minutes in as today's launch.
      const launch =
        k === 0
          ? s.start - 240
          : sched[k].today
            ? s.start + 600
            : s.start - 240 + k * 360;
      const coin = {
        chain: "solana",
        type,
        quality,
        launch,
        seed,
        name,
        symbol,
        token,
        pool: poolAddr,
        // 2 SOL against 80% of the supply in the pool.
        p0: pool / (0.8 * SUPPLY),
        liq0: pool * 2,
        pwe: true,
        devAdds: !!s.devAdds,
        featured: k === 0,
        data: null,
      };
      coins.push(coin);
      s.byPool.set(coin.pool, coin);
      s.byToken.set(coin.token, coin);
    });
    coins.sort((a, b) => a.launch - b.launch);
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
  } else if (type === "slowrug") {
    // The dev keeps selling into every bounce: a pump, then a long bleed.
    const roof = r(1.8, 3.5);
    add(r(60, 240), roof);
    add(r(120, 400), roof * r(0.85, 1.05));
    add(r(240, 600), roof * r(0.45, 0.65));
    add(r(30, 90), roof * r(0.55, 0.75), true); // a bounce that traps buyers
    add(r(600, 1500), r(0.05, 0.2));
    add(1200, r(0.03, 0.15));
  } else if (type === "bundle") {
    // Sniper bundle: wallets that bought in the launch block dump together.
    const spike = r(2, 4);
    add(r(20, 60), spike);
    add(r(10, 30), spike * r(0.2, 0.35));
    add(r(600, 1800), r(0.2, 0.6));
    add(r(1800, 3600), r(0.1, 0.5));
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
  if (coin.type === "bundle") {
    // The bundle dump: a cluster of big sells in a few seconds.
    const t0 = k[1][0];
    for (let t = t0; t <= Math.min(LIFE, t0 + 6); t++) {
      kind[t] = -1;
      vol[t] = coin.liq0 * r(0.15, 0.4);
    }
  }
  if (coin.type === "rug") {
    // The rug itself: one huge sell.
    kind[rugAt] = -1;
    vol[rugAt] = coin.liq0 * 3;
  }
  // The developer's buys: in a pool whose SOL times coins stays the same, a
  // quarter more SOL lifts the price by 1.25 x 1.25, from then on.
  const devBuys = [];
  for (const at of coin.devAdds ? DEV_BUY_AT : []) {
    const usd =
      (coin.liq0 / 2) * Math.sqrt(price[at] / coin.p0) * DEV_BUY_SHARE;
    const paid = price[at] * (1 + DEV_BUY_SHARE); // the average over the buy
    for (let t = at; t <= LIFE; t++) price[t] *= (1 + DEV_BUY_SHARE) ** 2;
    kind[at] = 1;
    vol[at] = usd;
    devBuys.push({ at, usd, sol: usd / NATIVE[coin.chain].usd, paid });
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
  coin.data = { price, vol, kind, cVol, cBuy, cSell, rugAt, k, devBuys };
  return coin.data;
}

// A price path on its own, outside any session, for the 💰 sell plan demo:
// one of your coins, so no rug, slow rug or bundle dump among them.
const DEMO_MIX = [
  ["runner", 0.2],
  ["pullback", 0.25],
  ["fakeout", 0.3],
  ["dud", 0.25],
];
export function demoPath(seed) {
  const rnd = mulberry32(seed ^ 0x51f15e);
  const type = weighted(rnd, DEMO_MIX);
  const coin = {
    type,
    seed: (rnd() * 2 ** 31) | 0,
    p0: 1,
    liq0: 1000,
    data: null,
  };
  return { type, price: build(coin).price };
}

// One whole coin outside any session, for the 🧪 practices: the realistic mix
// with its rugs and bundles, in a pool of `liq0` dollars, plus what a buyer can
// check at launch (first buys, published profile).
export function pathCoin(seed, liq0 = NATIVE.solana.usd * PWE_POOL_SOL * 2) {
  const rnd = mulberry32(seed ^ 0x3c6ef35f);
  const type = weighted(rnd, REAL_MIX);
  const coin = {
    chain: "solana",
    type,
    quality: weighted(rnd, QUALITY[type]),
    launch: 0,
    seed: (rnd() * 2 ** 31) | 0,
    name: "Practice Coin",
    symbol: "PRACTICE",
    pool: "practice",
    p0: liq0 / 2 / (0.8 * SUPPLY),
    liq0,
    data: null,
  };
  return {
    type,
    price: build(coin).price,
    liquidity: (i) => liquidityAt(coin, i),
    firstBuys: launchBuys(coin),
    info: profile(coin).info,
  };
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
    pweSim: !!coin.pwe, // 🚀 a simulated PWE launch (practice)
    pweFeatured: !!coin.featured, // ⭐ PWE3D, the main attraction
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
          top_10: String(
            coin.type === "bundle"
              ? 45 + rnd() * 30
              : q === "strong"
                ? 18 + rnd() * 20
                : 35 + rnd() * 30,
          ),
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

// Every price of a coin since it launched, one a second, up to now.
export function priceLine(pool) {
  const c = loadSession().byPool.get(pool);
  if (!c) return null;
  return {
    start: c.launch,
    price: Array.from(build(c).price.slice(0, idxNow(c) + 1)),
    liquidity: c.liq0,
  };
}

// The developer's timed buys of a coin so far: [{ at (s after launch), usd, sol,
// paid }]. Empty for every coin but the simulated PWE launches.
export function devBuys(pool) {
  const c = loadSession().byPool.get(pool);
  return c ? build(c).devBuys.filter((b) => b.at <= idxNow(c)) : [];
}

export const TRADES_MAX = 60; // trades() gives the newest ones only
export async function trades(pool) {
  const c = loadSession().byPool.get(pool);
  if (!c) return [];
  const d = build(c);
  const out = [];
  const rnd = mulberry32(c.seed ^ 0x2c1b3c6d);
  const wallets = Array.from({ length: 40 }, () => hex(rnd));
  const dev = devOf(c.token);
  const nowI = idxNow(c);
  // A sniper bundle's dump is sold by the wallets that bought at launch.
  const early =
    c.type === "bundle" ? (await launchTrades(pool)).map((t) => t.wallet) : [];
  const dumpAt = d.k[1][0];
  const dumped = (i) => early.length && i >= dumpAt && i <= dumpAt + 6;
  const timed = new Map(d.devBuys.map((b) => [b.at, b]));
  for (let i = nowI; i >= 0; i--) {
    const own = timed.get(i);
    if (own) {
      // Listed however old it is, so the chart never shows the jump unlabelled.
      out.push({
        time: new Date((c.launch + i) * 1000).toISOString(),
        kind: "buy",
        usd: own.usd,
        amount: String(own.usd / own.paid),
        wallet: dev,
        tx: "",
        id: `${c.pool}-${i}`,
        priceUsd: own.paid,
        label: "👨‍💻 DEVELOPER (simulated)",
      });
      continue;
    }
    if (!d.kind[i] || out.length >= TRADES_MAX) continue;
    const priceUsd = d.price[i];
    // The dev trades in bursts like a person: some 40-second stretches the dev
    // is active (about 1 in 3), and then only some trades are theirs, with a
    // bigger size. A healthy coin's dev keeps buying, a rug dev sells, a
    // fakeout dev buys early and sells later.
    const roll = (salt) =>
      mulberry32((c.seed ^ Math.imul(salt, 2654435761)) >>> 0)();
    const devKind =
      c.type === "rug" || c.type === "slowrug"
        ? i > 120
          ? "sell"
          : "buy"
        : c.type === "fakeout"
          ? i > nowI * 0.6
            ? "sell"
            : "buy"
          : "buy";
    const isDev =
      !dumped(i) &&
      !(c.devAdds && devKind === "buy") && // only the timed buys above
      roll(Math.floor(i / 40) + 7) < 0.35 &&
      roll(i * 3 + 1) < 0.28;
    out.push({
      time: new Date((c.launch + i) * 1000).toISOString(),
      kind: isDev ? devKind : d.kind[i] === 1 ? "buy" : "sell",
      usd: isDev ? d.vol[i] * (1.5 + roll(i + 99) * 2.5) : d.vol[i],
      amount: String(
        (isDev ? d.vol[i] * (1.5 + roll(i + 99) * 2.5) : d.vol[i]) / priceUsd,
      ),
      wallet: dumped(i)
        ? early[(i - dumpAt) % early.length]
        : isDev
          ? dev
          : wallets[(i * 7) % wallets.length],
      tx: "",
      id: `${c.pool}-${i}`,
      priceUsd,
    });
  }
  return out;
}

// The launch block of a simulated coin (its first few seconds of buys), for
// the 📦 bundle check: a sniper-bundle coin has 5-8 made-up wallets buying in
// the first 2 seconds; other coins have one or two early buyers.
export async function launchTrades(pool) {
  const c = loadSession().byPool.get(pool);
  return c ? launchBuys(c) : [];
}
function launchBuys(c) {
  const d = build(c);
  const rnd = mulberry32(c.seed ^ 0x1a0c4b);
  const n =
    c.type === "bundle" ? 5 + Math.floor(rnd() * 4) : 1 + Math.floor(rnd() * 2);
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = c.type === "bundle" ? Math.floor(rnd() * 2) : i * 2;
    out.push({
      time: new Date((c.launch + s) * 1000).toISOString(),
      kind: "buy",
      usd: 50 + rnd() * 400,
      amount: "0",
      wallet: hex(rnd),
      tx: "",
      id: `${c.pool}-launch-${i}`,
      priceUsd: d.price[Math.min(s, d.price.length - 1)],
    });
  }
  return out;
}

// The simulated coin's dev wallet (a stable made-up address per coin).
export function devOf(token) {
  const c = loadSession().byToken.get(token);
  if (!c) return null;
  return hex(mulberry32(c.seed ^ 0x5eed_de5));
}

// The simulated coin's biggest wallets (made up, stable per coin): the same
// wallets that show up in its trades, so buys and sells can be matched.
export function topHolders(token) {
  const c = loadSession().byToken.get(token);
  if (!c) return null;
  const rnd = mulberry32(c.seed ^ 0x2c1b3c6d); // as in trades()
  const wallets = Array.from({ length: 40 }, () => hex(rnd));
  const share = mulberry32(c.seed ^ 0x70_1de5);
  let pct = c.type === "bundle" ? 9 + share() * 4 : 2.5 + share() * 3;
  const holders = [devOf(token), ...wallets.slice(0, 9)].map((wallet, i) => {
    const h = {
      wallet,
      pct,
      amount: pct * 1e7, // of a 1B supply
      label: null,
      creator: i === 0,
      insider: false,
    };
    pct *= 0.72 + share() * 0.22;
    return h;
  });
  return { holders, left: { n: 1, pct: 20 }, total: null };
}
// What a simulated wallet holds: this coin plus a few other simulated ones.
export function walletHoldings(wallet, token) {
  const c = loadSession().byToken.get(token);
  if (!c) return null;
  const now = nowSec();
  const rnd = mulberry32(parseInt(wallet.slice(2, 10), 16) >>> 0);
  const size = 10 ** (1.5 + rnd() * 3.2); // $30 to $50K per coin
  const others = live(now).filter((x) => x.chain === c.chain && x !== c);
  const coins = [];
  const pairs = [toPool(c, now)];
  coins.push({
    address: token,
    amount: topHolders(token).holders.find((h) => h.wallet === wallet)?.amount,
  });
  for (let n = Math.floor(rnd() * 5); n > 0 && others.length; n--) {
    const [o] = others.splice(Math.floor(rnd() * others.length), 1);
    const p = toPool(o, now);
    pairs.push(p);
    coins.push({
      address: o.token,
      amount: (size * (0.3 + rnd())) / p.priceUsd,
    });
  }
  return { coins, pairs, cashUsd: size * rnd() };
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

// One coin now, read at once (the 🧪 simulation wallets check every second).
export function readCoin(token) {
  const c = loadSession().byToken.get(token);
  if (!c || c.launch > nowSec()) return null;
  const i = idxNow(c);
  return {
    pool: c.pool,
    symbol: c.symbol,
    chain: c.chain,
    price: build(c).price[i],
    liquidity: liquidityAt(c, i),
    launch: c.launch,
  };
}

// Made-up X posts for a made-up coin, in the shape xpulse.js reads. Picked at
// random on purpose: tied to how the coin turns out, practice would teach that
// hype predicts the price.
export function xRead(token) {
  const c = loadSession().byToken.get(token);
  if (!c) return null;
  const rnd = mulberry32(c.seed ^ 0x2545f491);
  const r = rnd();
  const n = Math.round(20 + rnd() * 60);
  const sample = { posts: 10, authors: 9, copies: 0, weak: 2, named: 3 };
  const read = (h1, m10, s = null, beforePerH = 0) => ({
    h1,
    m10,
    prev50: h1 - m10,
    beforePerH,
    sample: s,
  });
  if (r < 0.35) return read(0, 0);
  if (r < 0.55) return read(1 + Math.floor(rnd() * 4), 0);
  if (r < 0.7) return read(n, Math.round(n * 0.1), sample);
  if (r < 0.85) return read(n, n - 5, { ...sample, copies: 7, weak: 6 });
  if (r < 0.9) return read(n, 5, sample, n);
  return read(n, Math.round(n * 0.6), sample);
}

// Where a held simulated coin stands: "live", "ended" (its 2 hours are over,
// so the price never moves again) or "gone" (it was in an earlier session).
export function coinState(token) {
  const c = loadSession().byToken.get(token);
  if (!c) return "gone";
  return nowSec() - c.launch >= LIFE ? "ended" : "live";
}

// Practice fill estimate from a price and pool liquidity: 0.3% pool fee plus
// price impact. Used for simulated coins and for Solana practice trades.
export function estimateQuote({
  side,
  priceUsd,
  liquidity,
  nativeUsd,
  amountIn,
  real = false,
}) {
  if (!(priceUsd > 0) || !(nativeUsd > 0))
    throw new Error("No price for this coin right now");
  const amt = Number(amountIn) / 1e18;
  const usdIn = side === "buy" ? amt * nativeUsd : amt * priceUsd;
  // Real coins: the liquidity listed counts both sides of the pool, and a trade
  // only meets one of them. Until 2026-12-29 practice fills charged about half
  // of the real price move. The simulator's made-up pools keep their own rule.
  const depth = Math.max(liquidity || 0, 1);
  const impactPct = Math.min(
    90,
    real ? impactOf(usdIn, depth) : (usdIn / depth) * 100,
  );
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
export function quote({ side, pool, amountIn }, rand = Math.random) {
  const s = loadSession();
  const c = s.byPool.get(pool);
  if (!c) throw new Error("This simulated coin has ended");
  const i = idxNow(c);
  if (!s.realistic)
    return estimateQuote({
      side,
      priceUsd: build(c).price[i],
      liquidity: liquidityAt(c, i),
      nativeUsd: NATIVE[c.chain].usd,
      amountIn,
    });
  // The preview shows the fees; delay, sandwich bots and failures only
  // happen when the trade is actually placed (fill below).
  return realisticFill(c, i, side, amountIn, rand, true);
}

// The practice fill itself: in realistic mode this is where the delay,
// sandwich bots and failed transactions happen.
// mev (optional, buys): { slippageBps, maxBps, feeUsd } from the 🛡 MEV guard.
export function fill({ side, pool, amountIn, mev = null }, rand = Math.random) {
  const s = loadSession();
  const c = s.byPool.get(pool);
  if (!c) throw new Error("This simulated coin has ended");
  if (!s.realistic) return quote({ side, pool, amountIn }, rand);
  return realisticFill(c, idxNow(c), side, amountIn, rand, false, mev);
}

// Realistic costs on one practice fill. The price you get is the price
// 1-3 seconds after you click, as on a real chain.
export const COSTS = {
  botFeePct: 1, // trading-bot / platform fee, both ways
  netFeeUsd: { solana: [0.3, 1.5], base: [0.03, 0.15] }, // priority / gas
  sandwichChance: 0.15, // Solana buys only
  sandwichPct: [0.5, 3],
  failChance: 0.03,
  delaySec: [1, 3],
};
function realisticFill(c, i, side, amountIn, rand, preview, mev = null) {
  if (!preview && rand() < COSTS.failChance)
    throw new Error(
      "Transaction failed (simulated): price moved past your slippage. Nothing was spent; try again.",
    );
  const [d0, d1] = COSTS.delaySec;
  const delay = preview ? 0 : Math.round(d0 + rand() * (d1 - d0));
  const j = Math.min(LIFE, i + delay);
  const q = estimateQuote({
    side,
    priceUsd: build(c).price[j],
    liquidity: liquidityAt(c, j),
    nativeUsd: NATIVE[c.chain].usd,
    amountIn,
  });
  // 🛡 With the guard on, the slippage is enforced: a price that ran past the
  // tight setting is tried once more at the full one, then not bought at all.
  let slip = null;
  let retried = false;
  if (mev && side === "buy") {
    const ran = (build(c).price[j] / build(c).price[i] - 1) * 10_000;
    if (ran > mev.maxBps)
      throw new Error(
        `Not bought: the price ran ${(ran / 100).toFixed(1)}% in ${delay} s, more than your ${(mev.maxBps / 100).toFixed(1)}% slippage (simulated). Nothing was spent.`,
      );
    retried = ran > mev.slippageBps;
    slip = retried ? mev.maxBps : mev.slippageBps;
  }
  const [n0, n1] = COSTS.netFeeUsd[c.chain] || [0, 0];
  const netFee =
    mev?.feeUsd > 0
      ? mev.feeUsd
      : preview
        ? (n0 + n1) / 2
        : n0 + rand() * (n1 - n0);
  let sandwich =
    !preview &&
    side === "buy" &&
    c.chain === "solana" &&
    rand() < COSTS.sandwichChance
      ? COSTS.sandwichPct[0] +
        rand() * (COSTS.sandwichPct[1] - COSTS.sandwichPct[0])
      : 0;
  if (sandwich && slip !== null)
    sandwich = Math.min(
      sandwich,
      sandwichRisk({
        usd: q.amountInUsd,
        liquidity: liquidityAt(c, j),
        slippageBps: slip,
      })?.lossPct ?? 0,
    );
  const botFee = q.amountInUsd * (COSTS.botFeePct / 100);
  const usdOut = Math.max(
    0,
    q.amountOutUsd * (1 - sandwich / 100) - botFee - netFee,
  );
  const scale = q.amountOutUsd > 0 ? usdOut / q.amountOutUsd : 0;
  const out =
    BigInt(Math.floor(Number(q.amountOut / 10n ** 12n) * scale)) * 10n ** 12n;
  return {
    ...q,
    amountOut: out,
    amountOutUsd: usdOut,
    gasUsd: netFee,
    feesUsd: botFee + netFee,
    sandwichPct: sandwich,
    retried,
    delaySec: delay,
  };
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
    slowrug: "Slow rug: the dev kept selling into every bounce",
    bundle: "Sniper bundle: launch-block wallets dumped together",
    dud: "Dud: never made a first push",
  }[c.type];
}
