// 🏁 Do plans with more points (js/planscore.js) do better on real coins?
//   node tools/planscore-test.mjs <candles folder> <snapshots.jsonl> [cost % 3]
// candles: one <pool>.json of one-minute candles per coin, [[time, o, h, l, c,
//   v], …]. snapshots: the coin lists, once a minute (tools/forecast-fit.mjs).
// At every snapshot the plan and its points are made from closed candles and
// that snapshot only, then the coin is "bought" at the next candle's open and
// followed for up to an hour with the plan's own targets and stop. One trade at
// a time per coin. The forecast's crash chance is left out: it was fitted on
// this very recording. The rug gate wasn't recorded either.
import fs from "node:fs";
import path from "node:path";
import { choose, readMarket } from "../js/autostrat.js";
import { crowdCheck } from "../js/crowdcheck.js";
import { meetsStrategy } from "../js/fakecheck.js";
import { movePlan } from "../js/moveplan.js";
import { SHARES, guidePlan } from "../js/planorder.js";
import { scorePlan } from "../js/planscore.js";
import { smartPlan } from "../js/smartplan.js";

const [dir, snapFile, cost = 3] = process.argv.slice(2);
const HOLD = 3600;
const snaps = new Map();
for (const line of fs.readFileSync(snapFile, "utf8").split("\n")) {
  if (!line) continue;
  const d = JSON.parse(line);
  if (d.gone || !(d.px > 0)) continue;
  if (!snaps.has(d.pool)) snaps.set(d.pool, []);
  snaps.get(d.pool).push(d);
}

function outcome(rows, i, entry, tps, stop) {
  let left = 1;
  let got = 0;
  let hit = 0;
  let px = entry;
  let end = rows[i].time;
  for (let k = i; k < rows.length && left > 1e-9; k++) {
    const r = rows[k];
    if (r.time - rows[i].time > HOLD) break;
    end = r.time;
    px = r.close;
    if (r.low <= stop) {
      const f = Math.min(k === i ? entry : r.open, stop);
      got += (left * (f - 0.25 * (f - r.low))) / entry;
      left = 0;
      break;
    }
    while (hit < 3 && r.high >= tps[hit]) {
      // Sold at the target, never at the high of the candle.
      got += (SHARES[hit] * tps[hit]) / entry;
      left -= SHARES[hit++];
    }
  }
  return { net: got + (left * px) / entry - 1 - cost / 100, hit, end };
}

const all = [];
for (const f of fs.readdirSync(dir)) {
  const pool = path.basename(f, ".json");
  if (!f.endsWith(".json") || !snaps.has(pool)) continue;
  const rows = [
    ...new Map(
      JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).map((r) => [
        r[0],
        r,
      ]),
    ).values(),
  ]
    .map(([time, open, high, low, close, volume]) => ({
      time,
      open,
      high: Math.max(open, high, low, close),
      low: Math.min(open, high, low, close),
      close,
      volume,
    }))
    .filter((r) => r.low > 0)
    .sort((a, b) => a.time - b.time);
  let free = 0;
  for (const s of snaps.get(pool)) {
    const now = s.at / 1000;
    if (now < free) continue;
    const i = rows.findIndex((r) => r.time > now);
    if (i < 21 || rows[i].time - now > 180) continue;
    const seen = rows.slice(Math.max(0, i - 120), i);
    if (seen.at(-1).time + 60 > now) seen.pop(); // still forming then
    const px = seen.at(-1).close;
    const costPct = Number(cost);
    const opt = { capPct: 15, costPct };
    const plan =
      movePlan(seen, opt) ||
      smartPlan({ entry: px, minutes: seen, ...opt }) ||
      guidePlan(seen, { price: px, ...opt });
    if (!plan?.check.ok) continue; // no stop: nothing to follow
    const p = {
      token: { symbol: s.sym, name: "" },
      txns: s.tx,
      volume: s.vol,
      change: s.ch,
      priceUsd: s.px,
      liquidity: s.liq,
      createdAt: new Date(s.born).toISOString(),
    };
    const tps = [plan.tp1, plan.tp2, plan.tp3];
    const r = scorePlan({
      check: plan.check,
      px,
      entry: plan.entry,
      stop: plan.stop,
      tp1: plan.tp1,
      strategy: meetsStrategy(
        seen,
        seen.length - 1,
        choose(readMarket({ rows: seen })).key,
        { mc: s.mc, createdAt: p.createdAt, step: 60 },
      ),
      crowd: crowdCheck({ pool: p, desc: "", flow: null }).list,
    });
    const entry = rows[i].open;
    if (!r.verdict || entry <= plan.stop || entry >= plan.tp3) continue;
    const t = outcome(
      rows,
      i,
      entry,
      tps.map((v) => Math.max(v, entry)),
      plan.stop,
    );
    free = t.end + 60;
    all.push({ ...t, ...r, pool });
  }
}
const pc = (v) => `${(v * 100).toFixed(1)}%`;
function say(name, list) {
  const n = list.length;
  if (!n) return console.log(`${name}: none`);
  const avg = list.reduce((a, t) => a + t.net, 0) / n;
  const by = new Map();
  for (const t of list) by.set(t.pool, (by.get(t.pool) || 0) + t.net - avg);
  const se = Math.sqrt([...by.values()].reduce((a, v) => a + v * v, 0)) / n;
  console.log(
    `${name}: ${n} trades on ${by.size} coins · won ${pc(list.filter((t) => t.net > 0).length / n)} · average ${pc(avg)} (± ${pc(1.96 * se)}) · target 1 reached ${pc(list.filter((t) => t.hit).length / n)}`,
  );
}
console.log(`costs ${cost}% a trade`);
say(
  "KEEP       ",
  all.filter((t) => t.verdict === "keep"),
);
say(
  "GET RID OF ",
  all.filter((t) => t.verdict === "drop"),
);
for (const [a, b] of [
  [0, 40],
  [40, 50],
  [50, 60],
  [60, 70],
  [70, 80],
  [80, 101],
])
  say(
    `${a}-${b - 1} points`,
    all.filter((t) => t.points >= a && t.points < b),
  );
