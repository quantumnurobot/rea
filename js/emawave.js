// 🌊 EMA waves (Eugenius, 2026-12-28: "when coin goes above the EMA and closes
// I want you to insert wave 0 line and buy it and sell it after it reaches to
// wave 1 and close the trade, then wait for the retracement on the wave 2 and
// buy it when it closes at the end of wave 2, buy it on wave 3 and close it
// when it reaches end of wave 3, then look for next coin possibilities").
//
//   wave 0  a candle closes above both the EMA 34 and the EMA 89 (same day:
//           "buy when coin goes across the EMA 34 and 89") and the one before
//           it didn't: the line goes on that close, and that is the first buy.
//           A coin that climbs from its first second never closes under them,
//           so its wave 0 is the first candle with enough history to tell
//   wave 1  the climb from there. Nobody can know a top in advance, so its end
//           is read off the candles: at least `push` % up, then a red candle
//           that closes under the low of the candle before it. Sell it all
//   wave 2  the pullback: at least `back` of wave 1. It ends on a green candle
//           that closes over the high of the candle before it. Second buy
//   wave 3  aims at `ext` x wave 1 from the wave 2 low. Sell it all there, or
//           on the same red-candle turn once price has passed the wave 1 top
//
// The count is off, and the next coin's turn comes, when price falls to the
// stop, falls back to wave 0 in wave 2, or a wave takes longer than `maxMin`. A
// reading of past candles, not a forecast. Pure functions, unit tested.

import { emaSeries } from "./scalpi.js?v=885f06f0";

export const EMA_WAVE = {
  lens: [34, 89], // the two EMA lines on the chart
  push: 8, // % wave 1 has to climb before a turn can end it
  back: 0.382, // his pullback (2026-12-25: 38.2% or 50%)
  ext: 1.618,
  stopPct: 20, // under each buy; main.js passes the terminal's own stop-loss
  maxMin: 15, // his longest wave (2026-12-25)
  minRows: 12,
};

export const WHY = "Auto practice buy on 🌊 EMA wave";
export const mayBuy = (why) =>
  !String(why).startsWith("Auto") || String(why).startsWith(WHY);

const STOPPED = "🌊 EMA wave: stop-loss";
const pct = (a, b) => (a / b - 1) * 100;

// Is candle i the first one to close above both EMAs?
function firstAbove(rows, cfg) {
  const closes = rows.map((r) => r.close);
  const emas = cfg.lens.map((len) => emaSeries(closes, len));
  const above = (i) => i >= cfg.minRows - 1 && emas.every((e) => closes[i] > e[i]);
  return (i) => above(i) && !above(i - 1);
}
function start(r, cfg) {
  const w0 = r.close;
  return {
    phase: "w1",
    w0: { time: r.time, price: w0 },
    top: { time: r.time, price: w0 },
    w1: null, // set when wave 1 ends
    w2: null, // set when wave 2 ends
    target: null, // where wave 3 should end
    stop: w0 * (1 - cfg.stopPct / 100),
    since: r.time, // when this wave began
    seen: r.time, // last candle read
  };
}
// Wave 0 on the last of these closed candles, or null.
export function crossUp(rows, cfg = EMA_WAVE) {
  const n = rows.length - 1;
  return n >= 0 && firstAbove(rows, cfg)(n) ? start(rows[n], cfg) : null;
}

// A coin you open when its wave 0 has passed: the count from that candle on.
// `idle` says nothing was bought in wave 1. Price still within `push` % of wave
// 0 can be bought late; further up, the plan waits for the end of wave 2.
// -> the run in wave 1 or 2, or null when there is nothing left to wait for
export function catchUp(rows, cfg = EMA_WAVE) {
  const run = count(rows, cfg);
  return run && ["w1", "w2"].includes(run.phase) ? { ...run, idle: true, missed: true } : null;
}
// The whole count on these candles, whatever wave it is in now.
function count(rows, cfg) {
  const first = firstAbove(rows, cfg);
  let run = null;
  rows.forEach((r, i) => {
    if (first(i)) run = start(r, cfg); // a new cross is a new wave 0
    else if (run) run = step(run, rows[i - 1], r, cfg).run;
  });
  return run;
}
// Does the plan buy on the last of these closed candles? (🚫 FAKE marks)
export function buyRule(rows, cfg = EMA_WAVE) {
  const px = rows.at(-1).close;
  if (!stillAbove(rows, px, cfg))
    return { buy: false, title: `not above the EMA ${cfg.lens.join(" and ")}` };
  const run = count(rows, cfg);
  if (run?.phase === "w3" && run.since === rows.at(-1).time)
    return { buy: true, title: "end of wave 2" };
  if (run && nearWave0(run, px, cfg)) return { buy: true, title: "wave 0" };
  return {
    buy: false,
    title:
      run?.phase === "w1"
        ? "too far above wave 0"
        : run?.phase === "w2"
          ? "wave 2 not finished"
          : "no wave 0 or wave 2 buy here",
  };
}
export const nearWave0 = (run, px, cfg = EMA_WAVE) =>
  run.phase === "w1" && pct(px, run.w0.price) <= cfg.push;
// Still above both EMAs, on the last closed candle and at the live price? A
// coin that crossed and fell back under them is no buy.
export const stillAbove = (rows, px, cfg = EMA_WAVE) =>
  emasNow(rows, cfg).every((e) => rows.at(-1).close > e && px > e);
export function emasNow(rows, cfg = EMA_WAVE) {
  const closes = rows.map((r) => r.close);
  return cfg.lens.map((len) => emaSeries(closes, len).at(-1));
}
// Does the plan hold the coin now?
export const holding = (run) => ["w1", "w3"].includes(run.phase) && !run.idle;

const over = (run, why) => ({ ...run, phase: "done", why });

// One more closed candle. -> { run, act: "" | "buy" | "sell", why }
export function step(run, prev, r, cfg = EMA_WAVE) {
  const is = (next, act = "", why = "") => ({
    run: { ...next, seen: r.time },
    act,
    why,
  });
  if (run.phase === "done") return is(run);
  const held = run.phase !== "w2";
  if (r.close <= run.stop) {
    const why = held ? STOPPED : "price fell under wave 0, so there is no wave 3";
    return is(over(run, why), held ? "sell" : "", why);
  }
  const top =
    r.high > run.top.price ? { time: r.time, price: r.high } : run.top;
  const turnDown = r.close <= r.open && r.close < prev.low;
  const late = r.time - run.since > cfg.maxMin * 60;

  if (run.phase === "w1") {
    if (pct(top.price, run.w0.price) >= cfg.push && turnDown) {
      const why = `🌊 End of wave 1 (top +${pct(top.price, run.w0.price).toFixed(1)}% over wave 0)`;
      return is(
        {
          ...run,
          phase: "w2",
          top,
          w1: top,
          low: { time: r.time, price: r.low },
          stop: run.w0.price,
          since: r.time,
        },
        "sell",
        why,
      );
    }
    if (late) {
      const why = `🌊 EMA wave: no end of wave 1 in ${cfg.maxMin} minutes`;
      return is(over({ ...run, top }, why), "sell", why);
    }
    return is({ ...run, top });
  }

  if (run.phase === "w2") {
    // Higher than the wave 1 top before a pullback: wave 1 wasn't over yet.
    if (top !== run.top)
      return is({
        ...run,
        top,
        w1: top,
        low: { time: r.time, price: r.close },
      });
    const low =
      r.low < run.low.price ? { time: r.time, price: r.low } : run.low;
    const height = run.w1.price - run.w0.price;
    const deep = low.price <= run.w1.price - cfg.back * height;
    if (deep && r.close >= r.open && r.close > prev.high) {
      return is(
        {
          ...run,
          phase: "w3",
          idle: false,
          low,
          w2: low,
          target: low.price + cfg.ext * height,
          stop: r.close * (1 - cfg.stopPct / 100),
          since: r.time,
        },
        "buy",
        "end of wave 2",
      );
    }
    if (late)
      return is(
        over({ ...run, low }, `no end of wave 2 in ${cfg.maxMin} minutes`),
      );
    return is({ ...run, low });
  }

  // Wave 3
  if (r.high >= run.target) {
    const why = "🌊 End of wave 3: target reached";
    return is(over({ ...run, top }, why), "sell", why);
  }
  if (top.price > run.w1.price && turnDown) {
    const why = "🌊 End of wave 3: turned down over the wave 1 top";
    return is(over({ ...run, top }, why), "sell", why);
  }
  if (late) {
    const why = `🌊 EMA wave: no end of wave 3 in ${cfg.maxMin} minutes`;
    return is(over({ ...run, top }, why), "sell", why);
  }
  return is({ ...run, top });
}

// The live price between two candle closes: the wave 3 target and the stop
// don't wait for the close. -> why to sell now, or ""
export function liveExit(run, px) {
  if (!(px > 0) || !["w1", "w3"].includes(run?.phase)) return "";
  if (run.phase === "w3" && px >= run.target)
    return "🌊 End of wave 3: target reached";
  return px <= run.stop ? STOPPED : "";
}

// No trade for a while makes no candle, so the clock ends a wave too.
export const timeUp = (run, nowSec, cfg = EMA_WAVE) =>
  ["w1", "w2", "w3"].includes(run?.phase) &&
  nowSec - run.since > (cfg.maxMin + 1) * 60
    ? `🌊 EMA wave: no end of wave ${run.phase[1]} in ${cfg.maxMin} minutes`
    : "";

// The levels of a run for the chart: number, time, price, and its line's name.
export function levels(run) {
  if (!run) return [];
  const out = [
    { n: 0, ...run.w0, low: true, text: `🌊 Wave 0${run.missed ? "" : " · buy"}` },
  ];
  if (run.w1)
    out.push({
      n: 1,
      ...run.w1,
      low: false,
      text: `🌊 Wave 1${run.missed ? "" : " · sold"}`,
    });
  if (run.w2)
    out.push({ n: 2, ...run.w2, low: true, text: "🌊 Wave 2 · buy again" });
  if (run.target)
    out.push({ n: 3, price: run.target, text: "🎯 Wave 3 target · sell" });
  return out;
}

export const phaseText = (run) =>
  ({
    w1: run?.idle
      ? "wave 1 is already far up, so it buys at the end of wave 2"
      : "in wave 1, sells at its end",
    w2: run?.idle
      ? "wave 1 is over, waiting for the end of wave 2 to buy"
      : "wave 1 sold, waiting for the end of wave 2",
    w3: "in wave 3, sells at its end",
  })[run?.phase] || "looking for a close above the EMA 34 and 89";
