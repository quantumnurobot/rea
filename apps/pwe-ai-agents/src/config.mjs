// Settings for PWE AI Agents. Everything comes from the local .env file (never committed)
// or the process environment. Safe defaults: dry-run ON, tiny sizes, hard caps.

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { getAddress, isAddress, parseEther } from "viem";

/** Base mainnet contracts the agents watch or trade through. */
export const BASE = {
  chainId: 8453,
  weth: "0x4200000000000000000000000000000000000006",
  native: "0xEeeeeEeeeEeEeeEeEeEEEEeeeEEEEeeeEEEEeEEE", // KyberSwap's "native ETH"
  uniV2Factory: "0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6",
  uniV2Router: "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24",
  uniV3Factory: "0x33128a8fC17869897dcE68Ed026d694621f6FDfD",
  uniV3SwapRouter02: "0x2626664c2603336E57B271c5C0b26F421741e481",
  uniV3QuoterV2: "0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a",
  uniV4PoolManager: "0x498581fF718922c3f8e6A244956aF099B2652b2b",
  aerodromeFactory: "0x420DD381b31aEf6683db6B902084cB0FFECe40Da",
};

export const API = {
  kyber: "https://aggregator-api.kyberswap.com/base/api/v1",
  kyberClientId: "pwe-ai-agents",
  honeypot: "https://api.honeypot.is/v2/IsHoneypot",
  goplus: "https://api.gopluslabs.io/api/v1/token_security/8453",
  geckoterminal: "https://api.geckoterminal.com/api/v2/networks/base",
};

/** Load KEY=VALUE lines from .env into process.env (only keys not already set). */
export function loadEnvFile(path = resolve(process.cwd(), ".env")) {
  if (!existsSync(path)) return false;
  try {
    process.loadEnvFile(path);
    return true;
  } catch {
    return false;
  }
}

const bool = (v, dflt) =>
  v === undefined || v === ""
    ? dflt
    : ["1", "true", "yes", "on"].includes(String(v).toLowerCase());
const num = (v, dflt) => {
  const n = Number(v);
  return v === undefined || v === "" || !Number.isFinite(n) ? dflt : n;
};
const list = (v) =>
  String(v ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
const addrList = (v, name) =>
  list(v).map((a) => {
    if (!isAddress(a)) throw new Error(`${name}: "${a}" is not an address`);
    return getAddress(a);
  });

/**
 * Funding-trail watch rules ("operator" wallets). Format, one per entry, separated by ";":
 *   0xOperator:min-max:fresh|any:label
 * e.g. 0xabc...:0.01-0.25:fresh:sprayer
 */
export function parseOperators(v) {
  return String(v ?? "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const [addr, range = "0-1000", fresh = "fresh", label = ""] =
        entry.split(":");
      if (!isAddress(addr))
        throw new Error(`WATCH_OPERATORS: bad address "${addr}"`);
      const [min, max] = range.split("-").map((x) => parseEther(x || "0"));
      if (max < min)
        throw new Error(`WATCH_OPERATORS: range ${range} is backwards`);
      return {
        address: getAddress(addr),
        minWei: min,
        maxWei: max,
        freshOnly: fresh !== "any",
        label: label || addr.slice(0, 8),
      };
    });
}

export function loadConfig(env = process.env) {
  const cfg = {
    rpcHttp: env.RPC_URL || "https://mainnet.base.org",
    rpcWs: env.RPC_WSS || "",
    privateKey: env.PRIVATE_KEY || "",
    // Safety switches. LIVE trading needs BOTH DRY_RUN=false and I_UNDERSTAND_THE_RISK=yes.
    dryRun: bool(env.DRY_RUN, true),
    riskAck: String(env.I_UNDERSTAND_THE_RISK ?? "").toLowerCase() === "yes",
    // Who places the trades: "direct" (this app signs with PRIVATE_KEY) or "gmgn"
    // (GMGN's trading API from your GMGN-bound wallet, with GMGN's own TP/SL orders).
    executor: (env.EXECUTOR || "direct").toLowerCase(),
    gmgnWallet:
      env.GMGN_WALLET && isAddress(env.GMGN_WALLET)
        ? getAddress(env.GMGN_WALLET)
        : "",
    // What the scout listens to.
    sources: list(env.SOURCES || "univ2,univ3,univ4,aerodrome"),
    scoutAll: bool(env.SCOUT_ALL, false), // false = only watched/armed tokens get bought
    // Sizes and caps (ETH).
    buyEth: num(env.BUY_ETH, 0.003),
    maxTotalEth: num(env.MAX_TOTAL_ETH, 0.015),
    maxOpen: num(env.MAX_OPEN_POSITIONS, 3),
    dailyLossEth: num(env.DAILY_LOSS_LIMIT_ETH, 0.01),
    keepGasEth: num(env.KEEP_FOR_GAS_ETH, 0.002),
    slippageBps: num(env.SLIPPAGE_BPS, 1500),
    priorityGwei: num(env.PRIORITY_FEE_GWEI, 0.05),
    // Safety guard thresholds.
    minLiquidityEth: num(env.MIN_LIQUIDITY_ETH, 1),
    maxBuyTaxPct: num(env.MAX_BUY_TAX_PCT, 10),
    maxSellTaxPct: num(env.MAX_SELL_TAX_PCT, 10),
    allowUnknownChecks: bool(env.ALLOW_UNKNOWN_CHECKS, false),
    checkTimeoutMs: num(env.CHECK_TIMEOUT_MS, 4000),
    checkWindowSec: num(env.CHECK_WINDOW_SEC, 15),
    // Exits.
    takeProfitPct: num(env.TAKE_PROFIT_PCT, 150),
    stopLossPct: num(env.STOP_LOSS_PCT, 40),
    drawdownArmPct: num(env.DRAWDOWN_ARM_PCT, 100),
    drawdownPct: num(env.DRAWDOWN_PCT, 25),
    maxHoldSec: num(env.MAX_HOLD_SEC, 600),
    exitPollMs: num(env.EXIT_POLL_MS, 1500),
    // Watch lists ("anticipate the launch").
    watchTokens: addrList(env.WATCH_TOKENS, "WATCH_TOKENS"),
    watchDeployers: addrList(env.WATCH_DEPLOYERS, "WATCH_DEPLOYERS"),
    operators: parseOperators(env.WATCH_OPERATORS),
    excludeTokens: addrList(env.EXCLUDE_TOKENS, "EXCLUDE_TOKENS"),
    // Notifications.
    telegramToken: env.TELEGRAM_BOT_TOKEN || "",
    telegramChat: env.TELEGRAM_CHAT_ID || "",
    // Research.
    explorerApi: env.EXPLORER_API_URL || "https://base.blockscout.com/api",
    explorerKey: env.EXPLORER_API_KEY || "",
    dataDir: env.DATA_DIR || resolve(process.cwd(), "data"),
  };
  return cfg;
}

/** True only when every live-trading switch is on and a key is present. */
export function isLive(cfg) {
  if (cfg.dryRun || !cfg.riskAck) return false;
  return cfg.executor === "gmgn"
    ? Boolean(cfg.gmgnWallet)
    : Boolean(cfg.privateKey);
}

/** Human-readable problems with the config. Empty array = fine. */
export function validateConfig(cfg) {
  const issues = [];
  if (!cfg.dryRun && !cfg.riskAck)
    issues.push(
      "DRY_RUN=false but I_UNDERSTAND_THE_RISK is not 'yes': staying in dry-run.",
    );
  if (!["direct", "gmgn"].includes(cfg.executor))
    issues.push(`EXECUTOR must be "direct" or "gmgn", not "${cfg.executor}".`);
  if (!cfg.dryRun && cfg.executor === "direct" && !cfg.privateKey)
    issues.push("DRY_RUN=false but PRIVATE_KEY is empty: staying in dry-run.");
  if (!cfg.dryRun && cfg.executor === "gmgn" && !cfg.gmgnWallet)
    issues.push("DRY_RUN=false but GMGN_WALLET is empty: staying in dry-run.");
  if (cfg.buyEth <= 0) issues.push("BUY_ETH must be above 0.");
  if (cfg.buyEth > cfg.maxTotalEth)
    issues.push("BUY_ETH is larger than MAX_TOTAL_ETH, so no buy can happen.");
  if (cfg.slippageBps > 5000)
    issues.push("SLIPPAGE_BPS above 5000 (50%) is refused; lower it.");
  if (cfg.stopLossPct <= 0 || cfg.stopLossPct >= 100)
    issues.push("STOP_LOSS_PCT must be between 0 and 100.");
  return issues;
}
