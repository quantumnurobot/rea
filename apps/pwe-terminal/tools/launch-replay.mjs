// ⚡ The launch racer's rules on recorded real launches.
// node tools/launch-replay.mjs <rec.jsonl> [first part, 0-1] [last part, 0-1] [JSON settings]
// One line per read, as tools/launch-record.mjs writes them:
//   {"n": mint, "s": symbol, "at": launch ms, "lp": launchpad, "dm": maker's earlier coins}
//   {"t": ms, "r": [[mint, price, liquidity, buys, sells, traders, …], …]}
//   {"t": ms, "p": [[mint, price, liquidity], …]}
import fs from "node:fs";
import { LANES, LaunchRace } from "../js/launchrace.js";

export function replay(
  rows,
  { cfg = {}, lanes = LANES, from = 0, to = 1, seed = 1 } = {},
) {
  let a = seed;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const info = new Map();
  for (const x of rows) if (x.n) info.set(x.n, x);
  const times = rows.filter((x) => x.r).map((x) => x.t);
  const t0 = times[0];
  const span = times.at(-1) - t0;
  const race = new LaunchRace({
    cfg: { startUsd: 1e6, maxOpen: 1e6, ...cfg },
    lanes,
    rand,
  });
  for (const x of rows) {
    const part = (x.t - t0) / span;
    if (x.r)
      race.launches(
        x.r.map(([mint, px, liq, buys, sells, traders, , , dm]) => ({
          mint,
          symbol: info.get(mint)?.s || "?",
          at: info.get(mint)?.at ?? x.t,
          pump: info.get(mint)?.lp === "pump.fun",
          px,
          liq,
          buys,
          sells,
          traders,
          devMints: Math.max(0, dm),
        })),
        x.t,
        part >= from && part < to,
      );
    else if (x.p)
      race.prices(
        Object.fromEntries(x.p.map(([m, px, liq]) => [m, { px, liq }])),
        x.t,
      );
  }
  return race;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [file, from = 0, to = 1, cfg = "{}"] = process.argv.slice(2);
  const rows = fs
    .readFileSync(file, "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  const race = replay(rows, { from: +from, to: +to, cfg: JSON.parse(cfg) });
  for (const l of race.lanes) {
    const s = race.sum(l.id);
    console.log(
      `${l.label}: ${s.n} trades, ${s.missed} missed, ${s.winPct?.toFixed(0)}% won, ${s.perTradePct?.toFixed(1)}% a trade, bought ${s.ageS} s after launch (${s.open} still open)`,
    );
  }
}
