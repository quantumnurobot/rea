// Made-up coins on made-up answers of the price services, for browser tests of
// the real-price mode. Used by areas.smoke.mjs and proof.smoke.mjs.
const SOL = "So11111111111111111111111111111111111111112";
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
// A made-up address per name: 44 base58 characters.
const addr = (name, tail) =>
  [...`${name}${tail}`.padEnd(44, "x")]
    .map((c) => (B58.includes(c) ? c : "z"))
    .join("");
const coin = (symbol, more = {}) => ({
  symbol,
  mint: addr(symbol, "mint"),
  pool: addr(symbol, "pooL"),
  liq: 90_000,
  dex: "pumpswap",
  ...more,
});
export const COINS = {
  new: coin("NEWA"),
  // On the curve: DEX Screener lists no liquidity for it.
  trending: coin("TREND", { liq: null, dex: "pumpfun" }),
  axiom: coin("AXI"),
  fomo: coin("FOMA"),
};
const all = Object.values(COINS);
const born = Date.now() - 3_600_000;

const gecko = (c) => ({
  id: `solana_${c.pool}`,
  type: "pool",
  attributes: {
    address: c.pool,
    name: `${c.symbol} / SOL`,
    base_token_price_usd: "0.001",
    quote_token_price_usd: "150",
    pool_created_at: new Date(born).toISOString(),
    fdv_usd: "100000",
    market_cap_usd: null,
    reserve_in_usd: c.liq && String(c.liq),
    price_change_percentage: { m5: "4", h1: "9", h6: "9", h24: "9" },
    transactions: { m5: { buys: 30, sells: 9 }, h24: { buys: 90, sells: 40 } },
    volume_usd: { m5: "900", h1: "9000", h24: "90000" },
  },
  relationships: {
    base_token: { data: { id: `solana_${c.mint}` } },
    quote_token: { data: { id: `solana_${SOL}` } },
    dex: { data: { id: c.dex } },
  },
});
const token = (address, symbol) => ({
  id: `solana_${address}`,
  type: "token",
  attributes: { address, symbol, name: symbol, decimals: 6 },
});
const included = [
  ...all.map((c) => token(c.mint, c.symbol)),
  token(SOL, "SOL"),
];
const pair = (c) => ({
  chainId: "solana",
  dexId: c.dex,
  pairAddress: c.pool,
  baseToken: { address: c.mint, symbol: c.symbol, name: c.symbol },
  quoteToken: { address: SOL, symbol: "SOL", name: "SOL" },
  priceUsd: "0.001",
  priceNative: "0.0000066",
  marketCap: 100_000,
  fdv: 100_000,
  ...(c.liq ? { liquidity: { usd: c.liq } } : {}),
  pairCreatedAt: born,
  priceChange: { m5: 4, h1: 9, h24: 9 },
  volume: { m5: 900, h1: 9000, h24: 90_000 },
  txns: { m5: { buys: 30, sells: 9 }, h1: { buys: 60, sells: 20 } },
});
const trades = (c) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: `${c.symbol}${i}`,
    attributes: {
      block_timestamp: new Date(Date.now() - (i + 1) * 1000).toISOString(),
      kind: "buy",
      volume_in_usd: "20",
      to_token_address: c.mint,
      to_token_amount: "20000",
      from_token_amount: "0.13",
      price_to_in_usd: "0.001",
      tx_from_address: addr(`W${i + 1}`, "aLLet"),
      tx_hash: `${c.symbol}${i}`,
    },
  }));
const solPair = {
  ...pair(COINS.new),
  pairAddress: addr("SoL", "usd"),
  baseToken: { address: SOL, symbol: "SOL", name: "SOL" },
  quoteToken: { address: addr("USD", "c"), symbol: "USDC", name: "USDC" },
  priceUsd: "150",
  liquidity: { usd: 9e6 },
};
export function answer(u) {
  const p = u.pathname;
  const dsPairs = [...all.map(pair), solPair];
  if (u.hostname === "api.geckoterminal.com") {
    if (p.endsWith("/new_pools")) return { data: [gecko(COINS.new)], included };
    // Refused: DEX Screener's list has to stand in.
    if (p.endsWith("/trending_pools")) return null;
    const traded = all.find((c) => p.endsWith(`/pools/${c.pool}/trades`));
    if (traded) return { data: trades(traded) };
    const one = all.find((c) => p.endsWith(`/pools/${c.pool}`));
    return one ? { data: gecko(one), included } : { data: [], included };
  }
  if (u.hostname === "api.dexscreener.com") {
    if (p.startsWith("/token-boosts"))
      return [{ chainId: "solana", tokenAddress: COINS.trending.mint }];
    if (p.startsWith("/latest/dex/pairs/"))
      return { pairs: dsPairs.filter((x) => p.includes(x.pairAddress)) };
    if (/^\/(tokens|token-pairs)\/v1\//.test(p))
      return dsPairs.filter((x) => p.includes(x.baseToken.address));
    if (p.startsWith("/token-profiles"))
      return [{ chainId: "solana", tokenAddress: COINS.new.mint }];
    return [];
  }
  if (/jup\.ag$/.test(u.hostname) && /holdings/.test(p))
    return {
      amount: "0",
      uiAmount: 0,
      tokens: {
        [COINS.fomo.mint]: [
          { amount: "500000000000", uiAmount: 500_000, decimals: 6 },
        ],
      },
    };
  return null;
}
