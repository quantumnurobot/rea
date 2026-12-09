#!/usr/bin/env node
// PWE AI Agents command line.
//   node src/cli.mjs run                  start the whole team (dry-run unless you switch it off)
//   node src/cli.mjs check <token>        safety check one token, no trading
//   node src/cli.mjs research <address>   Play Finder: unravel a token or dev wallet into a CSV
//   node src/cli.mjs new-wallet           make a fresh hot wallet and save its key in .env
//   node src/cli.mjs wallet               show the hot wallet address and balance
//   node src/cli.mjs status               open and closed positions, today's result
//   node src/cli.mjs sell <token|all>     sell now (respects DRY_RUN)
//   node src/cli.mjs demo                 offline demo with made-up launches (no network)
import {
  copyFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
  chmodSync,
} from "node:fs";
import { resolve } from "node:path";
import { formatEther, getAddress, isAddress } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { isLive, loadConfig, loadEnvFile, validateConfig } from "./config.mjs";
import { makeClients } from "./lib/chain.mjs";
import { Bus } from "./lib/bus.mjs";
import { Store } from "./lib/store.mjs";
import { LaunchScout } from "./agents/scout.mjs";
import { FundingTracker } from "./agents/tracker.mjs";
import { SafetyGuard } from "./agents/guard.mjs";
import { TradeExecutor } from "./agents/trader.mjs";
import { ExitManager } from "./agents/exits.mjs";
import { Herald } from "./agents/herald.mjs";
import { PlayFinder } from "./agents/playFinder.mjs";
import { runDemo } from "./demo.mjs";

const ENV = resolve(process.cwd(), ".env");
loadEnvFile(ENV);
const [cmd = "help", arg] = process.argv.slice(2);

function banner(cfg, account) {
  const live = isLive(cfg);
  console.log("PWE AI Agents · Base");
  console.log(
    `  mode:      ${live ? "LIVE (real ETH)" : "DRY-RUN (paper trades, nothing is signed)"}`,
  );
  console.log(`  wallet:    ${account?.address ?? "none (dry-run only)"}`);
  console.log(
    `  per buy:   ${cfg.buyEth} ETH · max at risk ${cfg.maxTotalEth} ETH · max ${cfg.maxOpen} open · daily loss stop ${cfg.dailyLossEth} ETH`,
  );
  console.log(
    `  exits:     TP +${cfg.takeProfitPct}% · SL -${cfg.stopLossPct}% · drawdown ${cfg.drawdownPct}% after +${cfg.drawdownArmPct}% · max hold ${cfg.maxHoldSec}s`,
  );
  console.log(
    `  buys:      ${cfg.scoutAll ? "any launch that passes the checks (SCOUT_ALL=true)" : "only watched or armed tokens"}`,
  );
  for (const i of validateConfig(cfg)) console.log(`  ! ${i}`);
  console.log("");
}

async function run() {
  const cfg = loadConfig();
  const { publicClient, walletClient, account } = makeClients(cfg);
  banner(cfg, account);
  const bus = new Bus({ journalDir: cfg.dataDir });
  const store = new Store(cfg.dataDir);
  new Herald({ bus, cfg });
  const scout = new LaunchScout({ bus, cfg, client: publicClient, store });
  const tracker = new FundingTracker({ bus, cfg, client: publicClient, store });
  new SafetyGuard({ bus, cfg, client: publicClient });
  const trader = new TradeExecutor({
    bus,
    cfg,
    client: publicClient,
    walletClient,
    account,
    store,
  });
  const exits = new ExitManager({ bus, cfg, store, trader });
  scout.start();
  await tracker.start();
  exits.start();
  const stop = () => {
    console.log(
      "\nStopping. Open positions stay open; run again to keep managing them.",
    );
    scout.stop();
    tracker.stop();
    exits.stop();
    store.save();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

async function check(token) {
  if (!isAddress(token ?? "")) throw new Error("usage: check <token address>");
  const cfg = loadConfig();
  const { publicClient } = makeClients(cfg);
  const bus = new Bus();
  new Herald({ bus, cfg: { ...cfg, telegramToken: "" } });
  const guard = new SafetyGuard({
    bus,
    cfg: { ...cfg, checkWindowSec: 0 },
    client: publicClient,
  });
  const v = await guard.review({
    token: getAddress(token),
    source: "lookup",
    dex: "lookup",
  });
  console.log(JSON.stringify(v, null, 2));
}

async function research(target) {
  if (!target) throw new Error("usage: research <token or wallet address>");
  const cfg = loadConfig();
  const { publicClient } = makeClients(cfg);
  const r = await new PlayFinder({ cfg, client: publicClient }).run(target);
  console.log(`\nCSV: ${r.file} (${r.rows.length} tokens)`);
  if (r.suggestion) {
    console.log(
      "\nTo arm the next dev wallet this operator funds, add to .env:",
    );
    console.log(`WATCH_OPERATORS=${r.suggestion}`);
  }
}

function newWallet() {
  if (!existsSync(ENV))
    copyFileSync(resolve(process.cwd(), ".env.example"), ENV);
  const text = readFileSync(ENV, "utf8");
  const current = /^PRIVATE_KEY=(.+)$/m.exec(text)?.[1]?.trim();
  if (current) {
    console.log(
      "PRIVATE_KEY is already set in .env. Not replacing it, so no funds get lost.",
    );
    console.log(
      `Address: ${privateKeyToAccount(current.startsWith("0x") ? current : `0x${current}`).address}`,
    );
    return;
  }
  const pk = generatePrivateKey();
  const next = /^PRIVATE_KEY=.*$/m.test(text)
    ? text.replace(/^PRIVATE_KEY=.*$/m, `PRIVATE_KEY=${pk}`)
    : `${text}\nPRIVATE_KEY=${pk}\n`;
  writeFileSync(ENV, next);
  try {
    chmodSync(ENV, 0o600);
  } catch {
    /* Windows */
  }
  console.log(
    "New hot wallet created. Its key is saved in .env (never share or commit that file).",
  );
  console.log(`Address: ${privateKeyToAccount(pk).address}`);
  console.log(
    "Send only a small amount of ETH on Base to this address. Back up .env somewhere safe and offline.",
  );
}

async function wallet() {
  const cfg = loadConfig();
  const { publicClient, account } = makeClients(cfg);
  if (!account)
    return console.log(
      "No PRIVATE_KEY in .env. Run: node src/cli.mjs new-wallet",
    );
  const bal = await publicClient.getBalance({ address: account.address });
  console.log(
    `Address: ${account.address}\nBalance: ${formatEther(bal)} ETH on Base`,
  );
}

function status() {
  const cfg = loadConfig();
  const store = new Store(cfg.dataDir);
  store.rollDay();
  const ps = store.state.positions;
  console.log(
    `Today: spent ${store.state.spentTodayEth} ETH · realized ${store.state.realizedTodayEth.toFixed(5)} ETH`,
  );
  for (const p of ps.slice(-30))
    console.log(
      `${p.status.padEnd(6)} ${p.mode.padEnd(7)} ${p.token} cost ${p.costEth} ${p.status === "closed" ? `pnl ${p.pnlEth.toFixed(5)} (${p.exitReason})` : `now ${p.lastPct?.toFixed?.(0) ?? "?"}%`}`,
    );
  if (!ps.length) console.log("No positions yet.");
  console.log(
    `Armed wallets: ${store.state.armedWallets.length} · armed tokens: ${store.state.armedTokens.length}`,
  );
}

async function sell(which) {
  const cfg = loadConfig();
  const { publicClient, walletClient, account } = makeClients(cfg);
  const bus = new Bus({ journalDir: cfg.dataDir });
  const store = new Store(cfg.dataDir);
  new Herald({ bus, cfg });
  const trader = new TradeExecutor({
    bus,
    cfg,
    client: publicClient,
    walletClient,
    account,
    store,
  });
  const open = store
    .open()
    .filter(
      (p) =>
        which === "all" ||
        p.token.toLowerCase() === String(which).toLowerCase(),
    );
  if (!open.length) return console.log("Nothing open to sell.");
  for (const p of open) await trader.sell(p, "manual sell");
}

const commands = {
  run,
  check: () => check(arg),
  research: () => research(arg),
  "new-wallet": newWallet,
  wallet,
  status,
  sell: () => sell(arg ?? "all"),
  demo: () => runDemo(),
};
const fn = commands[cmd];
if (!fn) {
  console.log(
    readFileSync(new URL(import.meta.url), "utf8")
      .split("\n")
      .slice(1, 10)
      .map((l) => l.replace(/^\/\/ ?/, ""))
      .join("\n"),
  );
} else {
  Promise.resolve(fn()).catch((e) => {
    console.error(`Error: ${e.shortMessage ?? e.message}`);
    process.exit(1);
  });
}
