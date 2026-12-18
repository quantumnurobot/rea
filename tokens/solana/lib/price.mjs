// Live SOL price in USD. Tries Coinbase, then CoinGecko, then Jupiter.
// Set SOL_PRICE_USD to use a fixed price instead (for offline practice).
const SOURCES = [
  [
    "Coinbase",
    "https://api.coinbase.com/v2/prices/SOL-USD/spot",
    (j) => Number(j.data.amount),
  ],
  [
    "CoinGecko",
    "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd",
    (j) => Number(j.solana.usd),
  ],
  [
    "Jupiter",
    "https://lite-api.jup.ag/price/v3?ids=So11111111111111111111111111111111111111112",
    (j) => Number(j.So11111111111111111111111111111111111111112.usdPrice),
  ],
];

export async function solPriceUsd() {
  if (process.env.SOL_PRICE_USD)
    return {
      usd: Number(process.env.SOL_PRICE_USD),
      source: "SOL_PRICE_USD (manual)",
      live: false,
    };
  for (const [name, url, pick] of SOURCES) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) continue;
      const usd = pick(await res.json());
      if (usd > 0) return { usd, source: name, live: true, at: new Date() };
    } catch {
      // try the next source
    }
  }
  return null;
}

export const usd = (n) =>
  (n < 0 ? "-$" : "$") +
  Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const usdTiny = (n) =>
  n >= 0.01
    ? usd(n)
    : "$" +
      n.toLocaleString("en-US", {
        maximumSignificantDigits: 4,
        minimumSignificantDigits: 2,
      });
