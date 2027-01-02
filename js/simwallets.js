// 🧪 Ten simulation wallets that trade side by side (Eugenius, 2026-12-26:
// "at least ten additional wallets ... simulation wallets only, so we can run
// several paper trades side by side"). Each is a practice book of its own, with
// $1,000 of made-up SOL, and runs 🏁 Begin on the simulated PWE coins. They
// differ in one thing, the dollars per trade, so the list shows what trade size
// does to the result. No keys, no addresses, nothing leaves the browser.
//
// The rules are Begin's: a launch under 2 minutes old, one try per coin, no
// bundled launch; out at take profit, drawdown, stop-loss, the time limit, a
// rug alarm or a dev sell. Every fill pays the simulator's fees, delay and
// price impact, as if the wallet were alone in the pool.

import {
  AGENT_DEFAULTS,
  BEGIN_MAX_AGE_MIN,
  SNIPE_WHY,
  decideExit,
} from "./agents.js?v=52bb0a10";
import { devSoldSince, launchBundle } from "./devwatch.js?v=52bb0a10";
import { RUG_DEFAULTS, rugAlarm } from "./rugguard.js?v=52bb0a10";

export const START_USD = 1000;
export const SIZES_USD = [10, 15, 20, 25, 30, 40, 50, 75, 100, 150];
export const BOOK_PREFIX = "simw";
export const WALLETS = SIZES_USD.map((usd, i) => ({
  id: `${BOOK_PREFIX}${i + 1}`,
  n: i + 1,
  usd,
  label: `🧪 Sim wallet ${i + 1} · $${START_USD.toLocaleString("en-US")} · $${usd} a trade`,
}));
export const isWallet = (book) => WALLETS.some((w) => w.id === book);
export const bookKey = (id) => `pwe.paper.sim.solana.${id}`;
export const isWalletKey = (key) =>
  new RegExp(`\\.${BOOK_PREFIX}\\d+$`).test(String(key));

const wei = (n) => BigInt(Math.round(n * 1e9)) * 10n ** 9n;

export const blankState = () => ({ open: {}, tried: {} });

// sim, paper: the modules. withBook(key, start, fn): runs fn on that practice
// book and puts the open one back. state: { open, tried } by wallet id.
export function createWallets({
  sim,
  withBook,
  paper,
  state = blankState(),
  cfg = { ...AGENT_DEFAULTS, scoutMaxAgeMin: BEGIN_MAX_AGE_MIN },
  rugCfg = RUG_DEFAULTS,
  wallets = WALLETS,
  now = Date.now,
  rand = Math.random,
}) {
  const sol = sim.NATIVE.solana.usd;
  const start = (START_USD / sol).toFixed(6);
  const tried = (w, token) => {
    state.tried[w.id] = [...(state.tried[w.id] || []), token].slice(-40);
    state.dirty = true; // worth saving now
  };
  const inBook = (w, fn) => withBook(bookKey(w.id), start, fn);

  function buy(w, c, coin) {
    // Tried once, filled or not, like Begin's own snipes.
    tried(w, coin.token);
    inBook(w, () => {
      const amountIn = wei(w.usd / sol);
      if (paper.ethBalance() < amountIn) return;
      let f;
      try {
        f = sim.fill({ side: "buy", pool: c.pool, amountIn }, rand);
      } catch {
        return; // failed transaction (simulated)
      }
      paper.applyTrade({
        side: "buy",
        token: coin.token,
        symbol: c.symbol,
        decimals: 18,
        amountIn: f.amountIn,
        amountOut: f.amountOut,
        usdIn: f.amountInUsd,
        usdOut: f.amountOutUsd,
      });
      paper.tagPosition(coin.token, {
        via: "auto",
        preset: "begin",
        label: "🏁 Begin",
        riskPct: cfg.stopLossPct,
        why: `${SNIPE_WHY} ${c.symbol}: simulated PWE launch`,
      });
      state.open[w.id] = {
        token: coin.token,
        pool: c.pool,
        symbol: c.symbol,
        entry: f.amountInUsd / (Number(f.amountOut) / 1e18),
        openedAt: now(),
        peakPct: 0,
        peak: c.price,
        liqEntry: c.liquidity,
        px: [],
      };
    });
  }

  function sell(w, o, why) {
    inBook(w, () => {
      const amountIn = paper.tokenBalance(o.token);
      if (amountIn > 0n) {
        let f;
        try {
          f = sim.fill({ side: "sell", pool: o.pool, amountIn }, rand);
        } catch {
          return; // failed transaction: tried again on the next tick
        }
        paper.applyTrade({
          side: "sell",
          token: o.token,
          symbol: o.symbol,
          decimals: 18,
          amountIn: f.amountIn,
          amountOut: f.amountOut,
          usdIn: f.amountInUsd,
          usdOut: f.amountOutUsd,
          why,
        });
      }
      delete state.open[w.id];
      state.dirty = true;
    });
  }

  async function exitWhy(o, c, trades) {
    const t = now();
    o.px = [...o.px, { t, px: c.price }].filter((x) => t - x.t <= 60_000);
    o.peak = Math.max(o.peak, c.price);
    const dev = devSoldSince(trades, sim.devOf(o.token), o.openedAt);
    const alarm = dev
      ? "dev wallet sold after the buy"
      : rugAlarm(
          {
            liqEntry: o.liqEntry,
            liqNow: c.liquidity,
            pxHistory: o.px,
            peak: o.peak,
          },
          t,
          rugCfg,
        );
    if (alarm) return `🚨 RUG-WATCH (${alarm})`;
    const d = decideExit(
      { costEth: o.entry, peakPct: o.peakPct, openedAt: o.openedAt / 1000 },
      c.price,
      t / 1000,
      cfg,
    );
    o.peakPct = d.peakPct;
    return d.exit ? `🎯 Agents ${d.reason}` : "";
  }

  let busy = false;
  // One pass over every wallet: exits first, then the newest launch.
  // buy: false only watches the open trades.
  async function tick({ buy: buying = true } = {}) {
    if (busy) return;
    busy = true;
    try {
      const t = now();
      // Every wallet reads the same coins: one read per coin and tick.
      const cache = new Map();
      const read = async (token) => {
        if (!cache.has(token)) {
          const c = sim.readCoin(token);
          cache.set(token, {
            c,
            trades: c ? await sim.trades(c.pool) : [],
          });
        }
        return cache.get(token);
      };
      const coins = sim
        .pweLaunches()
        .filter(
          (c) =>
            c.launch * 1000 <= t &&
            t - c.launch * 1000 <= cfg.scoutMaxAgeMin * 60_000,
        )
        .sort((a, b) => b.launch - a.launch);
      for (const w of wallets) {
        const o = state.open[w.id];
        if (o) {
          const { c, trades } = await read(o.token);
          // A new session: the coin is gone, the main page settles the book.
          if (!c || !inBook(w, () => paper.tokenBalance(o.token)))
            delete state.open[w.id]; // gone, or sold by hand
          else {
            const why = await exitWhy(o, c, trades);
            if (why) sell(w, o, why);
          }
          continue;
        }
        if (!buying) continue;
        const coin = coins.find(
          (c) => !(state.tried[w.id] || []).includes(c.token),
        );
        if (!coin) continue;
        const { c } = await read(coin.token);
        const b = launchBundle(await sim.launchTrades(coin.pool), {
          devAddr: sim.devOf(coin.token),
          createdAt: new Date(coin.launch * 1000).toISOString(),
        });
        if (b.known && b.bundled) tried(w, coin.token);
        else buy(w, c, coin);
      }
    } finally {
      busy = false;
    }
  }

  // Nothing open and nothing left to try: time for a new round of launches.
  function done() {
    const t = now();
    return wallets.every(
      (w) =>
        !state.open[w.id] &&
        sim
          .pweLaunches()
          .every(
            (c) =>
              (state.tried[w.id] || []).includes(c.token) ||
              t - c.launch * 1000 > cfg.scoutMaxAgeMin * 60_000,
          ),
    );
  }

  // One row per wallet for the list.
  function rows() {
    return wallets.map((w) =>
      inBook(w, () => {
        const o = state.open[w.id];
        const c = o && sim.readCoin(o.token);
        const h = o && paper.holdings().find((x) => x.address === o.token);
        const worth = c && h ? (Number(h.amount) / 1e18) * c.price : 0;
        const s = paper.journalStats();
        const openPnl = h && c ? worth - h.costUsd : 0;
        return {
          ...w,
          symbol: h && c ? o.symbol : "",
          openPnl,
          pnl: s.realized + openPnl,
          trades: s.count,
          wins: s.wins,
        };
      }),
    );
  }

  return { tick, done, rows, state };
}
