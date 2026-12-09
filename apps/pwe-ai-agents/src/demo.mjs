// Offline demo: the whole team runs against made-up launches and prices, so you can see
// how the agents talk and decide before connecting a wallet. Nothing touches the network.
import { getAddress } from "viem";
import { loadConfig } from "./config.mjs";
import { Bus } from "./lib/bus.mjs";
import { Store } from "./lib/store.mjs";
import { LaunchScout } from "./agents/scout.mjs";
import { SafetyGuard } from "./agents/guard.mjs";
import { TradeExecutor } from "./agents/trader.mjs";
import { ExitManager } from "./agents/exits.mjs";
import { Herald } from "./agents/herald.mjs";

const T = (n) => getAddress(`0x${String(n).repeat(40).slice(0, 40)}`);

/** Made-up tokens: a clean runner, a honeypot, a high-tax token and a slow bleeder. */
export const DEMO_TOKENS = [
  {
    token: T("a1"),
    name: "clean runner",
    honeypot: false,
    buyTax: 0,
    sellTax: 0,
    liq: 4,
    path: [0, 40, 120, 160],
  },
  {
    token: T("b2"),
    name: "honeypot",
    honeypot: true,
    buyTax: 0,
    sellTax: 100,
    liq: 3,
    path: [0],
  },
  {
    token: T("c3"),
    name: "25% sell tax",
    honeypot: false,
    buyTax: 5,
    sellTax: 25,
    liq: 6,
    path: [0],
  },
  {
    token: T("d4"),
    name: "slow bleeder",
    honeypot: false,
    buyTax: 0,
    sellTax: 0,
    liq: 2,
    path: [0, -10, -25, -45],
  },
];

export function fakeWorld(tokens = DEMO_TOKENS) {
  const by = new Map(tokens.map((t) => [t.token.toLowerCase(), t]));
  const step = new Map();
  const fetchJson = async (url) => {
    const m =
      /address=(0x[0-9a-fA-F]{40})|contract_addresses=(0x[0-9a-fA-F]{40})/.exec(
        url,
      );
    const addr = (m?.[1] ?? m?.[2] ?? "").toLowerCase();
    const t = by.get(addr);
    if (!t) return { ok: false, status: 404, json: null };
    if (url.includes("honeypot"))
      return {
        ok: true,
        status: 200,
        json: {
          simulationSuccess: true,
          honeypotResult: { isHoneypot: t.honeypot },
          simulationResult: { buyTax: t.buyTax, sellTax: t.sellTax },
          flags: [],
        },
      };
    return {
      ok: true,
      status: 200,
      json: {
        result: {
          [addr]: {
            is_honeypot: t.honeypot ? "1" : "0",
            buy_tax: String(t.buyTax / 100),
            sell_tax: String(t.sellTax / 100),
            is_open_source: "1",
          },
        },
      },
    };
  };
  const client = {
    readContract: async ({ functionName, args }) => {
      if (functionName === "balanceOf")
        return BigInt(
          Math.round((by.get(String(args[0]).toLowerCase())?.liq ?? 5) * 1e18),
        );
      return 0n;
    },
  };
  const deps = {
    kyberQuote: async ({ tokenIn, amountIn }) => {
      const sell = by.get(String(tokenIn).toLowerCase());
      if (!sell)
        return {
          amountOut: amountIn * 1000n,
          via: "demo router",
          routeSummary: {},
        };
      const i = step.get(sell.token) ?? 0;
      const pct = sell.path[Math.min(i, sell.path.length - 1)];
      step.set(sell.token, i + 1);
      // amountIn tokens were bought at 1000 tokens per wei
      return {
        amountOut: (amountIn * BigInt(Math.round(100 + pct))) / 100_000n,
        via: "demo router",
        routeSummary: {},
      };
    },
  };
  return { fetchJson, client, deps };
}

export async function runDemo({ log = console.log } = {}) {
  const cfg = {
    ...loadConfig({}),
    scoutAll: true,
    dataDir: "",
    checkWindowSec: 0,
    dryRun: true,
  };
  const world = fakeWorld();
  const bus = new Bus();
  const store = new Store("");
  new Herald({ bus, cfg, log });
  const scout = new LaunchScout({ bus, cfg, client: world.client, store });
  const guard = new SafetyGuard({
    bus,
    cfg,
    client: world.client,
    fetchJson: world.fetchJson,
  });
  const trader = new TradeExecutor({
    bus,
    cfg,
    client: world.client,
    store,
    deps: world.deps,
  });
  const exits = new ExitManager({ bus, cfg, store, trader });
  log("PWE AI Agents · offline demo (made-up launches, paper trades)\n");
  for (const t of DEMO_TOKENS) {
    scout.onLaunch({
      source: "aerodrome",
      dex: "Aerodrome (demo)",
      token: t.token,
      pool: t.token,
      block: 0n,
    });
  }
  await new Promise((r) => setTimeout(r, 50));
  let now = Math.floor(Date.now() / 1000);
  for (let i = 0; i < 4; i++) {
    now += 5;
    await exits.tick(now);
  }
  const closed = store.state.positions.filter((p) => p.status === "closed");
  const pnl = closed.reduce((a, p) => a + p.pnlEth, 0);
  log(
    `\nDemo result: ${store.state.positions.length} bought, ${closed.length} closed, paper PnL ${pnl >= 0 ? "+" : ""}${pnl.toFixed(5)} ETH`,
  );
  return { store, bus };
}
