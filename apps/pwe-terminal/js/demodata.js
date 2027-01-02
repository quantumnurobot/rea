// 🔌 Data providers the demo can use, by market. Simulated is the default
// everywhere. The others are the free feeds PWE Terminal already reads in the
// browser with no key or account. Futures have no free feed here: real
// futures prices need a broker or data account, which isn't connected.

export const PROVIDERS = {
  forex: [
    ["sim", "🧪 Simulated", "Made-up prices, always moving"],
    ["kraken", "Kraken + Hyperliquid", "Real prices, free, no key (the forex desk's own feed)"],
  ],
  crypto: [
    ["sim", "🧪 Simulated", "Made-up prices, always moving"],
    ["kraken", "Kraken", "Real prices, free, no key"],
  ],
  futures: [["sim", "🧪 Simulated", "Made-up prices. Real futures data needs a broker account"]],
  meme: [
    ["sim", "🧪 Simulated launches", "Made-up coins from the terminal's simulator"],
    ["gecko", "GeckoTerminal", "Real Solana and Base coins, free, no key"],
    ["dexscreener", "DEX Screener", "Real Solana and Base coins, free, no key"],
  ],
};
export const KEY = "pwe.demo.data";
export function picks(storage = globalThis.localStorage) {
  let v = {};
  try {
    v = JSON.parse(storage.getItem(KEY) || "{}") || {};
  } catch {
    v = {};
  }
  const out = {};
  for (const [m, list] of Object.entries(PROVIDERS))
    out[m] = list.some((p) => p[0] === v[m]) ? v[m] : "sim";
  return out;
}
export function pick(market, id, storage = globalThis.localStorage) {
  const v = { ...picks(storage), [market]: id };
  try {
    storage.setItem(KEY, JSON.stringify(v));
  } catch {
    // private browsing: the pick lasts this visit
  }
  return v;
}
export const nameOf = (market, id) =>
  PROVIDERS[market]?.find((p) => p[0] === id)?.[1] || "🧪 Simulated";

// Kraken's names for the crypto list (one-minute candles, no key).
export const KRAKEN_CRYPTO = { BTC: "XBTUSD", ETH: "ETHUSD", SOL: "SOLUSD", XRP: "XRPUSD", DOGE: "XDGUSD" };
export async function krakenCandles(id) {
  const pair = KRAKEN_CRYPTO[id];
  const r = await fetch(`https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=1`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`Kraken answered ${r.status}`);
  const j = await r.json();
  if (j.error?.length) throw new Error(`Kraken: ${j.error[0]}`);
  const key = Object.keys(j.result).find((k) => k !== "last");
  return j.result[key].map((c) => ({
    time: c[0],
    open: +c[1],
    high: +c[2],
    low: +c[3],
    close: +c[4],
  }));
}
