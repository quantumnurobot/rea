// 👀 Every listed coin's price, read every few seconds, so Auto sees a move
// start on a coin that isn't on screen (Eugenius, 2026-12-28: "you need to
// scan it faster"). The coin lists themselves are up to a minute old.
// It only decides which coin Auto looks at next; every buy check still runs.

import { API } from "./config.js?v=52bb0a10";

export const WATCH_MS = 4_000; // Jupiter's prices are kept for up to 5 s
export const MAX_COINS = 50; // per request
const KEEP_MS = 120_000;
const RISE = 0.03; // up from the low of the last two minutes
const TOO_LATE = 0.25;

export class PriceWatch {
  constructor() {
    this.by = new Map(); // pool -> [{ t, px }]
  }
  see(pool, px, now = Date.now()) {
    if (!pool || !(px > 0)) return;
    const h = this.by.get(pool) || [];
    h.push({ t: now, px });
    while (h.length && now - h[0].t > KEEP_MS) h.shift();
    this.by.delete(pool); // re-added last, so the oldest go first
    this.by.set(pool, h);
    if (this.by.size > 400) this.by.delete(this.by.keys().next().value);
  }
  // How far a coin is into a move that has just started, or null.
  start(pool, now = Date.now()) {
    const h = this.by.get(pool);
    if (!h || h.length < 3 || now - h.at(-1).t > 15_000) return null;
    const last = h.at(-1).px;
    const low = Math.min(...h.map((x) => x.px));
    const up = last / low - 1;
    // Still at its high: a coin already falling back isn't starting.
    const top = Math.max(...h.map((x) => x.px));
    return up >= RISE && up <= TOO_LATE && last >= top * 0.99 ? up : null;
  }
}

// USD prices of Solana tokens: { address: price }.
export async function jupiterPrices(addresses, get = fetch) {
  const res = await get(
    `${API.jupiterPrice}/price/v3?ids=${addresses.slice(0, MAX_COINS).join(",")}`,
  );
  if (!res.ok) throw new Error(`Jupiter prices: ${res.status}`);
  const out = {};
  for (const [a, v] of Object.entries(await res.json()))
    if (v?.usdPrice > 0) out[a] = v.usdPrice;
  return out;
}
