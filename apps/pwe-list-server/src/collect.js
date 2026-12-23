// One step of the collector. The rules that rank a wallet are the terminal's
// own (js/wallets.js), so the free list and the PWE list are judged alike.

import * as track from "../../pwe-terminal/js/wallets.js";
import { LIST_PAGES } from "./market.js";

export const CFG = {
  ...track.TRACK,
  coins: 40,
  maxWallets: 5_000,
};
export const STEP_MS = 35_000;
export const LIST_MS = 10 * 60_000;
// CoinGecko Basic includes 100,000 calls a month; stop a little before it.
export const MAX_CALLS = 98_000;
const SHOWN = 100;
const FEED = 30;

export const newState = () => ({
  book: track.newBook(),
  coins: [],
  coinsAt: 0,
  turn: 0,
  at: 0,
  feed: [],
  calls: { month: "", n: 0 },
  problem: "",
});

const split = (s) =>
  new Set(
    String(s || "")
      .split(/[\s,]+/)
      .filter(Boolean),
  );

// Reads the list of coins, or the trades of the next coin. Changes `s`.
export async function step(s, market, opts = {}) {
  const now = opts.now ?? Date.now();
  const month = new Date(now).toISOString().slice(0, 7);
  if (s.calls.month !== month) s.calls = { month, n: 0 };
  if (s.calls.n >= MAX_CALLS) {
    s.problem = "this month's data calls are used up";
    return s;
  }
  try {
    if (!s.coins.length || now - s.coinsAt > LIST_MS) {
      s.calls.n += LIST_PAGES.length;
      const skip = split(opts.excludeTokens);
      const next = track.pickCoins(
        await market.pools(),
        (t) => skip.has(t),
        CFG,
      );
      s.coinsAt = now;
      if (next.length)
        s.coins = next.map((p) => ({
          pool: p.pool,
          address: p.token.address,
          symbol: p.token.symbol,
        }));
    } else {
      const c = s.coins[s.turn++ % s.coins.length];
      s.calls.n++;
      const list = await market.trades(c.pool, c.address, CFG.minTradeUsd);
      const fresh = track.addTrades(s.book, c, list, now, CFG);
      const ranked = new Set(
        publicList(s, opts)
          .filter((r) => r.state === "ranked")
          .map((r) => r.wallet),
      );
      s.feed = [
        ...fresh
          .filter((t) => ranked.has(t.wallet))
          .map((t) => ({
            wallet: t.wallet,
            kind: t.kind,
            usd: Math.round(t.usd),
            symbol: c.symbol,
            at: t.at,
          })),
        ...s.feed,
      ]
        .sort((a, b) => b.at - a.at)
        .slice(0, FEED);
      track.prune(s.book, now, CFG);
      s.at = now;
    }
    s.problem = "";
  } catch (e) {
    s.problem = e.message;
  }
  return s;
}

export function publicList(s, { excludeWallets } = {}) {
  const skip = split(excludeWallets);
  return track
    .ranking(s.book, CFG)
    .filter((r) => !skip.has(r.wallet))
    .slice(0, SHOWN)
    .map(({ wallet, state, pnl, coins, wins, trades, seen }) => ({
      wallet,
      state,
      pnl: Math.round(pnl),
      coins,
      wins,
      trades,
      seen,
    }));
}
export const summary = (s) => ({
  at: s.at,
  wallets: Object.keys(s.book.wallets).length,
  coins: Object.keys(s.book.coins).length,
  problem: s.problem,
});
