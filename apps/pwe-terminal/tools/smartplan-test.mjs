// 🎯 Replays js/smartplan.js on recorded one-minute candles of real coins,
// against buying on the same strategy signals with the strategies' own levels.
//   node tools/smartplan-test.mjs <candles folder> <first.json> [cost % 3]
// candles folder: one <pool>.json per coin, [[time, o, h, l, c, volume], …] as
//   GeckoTerminal gives them. first.json: { pool: unix seconds it was first
//   seen }: nothing before that counts, so no coin is picked with hindsight.
// Rules of the replay: the signal is read on a closed candle and filled at the
// next one's open, the stop is checked before the targets inside a candle and
// fills a quarter of the way to the candle's low, and a price that jumps 10x
// or falls 90% in a minute is a liquidity pull: the trade is lost.
import fs from "node:fs";
import path from "node:path";
import { choose, readMarket } from "../js/autostrat.js";
import { SHARES, guidePlan } from "../js/planorder.js";
import { hummingbird } from "../js/strategy.js";
import { detect } from "../js/signals.js";
import * as strat from "../js/strategies.js";
import { entryCheck, smartPlan } from "../js/smartplan.js";

const [dir, firstFile, cost = 3] = process.argv.slice(2);
const COST = Number(cost) / 100;
const CAP = 15; // the stop-loss setting, %
const HOLD = 4 * 3600;
const first = JSON.parse(fs.readFileSync(firstFile, "utf8"));

function read(file) {
  const rows = [
    ...new Map(
      JSON.parse(fs.readFileSync(file, "utf8")).map((r) => [r[0], r]),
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
  for (let k = 1; k < rows.length; k++) {
    const p = rows[k - 1].close;
    if (rows[k].high <= 10 * p && rows[k].low >= 0.1 * p) continue;
    const q = p * 0.05;
    const time = rows[k].time;
    rows.length = k;
    rows.push({ time, open: q, high: q, low: q, close: q, volume: 0 });
  }
  return rows;
}

// The strategy setups Auto could buy on this candle, as [key, plan].
function setups(rows) {
  const last = detect(rows).at(-1)?.signal?.time;
  return [
    ["elliott", strat.elliottWave({ rows })],
    ["elliott", strat.elliottWave({ rows, mode: "w1" })],
    ["breakout", strat.atrBreakout({ rows })],
    ["pattern", strat.patternStrategy({ rows })],
    last >= rows.at(-1).time - 120 && [
      "hummingbird",
      hummingbird({ rows, setups: detect(rows) }),
    ],
  ].filter((x) => x && x[1].buy && x[1].plan);
}

// tps, stop: prices. sell: take profit at the targets.
function trade(rows, i, { tps, stop, sell, low0 }) {
  const entry = rows[i + 1].open;
  const from = rows[i + 1].time;
  let left = 1;
  let got = 0;
  let hit = 0;
  let peak = entry;
  let hard = stop;
  let px = entry;
  let end = from;
  const waveEnd = () =>
    peak >= entry * 1.05 ? peak - 0.236 * (peak - Math.min(low0, entry)) : 0;
  const out = (price) => {
    got += (left * price) / entry;
    left = 0;
  };
  for (let k = i + 1; k < rows.length && left > 1e-9; k++) {
    const r = rows[k];
    if (r.time - from > HOLD) break;
    end = r.time;
    px = r.close;
    const level = Math.max(hard, waveEnd());
    if (r.low <= level) {
      const f = Math.min(k === i + 1 ? entry : r.open, level);
      out(f - 0.25 * (f - r.low));
      break;
    }
    while (sell && hit < 3 && r.high >= tps[hit]) {
      got += (SHARES[hit] * Math.max(r.open, tps[hit])) / entry;
      left -= SHARES[hit++];
      hard = Math.max(hard, entry * (1 + COST));
    }
    peak = Math.max(peak, r.high);
    if (left > 1e-9 && r.close <= waveEnd()) out(r.close);
  }
  if (left > 1e-9) out(px);
  // How far price got before the plan's own stop, whatever the exits did.
  let reach = 0;
  for (let k = i + 1; k < rows.length && rows[k].time - from <= HOLD; k++) {
    if (rows[k].low <= stop) break;
    while (reach < 3 && rows[k].high >= tps[reach]) reach++;
  }
  return { net: got - 1 - COST, reach, end };
}

const before = [];
const after = [];
let coins = 0;
for (const f of fs.readdirSync(dir)) {
  const pool = path.basename(f, ".json");
  if (!(first[pool] > 0)) continue;
  const rows = read(path.join(dir, f));
  if (rows.length < 40) continue;
  coins++;
  const free = [0, 0];
  for (let i = 25; i < rows.length - 1; i++) {
    const now = rows[i].time;
    if (now < first[pool] || rows[i + 1].time - now > 180) continue;
    const hour = rows
      .slice(Math.max(0, i - 60), i + 1)
      .filter((r) => now - r.time < 3600);
    if (hour.reduce((a, r) => a + r.volume, 0) < 5000) continue;
    const seen = rows.slice(Math.max(0, i - 119), i + 1);
    const found = setups(seen);
    if (!found.length) continue;
    const entry = rows[i + 1].open;
    const low0 = Math.min(...seen.slice(-30).map((r) => r.low));
    const put = (list, k, plan) => {
      if (now < free[k]) return;
      const t = trade(rows, i, { ...plan, low0 });
      free[k] = t.end + 60;
      list.push({ ...t, pool });
    };
    const key = choose(readMarket({ rows: seen })).key;
    const p = (found.find(([k]) => k === key) || found[0])[1].plan;
    const fits = p.tp1 > entry && p.stop > 0 && p.stop < entry;
    const g = fits ? null : guidePlan(seen, { price: entry, capPct: CAP });
    put(before, 0, {
      tps: fits
        ? [p.tp1, p.tp2, p.tp3]
        : g?.check.ok
          ? [g.tp1, g.tp2, g.tp3]
          : [1.15, 1.3, 1.45].map((v) => v * entry),
      stop: Math.max(entry * (1 - CAP / 100), fits ? p.stop : (g?.stop ?? 0)),
      sell: false, // held by 🚨 Rug-only
    });
    const plan = smartPlan({
      entry,
      minutes: seen,
      capPct: CAP,
      costPct: COST * 100,
    });
    const check = entryCheck(seen);
    if (check.ok && check.known && plan?.check.ok)
      put(after, 1, {
        tps: [plan.tp1, plan.tp2, plan.tp3],
        stop: plan.stop,
        sell: true,
      });
  }
}

const pc = (v) => `${(v * 100).toFixed(1)}%`;
function say(name, list) {
  const n = list.length;
  const avg = list.reduce((a, t) => a + t.net, 0) / n;
  const by = new Map();
  for (const t of list) by.set(t.pool, (by.get(t.pool) || 0) + t.net - avg);
  const se = Math.sqrt([...by.values()].reduce((a, v) => a + v * v, 0)) / n;
  const reach = [1, 2, 3].map((k) =>
    pc(list.filter((t) => t.reach >= k).length / n),
  );
  console.log(
    `${name}: ${n} trades on ${by.size} coins · won ${pc(list.filter((t) => t.net > 0).length / n)} · average ${pc(avg)} (± ${pc(1.96 * se)}) · targets 1/2/3 reached before the stop ${reach.join(" / ")}`,
  );
}
console.log(`${coins} coins, costs ${cost}% a trade`);
say("before", before);
say("after ", after);
