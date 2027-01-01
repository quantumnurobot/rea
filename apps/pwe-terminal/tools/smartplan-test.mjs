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
import { setups } from "../js/offer.js";
import { aboveEmas, abovePoc, greenAt } from "../js/holdgain.js";
import { entryCheck, smartPlan } from "../js/smartplan.js";
import {
  extendedTarget,
  looserTrail,
  risingWell,
  targetLock,
} from "../js/guardrail.js";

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

// tps, stop: prices. sell: take profit at the targets.
// guard: js/guardrail.js, { tp4, loose } to try its two parts alone.
function trade(rows, i, { tps, stop, sell, low0, guard = {} }) {
  const entry = rows[i + 1].open;
  const tp4 = guard.tp4 ? extendedTarget(entry, tps) : null;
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
    const strong =
      (guard.tp4 || guard.loose) &&
      risingWell(rows.slice(Math.max(0, k - 30), k));
    let wave = waveEnd();
    if (guard.loose && strong)
      wave = looserTrail({ level: wave, peak, floor: hard });
    const level = Math.max(hard, wave);
    if (r.low <= level) {
      const f = Math.min(k === i + 1 ? entry : r.open, level);
      out(f - 0.25 * (f - r.low));
      break;
    }
    while (sell && hit < 3 && r.high >= tps[hit]) {
      const part = hit === 2 && tp4 && strong ? left / 2 : SHARES[hit];
      got += (part * Math.max(r.open, tps[hit])) / entry;
      left -= part;
      hit++;
      hard = Math.max(hard, entry * (1 + COST));
      if (guard.tp4 || guard.loose)
        hard = Math.max(
          hard,
          targetLock({ entry, tps, hit, evenUp: 1 + COST }),
        );
    }
    if (tp4 && hit >= 3 && left > 1e-9 && r.high >= tp4)
      out(Math.max(r.open, tp4));
    peak = Math.max(peak, r.high);
    let closing = waveEnd();
    if (guard.loose && risingWell(rows.slice(Math.max(0, k - 29), k + 1)))
      closing = looserTrail({ level: closing, peak, floor: hard });
    if (left > 1e-9 && r.close <= closing) out(r.close);
  }
  if (left > 1e-9) out(px);
  // How far price got before the plan's own stop, whatever the exits did.
  const goals = [...tps, extendedTarget(entry, tps) ?? Infinity];
  let reach = 0;
  for (let k = i + 1; k < rows.length && rows[k].time - from <= HOLD; k++) {
    if (rows[k].low <= stop) break;
    while (reach < 4 && rows[k].high >= goals[reach]) reach++;
  }
  return { net: got - 1 - COST, reach, end };
}

const before = [];
const after = [];
const GUARDS = {
  tp4: { tp4: true },
  loose: { loose: true },
  both: { tp4: true, loose: true },
};
const guarded = Object.fromEntries(Object.keys(GUARDS).map((k) => [k, []]));
// The same buys, only where the entry rules say yes too.
const ENTRY = {
  "green candle": (c) => greenAt(c, 1),
  "above EMA 20/50": (c) => aboveEmas([...c, c.at(-1)]),
  "above the POC": (c) => abovePoc([...c, c.at(-1)]),
  "all three": (c) =>
    Object.values(ENTRY)
      .slice(0, 3)
      .every((f) => f(c)),
};
const entered = Object.fromEntries(Object.keys(ENTRY).map((k) => [k, []]));
let coins = 0;
for (const f of fs.readdirSync(dir)) {
  const pool = path.basename(f, ".json");
  if (!(first[pool] > 0)) continue;
  const rows = read(path.join(dir, f));
  if (rows.length < 40) continue;
  coins++;
  const free = [0, 0];
  const next = {};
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
      for (const [k, ok] of Object.entries(ENTRY)) {
        if (now < (next[k] || 0) || !ok(seen)) continue;
        const { tp1, tp2, tp3, stop } = plan;
        const t = trade(rows, i, {
          tps: [tp1, tp2, tp3],
          stop,
          sell: true,
          low0,
        });
        next[k] = t.end + 60;
        entered[k].push({ ...t, pool });
      }
    if (check.ok && check.known && plan?.check.ok && now >= free[1]) {
      const own = {
        tps: [plan.tp1, plan.tp2, plan.tp3],
        stop: plan.stop,
        sell: true,
      };
      // The guard rail holds the very same buys, so only the exits differ.
      for (const [k, guard] of Object.entries(GUARDS))
        guarded[k].push({ ...trade(rows, i, { ...own, low0, guard }), pool });
      put(after, 1, own);
    }
  }
}

const pc = (v) => `${(v * 100).toFixed(1)}%`;
function say(name, list) {
  const n = list.length;
  const avg = list.reduce((a, t) => a + t.net, 0) / n;
  const by = new Map();
  for (const t of list) by.set(t.pool, (by.get(t.pool) || 0) + t.net - avg);
  const se = Math.sqrt([...by.values()].reduce((a, v) => a + v * v, 0)) / n;
  const reach = [1, 2, 3, 4].map((k) =>
    pc(list.filter((t) => t.reach >= k).length / n),
  );
  console.log(
    `${name}: ${n} trades on ${by.size} coins · won ${pc(list.filter((t) => t.net > 0).length / n)} · average ${pc(avg)} (± ${pc(1.96 * se)}) · targets 1/2/3/4 reached before the stop ${reach.join(" / ")}`,
  );
}
console.log(`${coins} coins, costs ${cost}% a trade`);
say("before", before);
say("after ", after);
for (const [k, list] of Object.entries(entered)) say(`after, ${k}`, list);
for (const [k, list] of Object.entries(guarded)) {
  say(`guard rail (${k})`, list);
  const diff = list.map((t, i) => t.net - after[i].net);
  const by = new Map();
  list.forEach((t, i) => by.set(t.pool, (by.get(t.pool) || 0) + diff[i]));
  const mean = diff.reduce((a, d) => a + d, 0) / diff.length;
  const per = [...by].map(
    ([pool, d]) => d - mean * list.filter((t) => t.pool === pool).length,
  );
  const se = Math.sqrt(per.reduce((a, v) => a + v * v, 0)) / diff.length;
  console.log(
    `  same buys, difference ${(mean * 100).toFixed(2)}% a trade (± ${(196 * se).toFixed(2)}%) · changed ${diff.filter((d) => Math.abs(d) > 1e-9).length}`,
  );
}
