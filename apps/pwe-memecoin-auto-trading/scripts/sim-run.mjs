#!/usr/bin/env node
// Sim Lab from the terminal: node scripts/sim-run.mjs --hours 2|5|8 [--seed N] [--out dir]
// Writes <out>/<stamp>-<hours>h-seed<N>.json (the whole run database) and a .csv of trades.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { SimRun, simCsv, SIM_HOURS } from "../src/sim/simLab.mjs";

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const hours = Number(arg("hours", 2));
if (!SIM_HOURS.includes(hours)) {
  console.error(`--hours must be one of ${SIM_HOURS.join(", ")}`);
  process.exit(1);
}
const seed = Number(arg("seed", Math.floor(Math.random() * 1e6)));
const out = arg("out", "data/sim-runs");
const run = new SimRun({ hours, seed });
const t0 = Date.now();
const res = run.runAll((p) =>
  process.stdout.write(
    `\r${hours} h simulated · ${p.pct}% · ${((Date.now() - t0) / 1000).toFixed(0)} s`,
  ),
);
process.stdout.write("\n");
await mkdir(out, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const base = path.join(out, `${stamp}-${hours}h-seed${seed}`);
await writeFile(`${base}.json`, JSON.stringify(res, null, 1));
await writeFile(`${base}.csv`, simCsv(res));
const p = res.paper;
console.log(
  `Paper: ${p.pnlSol >= 0 ? "+" : ""}${p.pnlSol} SOL · ${p.n} auto trades · ${p.winRate}% win · max drawdown ${p.maxDrawdownSol} SOL`,
);
console.log(
  "Top strategies:",
  res.byStrategy
    .slice(0, 5)
    .map((s) => `${s.name} ${s.pnlSol >= 0 ? "+" : ""}${s.pnlSol}`)
    .join(" · "),
);
const b = res.bestVariant;
console.log(
  b
    ? `Best Active Coin Detector variant: ${b.id} · in-sample ${b.inSample.n} trades avg ${b.inSample.avgPct}% · holdout ${b.holdout.n} trades avg ${b.holdout.avgPct}% · ${b.holdsUp ? "held up" : "did not hold up"}`
    : "No Active variant had enough trades to choose.",
);
console.log(
  `Saved ${base}.json and .csv (simulated market; not a forecast of real results).`,
);
