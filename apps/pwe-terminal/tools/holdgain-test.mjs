// 💎 Today's part sales against holding (js/holdgain.js), on prices recorded
// from real trades and on the simulator's made-up coins.
// node tools/holdgain-test.mjs rec <folder with *.jsonl.gz> [first|second|all]
// node tools/holdgain-test.mjs sim [sessions 40]
import fs from "node:fs";
import zlib from "node:zlib";
import { AGENT_DEFAULTS, decideExit, snipeTargets } from "../js/agents.js";
import { extendedTarget, risingWell, targetLock } from "../js/guardrail.js";
import { candleUp, momentumSeries, shadeLevel } from "../js/shades.js";
import {
  GIVE,
  addPrice,
  holdStop,
  mediumGreen,
  mediumRed,
} from "../js/holdgain.js";

const COST = 0.03;
const STEP = 1; // seconds between two simulator prices
const RUG = 0.02; // 98% down, or a freak price: worth 2%

// ticks: [seconds, price] after the buy at ticks[0]. A sale is filled at the
// next tick, so a fall between two ticks is paid for.
function play(ticks, arm, pre = []) {
  const [t0, entry] = ticks[0];
  const tps = snipeTargets(entry, AGENT_DEFAULTS);
  const tp4 = extendedTarget(entry, tps);
  const { parts, give, color, medium, bar = 5 } = arm;
  const s = { entry, tps, tp4, peak: entry, evenUp: 1 };
  let left = 1;
  let got = 0;
  let hit = 0;
  let peakPct = 0;
  let rows = pre.map((r) => ({ ...r }));
  let seen = 0; // last candle the color rule has read
  let why = "end";
  const at = (i) => {
    const p = ticks[Math.min(i + 1, ticks.length - 1)][1];
    return p > entry * 50 || p < entry * RUG ? entry * RUG : p;
  };
  let i = 1;
  for (; i < ticks.length; i++) {
    const [t, px] = ticks[i];
    if (px > entry * 50 || px < entry * RUG) {
      why = "rug";
      break;
    }
    s.peak = Math.max(s.peak, px);
    rows = addPrice(rows, t, px, bar, 60);
    const goal = [...tps, tp4];
    if (give) {
      const c = arm.warn ? rows.slice(0, -1) : [];
      const pale =
        c.length > 7 &&
        shadeLevel(candleUp(c, c.length - 1), momentumSeries(c).at(-1)) <=
          (candleUp(c, c.length - 1) ? 0 : 2);
      if (px <= holdStop(s, pale ? give.map((g) => g * arm.warn) : give))
        why = "trail";
      else if (color && s.peak >= tps[color - 1]) {
        const closed = rows.slice(0, -1);
        const last = closed.at(-1)?.time;
        if (last > seen && whiteUpThenRed(closed)) why = "color";
        seen = last ?? seen;
      }
      if (why === "end" && medium !== undefined) {
        const closed = rows.slice(0, -1);
        const last = closed.at(-1)?.time;
        if (last > seen && last >= t0 && mediumRed(closed))
          if (!medium || s.peak >= tps[medium - 1]) why = "medium";
        seen = last ?? seen;
      }
      if (why !== "end") break;
      while (parts && hit < 3 && px >= goal[hit]) {
        got += (left * parts[hit] * at(i)) / entry;
        left -= left * parts[hit];
        hit++;
      }
    } else {
      while (hit < 4 && px >= goal[hit]) {
        const run = hit === 2 && risingWell(rows.slice(0, -1));
        const share = [0.5, 0.5, run ? 0.5 : 1, 1][hit];
        got += (left * share * at(i)) / entry;
        left -= left * share;
        hit++;
      }
      if (left < 1e-9) {
        why = "targets";
        break;
      }
      if (hit && px <= targetLock({ entry, tps, hit })) {
        why = "lock";
        break;
      }
    }
    const d = decideExit({ costEth: entry, peakPct, openedAt: t0 }, px, t, {
      ...AGENT_DEFAULTS,
      takeProfitPct: Infinity,
      ...(give && s.peak >= tps[0] ? { drawdownArmPct: 0 } : {}),
      ...(arm.hold ? { maxHoldSec: arm.hold } : {}),
    });
    peakPct = d.peakPct;
    if (d.exit) {
      why = d.reason.split(" ")[0];
      break;
    }
  }
  if (left > 0 && i < ticks.length) got += (left * at(i)) / entry;
  else if (left > 0) got += (left * at(ticks.length - 1)) / entry;
  return { net: got - 1 - COST, why, peak: s.peak / entry, sold: got };
}

const tight = [0.3, 0.2, 0.12, 0.08];
const wide = [0.5, 0.4, 0.3, 0.2];
const ARMS = {
  "today (50/25/25 at targets)": {},
  "hold, trail only": { give: GIVE },
  "white-red after TP1": { give: GIVE, color: 1 },
  "red 4/7 after TP1": { give: GIVE, medium: 1 },
  "  + white tightens x0.6": { give: GIVE, medium: 1, warn: 0.6 },
  "  2 s candles": { give: GIVE, medium: 1, bar: 2 },
  "red 4/7 any time": { give: GIVE, medium: 0 },
  "  2 s candles.": { give: GIVE, medium: 0, bar: 2 },
};

// The buy: at once, and after the first closed green candle of 4/7 or deeper.
function entries(coin, ticks, barS = 5, extra = {}) {
  const out = [{ coin, ticks, how: "at once", ...extra }];
  const rows = [];
  for (let i = 0; i < ticks.length && ticks[i][0] - ticks[0][0] < 300; i++) {
    const n = rows.length;
    addPrice(rows, ticks[i][0], ticks[i][1], barS, 1e9);
    if (rows.length === n || n < 3) continue;
    const c = rows.slice(0, -1);
    if (mediumGreen(c)) {
      if (i + 21 < ticks.length)
        out.push({
          coin,
          ticks: ticks.slice(i + 1),
          how: "green 4/7",
          pre: c.slice(-12).map((r) => ({ ...r })),
          ...extra,
        });
      break;
    }
  }
  return out;
}
// The first try: a white up candle, then a red one of 2/7 or deeper.
function whiteUpThenRed(c) {
  const n = c.length;
  if (n < 8) return false;
  const m = momentumSeries(c);
  const lvl = (k) => shadeLevel(candleUp(c, k), m[k]);
  if (candleUp(c, n - 1) || lvl(n - 1) < 1) return false;
  for (let k = n - 5; k < n - 1; k++)
    if (candleUp(c, k) && lvl(k) === 0) return true;
  return false;
}

function report(all) {
  for (const how of ["at once", "green 4/7"]) {
    console.log(`Bought ${how}:`);
    table(all.filter((b) => b.how === how));
  }
}
function table(buys) {
  const coins = [...new Set(buys.map((b) => b.coin))];
  console.log(`${buys.length} buys, ${coins.length} coins`);
  const base = buys.map(
    (b) => play(b.ticks, ARMS[Object.keys(ARMS)[0]], b.pre).net,
  );
  for (const [name, arm] of Object.entries(ARMS)) {
    const x = buys.map((b) => play(b.ticks, arm, b.pre));
    const mean = (v) => v.reduce((a, c) => a + c, 0) / v.length;
    const se = (v) => {
      const m = mean(v);
      const by = new Map();
      v.forEach((c, j) =>
        by.set(buys[j].coin, (by.get(buys[j].coin) || 0) + c - m),
      );
      return (
        Math.sqrt([...by.values()].reduce((a, c) => a + c * c, 0)) / v.length
      );
    };
    const net = x.map((r) => r.net);
    const diff = net.map((n, j) => n - base[j]);
    const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`;
    const why = {};
    x.forEach((r) => (why[r.why] = (why[r.why] || 0) + 1));
    console.log(
      name.padEnd(36),
      `won ${pct(mean(net.map((n) => +(n > 0))), 0)}`,
      `avg ${pct(mean(net))} ±${pct(1.96 * se(net))}`,
      `vs today ${pct(mean(diff))} ±${pct(1.96 * se(diff))}`,
      JSON.stringify(why),
    );
  }
}

const [mode, a1, a2 = "all"] = process.argv.slice(2);
if (mode === "one") {
  const p = JSON.parse(fs.readFileSync(a1));
  const ticks = [];
  for (let i = 1; i < p.length; i += STEP) ticks.push([i, p[i]]);
  for (const [name, arm] of Object.entries(ARMS)) {
    const r = play(ticks, arm);
    console.log(name.padEnd(36), `${(r.net * 100).toFixed(0)}%`, r.why);
  }
} else if (mode === "sim") {
  // Sessions with the owner's own settings (realistic, quick coins).
  const start = 1798572367;
  let now = start;
  Date.now = () => now * 1000;
  let saved = "";
  globalThis.localStorage = {
    getItem: (k) => (k === "pwe.sim" ? saved : null),
    setItem() {},
    removeItem() {},
  };
  const sim = await import("../js/sim.js");
  const buys = [];
  for (let k = 0; k < (Number(a1) || 3); k++) {
    saved = JSON.stringify({
      start,
      seed: 1000 + k,
      realistic: true,
      pwe: false,
      devAdds: true,
      only: false,
      quick: true,
      pace: "fast",
    });
    now = start;
    sim.restart();
    const pools = new Set();
    for (; now < start + 5400; now += 60)
      for (const c of await sim.newPools()) pools.add(c.pool);
    now = start + 7000;
    for (const pool of pools) {
      const line = sim.priceLine(pool);
      const p = line?.price || [];
      if (line?.start < start || p.length < 900) continue;
      const ticks = [];
      for (let i = 1; i < p.length; i += STEP) ticks.push([i, p[i]]);
      buys.push(...entries(`${k}${pool}`, ticks));
    }
  }
  report(buys);
} else {
  const files = fs.readdirSync(a1).sort();
  const half = Math.ceil(files.length / 2);
  const use = { first: files.slice(0, half), second: files.slice(half) }[a2];
  const buys = [];
  const sec = (v) => (typeof v === "number" ? v : Date.parse(v) / 1000);
  for (const f of use || files) {
    const m = new Map();
    for (const l of zlib
      .gunzipSync(fs.readFileSync(`${a1}/${f}`))
      .toString()
      .split("\n")) {
      let o;
      try {
        o = JSON.parse(l);
      } catch {
        continue;
      }
      if (Array.isArray(o)) m.get(o[0])?.t.push([o[1], o[2]]);
      else if ("coin" in o) m.set(o.coin, { ...o, t: [] });
    }
    for (const c of m.values()) {
      const age = (sec(c.at) - sec(c.born)) / 60;
      if (!(age <= 240) || c.t.length < 30) continue;
      c.t.sort((x, y) => x[0] - y[0]);
      const end = c.t.at(-1)[0];
      let next = c.t[0][0] + 20;
      for (let i = 0; i < c.t.length - 20; i++)
        if (c.t[i][0] >= next && end - c.t[i][0] >= 600) {
          buys.push(
            ...entries(c.pool, c.t.slice(i + 1), 5, { young: age <= 30 }),
          );
          next = c.t[i][0] + 600;
        }
    }
  }
  console.log("Coins up to 30 minutes old:");
  report(buys.filter((b) => b.young));
  console.log("Coins up to 4 hours old:");
  report(buys);
}
