#!/usr/bin/env node
// PWE Memecoin Auto Trading — command line entry. Paper trading only.
import { parseArgs } from "node:util";
import { Desk } from "./desk.mjs";
import { SimFeed } from "./market/simFeed.mjs";
import { DexScreenerFeed } from "./market/dexScreenerFeed.mjs";
import { LiveMacro } from "./market/liveMacro.mjs";
import { runTui } from "./tui.mjs";
import { startWeb } from "./web/server.mjs";
import { connectPumpPortal } from "./engine/launchRadar.mjs";
import { BRAND } from "./config.mjs";

const HELP = `${BRAND.product} — ${BRAND.house}
${BRAND.tagline}

Usage:
  pwe-meme terminal [--live] [--seed N] [--speed X] [--no-auto]   keyboard terminal
  pwe-meme web      [--live] [--seed N] [--speed X] [--port 8787] browser terminal
  pwe-meme sim      [--seed N] [--minutes 60] [--json]            headless run + report

Options:
  --live        read-only DexScreener feed (Solana) instead of the simulator
  --sol-usd X   SOL price in USD for paper sizing (default 150)
  --balance X   starting paper SOL (default 10)
  ALPHAVANTAGE_KEY (environment): live mode reads the US dollar, EUR/USD, S&P 500 and
                Nasdaq for the PAKWONE doors from Alpha Vantage (free key; 24 calls a day)
  --stalk URL   web only: read KOL/whale trades from the PWE Stalk server
                (apps/pwe-stalk); "on" means http://127.0.0.1:8788. Without it,
                the simulator uses simulated Stalk traders.

Paper trading only: no wallet keys, no signing, no real orders.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    live: { type: "boolean", default: false },
    seed: { type: "string", default: "42" },
    speed: { type: "string", default: "2" },
    minutes: { type: "string", default: "60" },
    port: { type: "string", default: "8787" },
    host: { type: "string", default: "127.0.0.1" },
    json: { type: "boolean", default: false },
    "no-auto": { type: "boolean", default: false },
    "sol-usd": { type: "string" },
    balance: { type: "string" },
    stalk: { type: "string" },
    help: { type: "boolean", short: "h", default: false },
  },
});

const cmd = positionals[0] ?? "terminal";
if (values.help || cmd === "help") {
  console.log(HELP);
  process.exit(0);
}

const config = { auto: { enabled: !values["no-auto"] } };
if (values["sol-usd"]) config.solUsd = Number(values["sol-usd"]);
if (values.balance) config.paper = { startSol: Number(values.balance) };

const live = values.live && cmd !== "sim";
const feed = live
  ? new DexScreenerFeed()
  : new SimFeed({ seed: Number(values.seed) });
if (live) {
  // PAKWONE doors: BTC/SOL from Coinbase; dollar, EUR/USD and indices from Alpha Vantage
  // when ALPHAVANTAGE_KEY is set (the key stays on this computer).
  const macro = new LiveMacro({
    avKey: process.env.ALPHAVANTAGE_KEY ?? "",
  }).start();
  feed.macroSnapshot = () => macro.snapshot();
  feed.macroInfo = () => macro.info();
}
const desk = new Desk({ feed, config });

let speed = Math.max(1, Number(values.speed));
const step = live ? () => desk.livePoll() : () => desk.simTick(speed);
const intervalMs = live ? 10_000 : 1000;

if (cmd === "sim") {
  desk.simTick(Math.round(Number(values.minutes) * 60));
  const r = desk.report();
  if (values.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(
      `${r.product} · headless ${r.feed} run · ${Math.round(r.simSeconds / 60)} simulated minutes · seed ${values.seed}`,
    );
    console.log(
      `Equity ${r.equitySol} SOL (start ${r.startSol}, PnL ${r.pnlSol >= 0 ? "+" : ""}${r.pnlSol}) · ${r.trades} trades · ${r.winRate}% win · ${r.openPositions} open${r.halted ? " · HALTED" : ""}`,
    );
    console.log(
      `Exits: ${
        Object.entries(r.exitsByReason)
          .map(([k, v]) => `${k} ${v}`)
          .join(", ") || "none"
      }`,
    );
    console.log(`JEV Optimizer runs: ${r.optimizerRuns}`);
    for (const s of r.strategies)
      console.log(
        `  ${s.name.padEnd(24)} ${s.state.padEnd(8)} ${String(s.trades).padStart(4)} trades ${String(s.winRate).padStart(5)}% win ${s.pnlSol >= 0 ? "+" : ""}${s.pnlSol} SOL`,
      );
    console.log(
      "Simulated market and paper fills — not evidence of live results.",
    );
  }
} else if (cmd === "web") {
  if (live) await desk.livePoll();
  const stalkUrl =
    values.stalk === "on" ? "http://127.0.0.1:8788" : (values.stalk ?? null);
  if (stalkUrl) desk.stalk.simulated = false; // real trades only, no sim traders
  // live: hear new Pump.fun / Bonk launches the second they are minted (read-only)
  if (live) connectPumpPortal((ev) => desk.radar.hear(ev, desk.now()), { log: console.log });
  const web = startWeb(desk, {
    stalkUrl,
    port: Number(values.port),
    host: values.host,
    step,
    intervalMs,
  });
  console.log(
    `${BRAND.product} web terminal: http://${values.host}:${values.port}  (paper only · Ctrl+C to stop)`,
  );
  if (stalkUrl) console.log(`Stalk: reading PWE Stalk at ${stalkUrl}`);
  process.on("SIGINT", async () => {
    await web.close();
    process.exit(0);
  });
} else if (cmd === "terminal") {
  if (!process.stdout.isTTY) {
    console.error(
      "The terminal UI needs an interactive terminal. Try `pwe-meme sim` or `pwe-meme web`.",
    );
    process.exit(1);
  }
  if (live) await desk.livePoll();
  await runTui(desk, {
    step,
    intervalMs: live ? 10_000 : 1000,
    speed: live ? null : speed,
    onSpeed: (s) => (speed = s),
  });
  const r = desk.report();
  console.log(
    `Session closed · equity ${r.equitySol} SOL (${r.pnlSol >= 0 ? "+" : ""}${r.pnlSol}) · ${r.trades} trades · paper only.`,
  );
  process.exit(0);
} else {
  console.error(`Unknown command "${cmd}".\n\n${HELP}`);
  process.exit(1);
}
