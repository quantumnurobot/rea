// 📋 What keeps the Terminal offer setting from buying, and what its rules
// earn, replayed on the recorded trades (branch pwe-recordings).
//   node tools/offer-test.mjs <folder with *.jsonl.gz> [first|second|all]
// The signal is read on closed one-minute candles, as in js/offer.js, and
// filled at the first trade ten seconds later. Exits: the plan's stop, then
// 💎 Hold the gain from target 1. Every sale is filled at the next trade. A
// trade still open when the recording ends is closed at the last price.
import fs from "node:fs";
import zlib from "node:zlib";
import { offerSignal } from "../js/offer.js";
import { PRIME } from "../js/primeswing.js";
import { addPrice, holdStop, minuteEntry } from "../js/holdgain.js";

const [dir, part = "all"] = process.argv.slice(2);
const COST = 0.03;
const CAP = 15; // the stop-loss setting, %
const HOLD = 4 * 3600;
const files = fs.readdirSync(dir).sort();
const half = Math.ceil(files.length / 2);
const use =
  { first: files.slice(0, half), second: files.slice(half) }[part] || files;

// pool -> its trades [time, price, usd], hours that follow each other joined.
const pools = new Map();
for (const f of use) {
  const coin = new Map();
  const text = zlib.gunzipSync(fs.readFileSync(`${dir}/${f}`)).toString();
  for (const l of text.split("\n")) {
    let o;
    try {
      o = JSON.parse(l);
    } catch {
      continue;
    }
    if (!Array.isArray(o)) {
      if ("coin" in o) coin.set(o.coin, o.pool);
      continue;
    }
    const pool = coin.get(o[0]);
    if (!pool) continue;
    if (!pools.has(pool)) pools.set(pool, []);
    pools.get(pool).push([o[1], o[2], o[3]]);
  }
}
const runs = []; // { pool, ticks, minutes }
for (const [pool, all] of pools) {
  all.sort((a, b) => a[0] - b[0]);
  let ticks = [];
  const end = () => {
    if (ticks.length > 60) {
      const minutes = [];
      for (const [t, px, usd] of ticks) addPrice(minutes, t, px, 60, 1e9, usd);
      if (minutes.length > 26) runs.push({ pool, ticks, minutes });
    }
    ticks = [];
  };
  for (const t of all) {
    if (ticks.length && t[0] - ticks.at(-1)[0] > 600) end();
    ticks.push(t);
  }
  end();
}

function trade(ticks, i, plan) {
  const entry = ticks[i][1];
  const k = entry / plan.entry;
  const tps = [plan.tp1, plan.tp2, plan.tp3].map((v) => v * k);
  const stop = plan.stop * k;
  let peak = entry;
  let j = i + 1;
  for (; j < ticks.length - 1; j++) {
    const [t, px] = ticks[j];
    peak = Math.max(peak, px);
    if (px <= Math.max(stop, holdStop({ entry, peak, tps }))) {
      j++; // sold at the trade after it
      break;
    }
    if (t - ticks[i][0] > HOLD) break;
  }
  const last = ticks[Math.min(j, ticks.length - 1)];
  const px = last[1] > entry * 50 || last[1] < entry * 0.02 ? 0 : last[1];
  return { net: px / entry - 1 - COST, end: last[0] };
}

const GATES = { shade: 0, emas: true, poc: true };
// every: minutes between two looks at the same coin.
const ARMS = {
  "as it was, every minute": { every: 1, opts: { prime: null, fresh: 1 } },
  "as it was, every 3 minutes": { every: 3, opts: { prime: null, fresh: 1 } },
  "+ setups up to 3 candles old": {
    every: 3,
    opts: { prime: null, fresh: 3 },
  },
  "+ Prime Swing Pro": { every: 3, opts: { prime: PRIME, fresh: 3 } },
  "+ no EMA and POC rule": {
    every: 3,
    opts: { prime: PRIME, fresh: 3 },
    gates: { shade: 0, emas: false, poc: false },
  },
};
console.log(
  `${part}: ${new Set(runs.map((r) => r.pool)).size} coins, ${Math.round(runs.reduce((a, r) => a + r.minutes.length, 0) / 60)} hours of one-minute candles`,
);
for (const [name, { every, opts, gates = GATES }] of Object.entries(ARMS)) {
  const why = {};
  const list = [];
  for (const { pool, ticks, minutes } of runs) {
    let free = 0;
    let at = 0;
    for (let i = 25; i < minutes.length - 1; i += every) {
      const now = minutes[i].time + 60;
      if (now < free) continue;
      const closed = minutes.slice(Math.max(0, i - 299), i + 1);
      const s = offerSignal(closed, {
        now: now * 1000,
        capPct: CAP,
        costPct: COST * 100,
        ...opts,
      });
      const no = s.buy ? minuteEntry(closed, gates) : s.why;
      const key = (no || "buy").replace(/\+\d+%/, "+x%");
      why[key] = (why[key] || 0) + 1;
      if (no) continue;
      while (at < ticks.length && ticks[at][0] < now + 10) at++;
      if (at >= ticks.length - 1) break;
      const t = trade(ticks, at, s.plan);
      free = t.end + 60;
      list.push({ ...t, pool, by: s.why });
    }
  }
  const n = list.length;
  const avg = list.reduce((a, t) => a + t.net, 0) / n;
  const by = new Map();
  for (const t of list) by.set(t.pool, (by.get(t.pool) || 0) + t.net - avg);
  const se = Math.sqrt([...by.values()].reduce((a, v) => a + v * v, 0)) / n;
  const pc = (v) => `${(v * 100).toFixed(1)}%`;
  console.log(
    `\n${name}: ${n} trades on ${by.size} coins · won ${pc(list.filter((t) => t.net > 0).length / n)} · average ${pc(avg)} (± ${pc(1.96 * se)})`,
  );
  const kinds = Map.groupBy(list, (t) => t.by);
  for (const [k, l] of kinds)
    console.log(
      `  ${k}: ${l.length}, average ${pc(l.reduce((a, t) => a + t.net, 0) / l.length)}`,
    );
  const looks = Object.values(why).reduce((a, v) => a + v, 0);
  for (const [k, v] of Object.entries(why).sort((a, b) => b[1] - a[1]))
    console.log(`  ${pc(v / looks).padStart(6)} ${k}`);
}
