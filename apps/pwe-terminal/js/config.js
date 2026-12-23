// PWE Terminal settings. Edit this file to change the chains, the pinned
// PWE coins, the quick-trade presets or the optional platform fee.

export const BASE = Object.freeze({
  key: "base",
  id: 8453,
  hexId: "0x2105",
  name: "Base",
  geckoNetwork: "base",
  dexscreenerChain: "base",
  kyberChain: "base",
  rpcUrls: ["https://mainnet.base.org"],
  explorer: "https://basescan.org",
  nativeSymbol: "ETH",
  nativeDecimals: 18,
  nativePriceToken: "0x4200000000000000000000000000000000000006", // WETH
});

export const SOLANA = Object.freeze({
  key: "solana",
  id: "solana",
  name: "Solana",
  geckoNetwork: "solana",
  dexscreenerChain: "solana",
  explorer: "https://solscan.io",
  nativeSymbol: "SOL",
  nativeDecimals: 9,
  nativeMint: "So11111111111111111111111111111111111111112",
  nativePriceToken: "So11111111111111111111111111111111111111112",
  wsChain: "solana:mainnet",
});

export const CHAINS = { base: BASE, solana: SOLANA };

// The chain the terminal is showing now. Switched with setChain().
export const CHAIN = { ...BASE };

// Address the aggregator uses for the chain's native coin (ETH on Base).
export const NATIVE = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";

// Tokens that are usually the "money" side of a pair. When one of these is
// the pool's base token, the terminal shows the other side as the coin.
const QUOTES = {
  base: [
    "0x4200000000000000000000000000000000000006", // WETH
    "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", // USDC
    "0xd9aaec86b65d86f6a7b5b1b0c42ffa531710b6ca", // USDbC
    "0x50c5725949a6f0c72e6c4a641f24049a917db0cb", // DAI
    "0xcbb7c0000ab88b473b1f5afd9ef808440eed33bf", // cbBTC
    "0x2ae3f1ec7f1f5012cfeab0185bfc7aa3cf0dec22", // cbETH
  ],
  solana: [
    "So11111111111111111111111111111111111111112", // SOL
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
    "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
    "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So", // mSOL
    "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn", // JitoSOL
  ],
};
export const QUOTE_TOKENS = new Set(QUOTES.base);

export function setChain(key) {
  const next = CHAINS[key] || BASE;
  for (const k of Object.keys(CHAIN)) delete CHAIN[k];
  Object.assign(CHAIN, next);
  QUOTE_TOKENS.clear();
  for (const a of QUOTES[next.key]) QUOTE_TOKENS.add(a);
}

// Base addresses are case-insensitive hex; Solana addresses are case-sensitive base58.
export const normAddr = (a) =>
  typeof a !== "string" ? "" : CHAIN.key === "solana" ? a : a.toLowerCase();
export const isChainAddress = (a) =>
  CHAIN.key === "solana"
    ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)
    : /^0x[0-9a-fA-F]{40}$/.test(a);

// Your own coins, pinned in the "PWE coins" tab. Fill in each address once
// the token is deployed on Base; rows without an address show as "not live".
export const PWE_COINS = [
  { symbol: "PWE3D", name: "PWE3D", address: "" },
  { symbol: "PWEDATING", name: "PWE Dating", address: "" },
  { symbol: "PWEBFP", name: "PWE BFP", address: "" },
  { symbol: "PWEFXAUTO", name: "PWE FX Auto", address: "" },
  { symbol: "PWEMEMEAUTO", name: "PWE Meme Auto", address: "" },
  { symbol: "PWEVETTERLAND", name: "PWE Vetterland", address: "" },
  { symbol: "PWELOCK", name: "PWE Lock", address: "" },
  { symbol: "PWESNMR", name: "PWE SNMR", address: "" },
  { symbol: "PWEVVUE", name: "PWE VVUE", address: "" },
  { symbol: "PWENI", name: "PWENI43-101", address: "" },
];

// PWE's wallet list server (apps/pwe-list-server). Empty = not open yet, and
// the license box stays hidden. The same host has to be added to connect-src
// in index.html.
export const PWE_LIST = "";

export const API = {
  gecko: "https://api.geckoterminal.com/api/v2",
  dexscreener: "https://api.dexscreener.com",
  kyber: "https://aggregator-api.kyberswap.com",
  kyberClientId: "pwe-terminal",
  jupiter: "https://api.jup.ag", // Solana swaps (Swap API v2)
};

export const TRADING = {
  buyPresetsEth: ["0.005", "0.01", "0.05", "0.1"],
  sellPresetsPct: [25, 50, 75, 100],
  defaultSlippageBps: 100, // 1%
  maxSlippageBps: 2000, // 20%, the aggregator's limit
  // Optional platform fee, charged by the aggregator on each swap and sent to
  // feeReceiver. Off by default. Set both to turn it on, e.g. 50 = 0.5%.
  feeBps: 0,
  feeReceiver: "",
};

export const REFRESH_MS = {
  // GeckoTerminal's free tier now allows about 10 calls a minute, shared by
  // all of these, so live polling is spaced out (the simulator has no limit).
  feed: 45_000,
  pool: 30_000,
  trades: 20_000,
  tradesFast: 8_000, // while the 5s chart is shown
  chart: 30_000,
  portfolio: 60_000,
};

// Shown as warnings on a token, not as advice.
export const RISK = {
  youngPoolHours: 24,
  lowLiquidityUsd: 10_000,
  highPriceImpactPct: 5,
};
