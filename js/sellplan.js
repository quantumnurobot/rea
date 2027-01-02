// 💰 Sell plan demo: take-profit steps and a trailing stop for your own PWE
// coins, played on SIMULATED prices only. Nothing here can place an order: it
// has no wallet, no network call and no real price.
//
// It sells the way a creator can defend in public: only the coins they hold,
// in slices capped to a small part of the pool, with a pause between them, and
// it counts how far those sales push the price down for everyone else. It never
// touches the pool's liquidity, and the simulated coins contain no rug pulls.

import { demoPath } from "./sim.js?v=e363210a";

export const FEE = 0.013; // 0.3% pool + 1% bot fee, as in the simulator
export const STEP_S = 5; // seconds between two prices of a path

export const DEFAULT_PLAN = {
  tps: [
    { gain: 50, pct: 25 }, // up 50%: sell 25% of the holding
    { gain: 100, pct: 25 },
    { gain: 200, pct: 25 },
  ],
  trail: 20, // sell the rest 20% under the top …
  trailFrom: 50, // … once the coin has been up 50%
  stop: 0, // sell everything this % under the start (0 = off)
  slice: 5, // largest single sale, % of the coins in the pool
  gap: 6, // steps between two sales (30 seconds)
};

const num = (v, d, lo, hi) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d;
};
export function cleanPlan(p = {}) {
  let room = 100;
  const tps = (p.tps || DEFAULT_PLAN.tps)
    .map((t) => ({ gain: Number(t.gain), pct: Number(t.pct) }))
    .filter((t) => t.gain > 0 && t.pct > 0)
    .sort((a, b) => a.gain - b.gain)
    .slice(0, 5)
    .map((t) => {
      const pct = Math.min(t.pct, room);
      room -= pct;
      return { gain: Math.min(t.gain, 10_000), pct };
    })
    .filter((t) => t.pct > 0);
  const D = DEFAULT_PLAN;
  return {
    tps,
    trail: num(p.trail, D.trail, 1, 90),
    trailFrom: num(p.trailFrom, D.trailFrom, 0, 10_000),
    stop: num(p.stop, D.stop, 0, 95),
    slice: num(p.slice || 1, D.slice, 1, 10),
    gap: Math.round(num(p.gap, D.gap, 0, 720)),
  };
}

// prices: the market without your sales, one per step; the first is the launch.
// pool: { holding (coins you hold), liquidity (USD, both sides) }.
// plan.slice above 10 is only reachable from code, for the comparisons.
export function runPlan(prices, plan, { holding, liquidity }) {
  const start = prices[0];
  // The pool holds the same value on both sides; the price is their ratio, so
  // the coin side shrinks as the price climbs (constant product).
  const coins0 = liquidity / 2 / start;
  let push = 1; // how far your own sales have moved the price
  let left = holding;
  let due = 0; // coins the plan wants sold now
  let why = "";
  let next = 0;
  let peak = start;
  let stop = 0;
  let out = false;
  let last = -Infinity;
  let proceeds = 0;
  const sales = [];
  const track = [];
  prices.forEach((market, t) => {
    let px = market * push;
    peak = Math.max(peak, px);
    const top = (peak / start - 1) * 100;
    if (!out) {
      while (
        next < plan.tps.length &&
        px >= start * (1 + plan.tps[next].gain / 100)
      ) {
        due = Math.min(left, due + (holding * plan.tps[next].pct) / 100);
        next++;
        why = `TP${next}`;
      }
      if (top >= plan.trailFrom && plan.trail < 100)
        stop = Math.max(stop, peak * (1 - plan.trail / 100));
      const loss = plan.stop > 0 && px <= start * (1 - plan.stop / 100);
      if ((stop && px <= stop) || loss) {
        out = true;
        due = left;
        why = stop && px <= stop ? "Trailing stop" : "Stop loss";
      }
    }
    if (due > 1e-9 && left > 1e-9 && t - last >= plan.gap) {
      const inPool = coins0 * Math.sqrt(start / px);
      const tokens = Math.min(due, left, (inPool * plan.slice) / 100);
      const usd = ((px * inPool * tokens) / (inPool + tokens)) * (1 - FEE);
      push *= (inPool / (inPool + tokens)) ** 2;
      left -= tokens;
      due -= tokens;
      proceeds += usd;
      last = t;
      sales.push({ t, why, tokens, usd, px, poolShare: tokens / inPool });
      px = market * push;
    }
    track.push({ market, px, stop: out ? 0 : stop, left, proceeds });
  });
  // What the unsold coins would bring if sold into the pool at the end.
  const end = track.at(-1).px;
  const inPool = coins0 * Math.sqrt(start / end);
  const leftUsd = ((end * inPool * left) / (inPool + left)) * (1 - FEE);
  return {
    sales,
    track,
    left,
    leftUsd,
    proceeds,
    total: proceeds + leftUsd,
    pushed: (1 - push) * 100,
  };
}

// ---------- 🌊 wave plan (Eugenius, 2026-12-25) ----------
// Wave 0 to 1: the first rise, sold when it turns. Wave 1 to 2: wait for the
// price to give back 38.2% or 50% of that rise, then buy again. Wave 2 to 3:
// sell at 161.8% of wave 1 above the pullback low, or by the trailing stop when
// it turns earlier. A turn is only known after it happened, so the sale comes a
// little under the top, as it would for real.
export const DEFAULT_WAVE = {
  sell1: 50, // % of the holding sold at the end of wave 1
  back: 38.2, // pullback that places the buy: 38.2 or 50
  spend: 50, // % of the wave 1 money used for the buy
  ext: 1.618, // wave 3 target, times the height of wave 1
  turn: 10, // % under the top that ends wave 1
  first: 30, // % a rise needs to count as wave 1
  trail: 20, // trailing stop once wave 3 is over the wave 1 top
  slice: 5,
  gap: 6,
};
export function cleanWave(w = {}) {
  const D = DEFAULT_WAVE;
  return {
    sell1: num(w.sell1, D.sell1, 1, 100),
    back: Number(w.back) === 50 ? 50 : 38.2,
    spend: num(w.spend, D.spend, 0, 100),
    ext: num(w.ext, D.ext, 1, 5),
    turn: num(w.turn, D.turn, 2, 50),
    first: num(w.first, D.first, 5, 1000),
    trail: num(w.trail, D.trail, 1, 90),
    slice: num(w.slice || 1, D.slice, 1, 50),
    gap: Math.round(num(w.gap, D.gap, 0, 720)),
  };
}

// ⏱ Two speeds (Eugenius, 2026-12-25). Quick reads 2 to 5 second moves: a wave
// takes about 1 minute and is given up after 5. Long swing: waves of 1 to 5
// minutes, stretched to 15 at most. `first` and `turn` were set on the made-up
// coins so that their waves really last that long (a test checks it).
export const SPEEDS = {
  quick: {
    label: "⚡ Quick",
    note: "2 to 5 second moves · a wave takes about 1 minute, 5 at most",
    steps: [2, 3, 5],
    min: 0,
    usual: 60,
    max: 300,
    first: 5,
    turn: 2,
    trail: 5,
    pause: 10,
  },
  swing: {
    label: "🌊 Long swing",
    note: "waves of 1 to 5 minutes, stretched to 15 at most",
    steps: [5],
    min: 60,
    usual: 300,
    max: 900,
    first: 12,
    turn: 6,
    trail: 9,
    pause: 30,
  },
};
export function speedWave(key, { back = 38.2, step } = {}) {
  const s = SPEEDS[key] || SPEEDS.quick;
  const sec = s.steps.includes(Number(step)) ? Number(step) : s.steps[0];
  return {
    step: sec,
    w: {
      ...cleanWave({
        back,
        first: s.first,
        turn: s.turn,
        trail: s.trail,
        spend: 100,
        gap: Math.ceil(s.pause / sec),
      }),
      min: s.min / sec,
      max: s.max / sec,
      usual: s.usual / sec,
      lot: 25,
      repeat: true,
    },
  };
}

// w.min / w.max: shortest first wave and longest wave, in steps. w.lot: % of
// the holding one wave count works with; w.repeat: count again afterwards.
export function runWave(prices, w, { holding, liquidity }) {
  const { min = 0, max = Infinity, lot = 100, repeat = false } = w;
  const start = prices[0];
  const coins0 = liquidity / 2 / start;
  let push = 1;
  let left = holding;
  let cash = 0;
  let last = -Infinity;
  let sell = 0; // coins still to sell / dollars still to spend
  let spend = 0;
  let why = "";
  // One wave count. step: 0 rising to 1, 1 falling to 2, 2 rising to 3, 3 done.
  const fresh = (t, px) => ({
    step: 0,
    zero: { t, px },
    one: { t, px },
    two: null,
    three: null,
    peak3: 0,
    stop: 0,
    coins: Math.min(left, (holding * lot) / 100),
    money: 0, // from this count's own wave 1 sale
  });
  let c = fresh(0, start);
  const rounds = [c];
  const sales = [];
  const track = [];
  const finish = (end, sellRest) => {
    c.step = 3;
    c.end = end;
    spend = 0;
    sell = sellRest ? c.coins : 0;
    if (sellRest) why = end;
  };
  prices.forEach((market, t) => {
    let px = market * push;
    if (c.step === 3 && repeat && sell <= 1e-9 && left > 1e-9) {
      c = fresh(t, px);
      rounds.push(c);
    }
    if (c.step === 0) {
      if (t - c.zero.t > max) {
        // Too old for wave 0: the lowest price still in time takes over.
        const from = t - max;
        const win = track.slice(Math.ceil(from));
        let lo = 0;
        win.forEach((x, i) => (lo = x.px <= win[lo].px ? i : lo));
        let hi = lo;
        for (let i = lo; i < win.length; i++)
          if (win[i].px > win[hi].px) hi = i;
        const at = (i) => ({ t: t - win.length + i, px: win[i].px });
        c.zero = at(lo);
        c.one = at(hi);
      }
      if (px < c.zero.px) c.zero = c.one = { t, px };
      if (px > c.one.px) c.one = { t, px };
      if (
        c.one.t - c.zero.t >= min &&
        c.one.px >= c.zero.px * (1 + w.first / 100) &&
        px <= c.one.px * (1 - w.turn / 100)
      ) {
        c.step = 1;
        c.sold1 = true;
        sell = (c.coins * w.sell1) / 100;
        why = "Wave 1";
      }
    }
    const height = c.one.px - c.zero.px;
    const level = c.one.px - (height * w.back) / 100;
    if (c.step === 1 && px < c.zero.px) finish("Wave count failed", true);
    else if (c.step === 1 && px <= level) {
      c.step = 2;
      c.two = { t, px };
      spend = (c.money * w.spend) / 100;
      sell = 0; // a wave 1 sale still under way stops here
    } else if (c.step === 1 && t - c.one.t > max) finish("No pullback", false);
    else if (c.step === 2 && !c.peak3 && px < c.two.px) c.two = { t, px }; // the pullback went a little deeper after the buy
    const target = c.two ? c.two.px + height * w.ext : 0;
    if (c.two) c.target = target;
    if (c.step === 2) {
      if (px > c.one.px) c.peak3 = Math.max(c.peak3, px);
      if (c.peak3) c.stop = Math.max(c.stop, c.peak3 * (1 - w.trail / 100));
      if (px >= target) {
        c.three = { t, px };
        finish("Wave 3", true);
      } else if (c.stop && px <= c.stop) finish("Trailing stop", true);
      else if (px < c.zero.px) finish("Wave count failed", true);
      else if (t - c.two.t > max) finish("Time up", true);
    }
    if (t - last >= w.gap) {
      const inPool = coins0 * Math.sqrt(start / px);
      const cap = (inPool * w.slice) / 100;
      if (sell > 1e-9 && left > 1e-9) {
        const tokens = Math.min(sell, left, cap);
        const usd = ((px * inPool * tokens) / (inPool + tokens)) * (1 - FEE);
        push *= (inPool / (inPool + tokens)) ** 2;
        left -= tokens;
        sell -= tokens;
        c.coins -= tokens;
        c.money += usd;
        cash += usd;
        last = t;
        sales.push({
          t,
          side: "sell",
          why,
          tokens,
          usd,
          px,
          poolShare: tokens / inPool,
          after: market * push,
          round: rounds.length,
        });
      } else if (spend > 1e-6 && c.step === 2) {
        const usd = Math.min(spend, c.money, px * cap);
        const net = usd * (1 - FEE);
        const tokens = (inPool * net) / (px * inPool + net);
        push *= (inPool / (inPool - tokens)) ** 2;
        left += tokens;
        c.coins += tokens;
        spend -= usd;
        c.money -= usd;
        cash -= usd;
        last = t;
        sales.push({
          t,
          side: "buy",
          why: "Wave 2",
          tokens,
          usd,
          px,
          poolShare: tokens / inPool,
          after: market * push,
          round: rounds.length,
        });
      }
      px = market * push;
    }
    track.push({
      market,
      px,
      stop: c.step === 2 ? c.stop : 0,
      level: c.step === 1 ? level : 0,
      target: c.step === 2 ? target : 0,
      step: c.step,
      left,
      proceeds: cash,
    });
  });
  const end = track.at(-1).px;
  const inPool = coins0 * Math.sqrt(start / end);
  const leftUsd = ((end * inPool * left) / (inPool + left)) * (1 - FEE);
  const [zero, one, two, three] = [c.zero, c.one, c.two, c.three];
  return {
    sales,
    track,
    rounds,
    left,
    leftUsd,
    proceeds: cash,
    total: cash + leftUsd,
    pushed: (1 - push) * 100,
    waves: { zero, one, two, three, target: c.target ?? null },
  };
}

// Where the newest wave count stands. stepS: seconds in one step.
export function waveNow(r, stepS) {
  const c = r.rounds.at(-1);
  const x = r.track.at(-1);
  const from = [c.zero, c.one, c.two][c.step] || c.three || c.two || c.one;
  return {
    wave: ["0 to 1", "1 to 2", "2 to 3", "done"][c.step],
    end: c.end || "",
    seconds: (r.track.length - 1 - from.t) * stepS,
    level: x.level,
    target: x.target,
    stop: x.stop,
    round: r.rounds.length,
  };
}

// Prices per second into candles of `step` seconds.
export function candlesOf(price, step, start = 0) {
  const out = [];
  for (let i = 0; i < price.length; i += step) {
    const p = price.slice(i, i + step);
    out.push({
      time: start + i,
      open: p[0],
      high: Math.max(...p),
      low: Math.min(...p),
      close: p.at(-1),
    });
  }
  return out;
}

// 📘 A textbook example, one price a second: three clean 0-1-2-3 waves drawn at
// this speed's usual length. It shows the plan; it says nothing about how often
// a coin moves like this (waveScore does).
export function lessonPath(key, seed = 1, back = 38.2) {
  const s = SPEEDS[key] || SPEEDS.quick;
  let a = (seed * 2654435761) >>> 0;
  const rnd = () => {
    a = (Math.imul(a ^ (a >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    return a / 2 ** 32;
  };
  const out = [1];
  const leg = (to, sec) => {
    const from = out.at(-1);
    const n = Math.round(sec);
    let wob = 0;
    for (let i = 1; i <= n; i++) {
      wob = wob * 0.8 + (rnd() - 0.5) * 0.009;
      // The small moves fade towards the end, so each point lands where drawn.
      const x = i / n;
      out.push(from * (to / from) ** x * (1 + wob * Math.sin(Math.PI * x)));
    }
  };
  for (let i = 0; i < 3; i++) {
    const zero = out.at(-1);
    const h = zero * (0.35 + rnd() * 0.15);
    leg(zero + h, s.usual * (0.8 + rnd() * 0.2));
    const two = zero + h * (1 - (back + 2) / 100);
    leg(two, s.usual * (0.5 + rnd() * 0.2));
    leg(two + h * 1.7, s.usual * (0.9 + rnd() * 0.1));
    leg((two + h * 1.7) * 0.8, s.usual * 0.6);
  }
  return out;
}

const SHORT = {
  "Wave 1": "WAVE 1",
  "Wave 2": "WAVE 2",
  "Wave 3": "WAVE 3",
  "Trailing stop": "TRAILING STOP",
  "Time up": "TIME UP",
  "Wave count failed": "COUNT FAILED",
};
const span = (sec) =>
  sec < 60 ? `${Math.round(sec)}s` : `${+(sec / 60).toFixed(1)} min`;

// Your share (% of the supply) of a coin at launch price p0, with 80% of the
// supply in a pool of `liquidity` dollars.
export const poolFor = (p0, liquidity, share) => {
  const supply = liquidity / 2 / p0 / 0.8;
  return { liquidity, supply, holding: (supply * share) / 100 };
};

// A made-up wallet address for the demo's orders. It starts with "Demo" so
// nobody takes it for a real one.
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function demoWallet(symbol) {
  let a = 2166136261;
  for (const ch of `pwe demo ${symbol}`)
    a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0;
  let out = "Demo";
  while (out.length < 44) {
    a = (Math.imul(a ^ (a >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    out += B58[(a >>> 8) % 58];
  }
  return out;
}

// The Elliott strategy's full-wave mode on one simulated coin: price is one
// value a second since `start` (unix seconds), up to now.
export function waveStrategy({ price, start, speed, back, step, pool }) {
  const S = SPEEDS[speed] || SPEEDS.quick;
  const { w, step: sec } = speedWave(speed, { back, step });
  const name = `🌊 Full wave · ${S.label}`;
  const steps = [];
  const add = (label, state, note = "") => steps.push({ label, state, note });
  const path = price.filter((_, i) => i % sec === 0);
  const base = { name, plan: null, buy: false, sell: null, buyLabel: "" };
  if (path.length < 3)
    return {
      ...base,
      phase: "scout",
      title: "🔭 Counting waves",
      note: "Waiting for more prices.",
      steps,
      orders: [],
      waves: [],
      lines: [],
      run: null,
    };
  const r = runWave(path, w, pool);
  const n = waveNow(r, sec);
  const c = r.rounds.at(-1);
  const at = (t) => start + t * sec;
  const orders = [];
  for (const s of r.sales) {
    const text = `${s.side.toUpperCase()} ${SHORT[s.why]}`;
    // A big order goes out in slices: one mark for all of them.
    const prev = orders.at(-1);
    if (prev?.text === text && prev.round === s.round) {
      prev.usd += s.usd;
      prev.tokens += s.tokens;
      continue;
    }
    orders.push({
      ts: at(s.t),
      side: s.side,
      text,
      round: s.round,
      usd: s.usd,
      tokens: s.tokens,
      px: s.px,
    });
  }
  const waves = [];
  for (const q of r.rounds)
    if (q.sold1)
      [q.zero, q.one, q.two, q.three].forEach(
        (p, i) =>
          p &&
          waves.push({
            n: String(i),
            time: at(p.t),
            price: p.px,
            low: i % 2 === 0,
          }),
      );
  add(
    `Wave 0 to 1: a rise of ${w.first}%+, sold when it turns ${w.turn}% down`,
    c.sold1 ? "done" : "wait",
    `+${((c.one.px / c.zero.px - 1) * 100).toFixed(1)}% so far`,
  );
  add(
    `Wave 1 to 2: buy at the ${w.back}% pullback`,
    c.two ? "done" : c.step === 1 ? "wait" : c.step === 3 ? "fail" : "todo",
    c.end === "No pullback" ? "no pullback in time" : "",
  );
  add(
    `Wave 2 to 3: sell at ${(w.ext * 100).toFixed(1)}% of wave 1, or ${w.trail}% under the top`,
    c.end === "Wave 3" || c.end === "Trailing stop"
      ? "done"
      : c.step === 2
        ? "wait"
        : c.step === 3
          ? "fail"
          : "todo",
    c.step === 3 && c.two ? c.end : "",
  );
  add(
    `Time: about ${span(S.usual)} a wave, given up after ${span(S.max)}`,
    n.seconds > S.usual && c.step < 3 ? "wait" : "done",
    c.step < 3 ? `this wave: ${span(n.seconds)}` : "",
  );
  const lines = [];
  if (n.level) lines.push({ kind: "buy", price: n.level });
  if (n.target) lines.push({ kind: "target", price: n.target });
  if (n.stop) lines.push({ kind: "stop", price: n.stop });
  const [phase, title, note] = [
    ["scout", "🌊 Wave 0 to 1 rising", "Sells part of it when the rise turns."],
    [
      "hover",
      `🌊 Wave 1 sold, waiting for the ${w.back}% pullback`,
      "The simulated buy goes in when the price gets there.",
    ],
    [
      "dart",
      "🌊 Bought the pullback, riding wave 3",
      "Sells at the target, or by the trailing stop.",
    ],
    ["scout", `🌊 Wave count over: ${c.end}`, "Counting again from here."],
  ][c.step];
  return { ...base, phase, title, note, steps, orders, waves, lines, run: r };
}

// How the plan does on ordinary made-up coins, next to the same coins held to
// the end or sold in one go at +50%.
export function waveScore({ w, step }, pool, seeds) {
  const got = seeds.map((s) => runWave(scaled(s, pool, step), w, pool));
  const ends = {};
  let counts = 0;
  for (const r of got)
    for (const c of r.rounds)
      if (c.sold1) {
        const e = c.end || "Still open";
        ends[e] = (ends[e] || 0) + 1;
        counts++;
      }
  const run = (pl) =>
    stats(seeds.map((s) => runPlan(scaled(s, pool), pl, pool).total));
  return {
    coins: seeds.length,
    counts,
    ends,
    wave: stats(got.map((r) => r.total)),
    hold: run(HOLD),
    once: run(ONCE),
  };
}

// One made-up two-hour coin: runners, pullbacks, fakeouts and duds.
export function marketPath(seed, step = STEP_S) {
  const { type, price } = demoPath(seed);
  const out = [];
  for (let i = 0; i < price.length; i += step) out.push(price[i]);
  return { type, price: out };
}

// The same coins, sold other ways.
const HOLD = { ...DEFAULT_PLAN, tps: [], trail: 100, stop: 0 };
const ONCE = {
  ...DEFAULT_PLAN,
  tps: [{ gain: 50, pct: 100 }],
  trail: 100,
  slice: 100,
};
const stats = (v) => {
  const s = [...v].sort((a, b) => a - b);
  return {
    average: s.reduce((a, b) => a + b, 0) / s.length,
    middle: s[Math.floor(s.length / 2)],
    worst: s[0],
  };
};
const paths = new Map();
function pathOf(seed, step) {
  const key = `${seed}|${step}`;
  if (!paths.has(key)) paths.set(key, marketPath(seed, step).price);
  return paths.get(key);
}
const scaled = (seed, pool, step = STEP_S) => {
  // Launch price from the pool: half its value against 80% of the supply.
  const p = pathOf(seed, step);
  const k = pool.liquidity / 2 / (0.8 * pool.supply) / p[0];
  return p.map((v) => v * k);
};
// -> USD received per coin run: average, middle and worst, for each way.
export function compare(plan, pool, seeds) {
  const run = (pl) =>
    stats(seeds.map((s) => runPlan(scaled(s, pool), pl, pool).total));
  return {
    coins: seeds.length,
    plan: run(plan),
    hold: run(HOLD),
    once: run(ONCE),
  };
}
export const launchPath = scaled;

// Tries many plans on one set of made-up coins, then scores the winner on
// coins it was not picked on, because the best of many always looks good on
// the coins it was picked from.
export async function bestPlan(
  pool,
  { train = 120, test = 200, base = DEFAULT_PLAN, onStep } = {},
) {
  const trainSeeds = Array.from({ length: train }, (_, i) => 10_000 + i);
  const testSeeds = Array.from({ length: test }, (_, i) => 50_000 + i);
  const ladders = [
    [25, 50, 100],
    [50, 100, 200],
    [75, 150, 300],
    [100, 200, 400],
  ];
  const splits = [
    [25, 25, 25],
    [33, 33, 34],
    [50, 25, 15],
    [15, 20, 25],
  ];
  const tries = [];
  for (const l of ladders)
    for (const s of splits)
      for (const trail of [10, 20, 35])
        for (const trailFrom of [25, 60])
          tries.push(
            cleanPlan({
              ...base,
              tps: l.map((gain, i) => ({ gain, pct: s[i] })),
              trail,
              trailFrom,
            }),
          );
  let best = null;
  for (const [i, p] of tries.entries()) {
    const total = trainSeeds.reduce(
      (a, s) => a + runPlan(scaled(s, pool), p, pool).total,
      0,
    );
    if (!best || total > best.total) best = { total, p };
    if (i % 4 === 3) {
      onStep?.((i + 1) / tries.length);
      await new Promise((r) => setTimeout(r)); // keeps the page responsive
    }
  }
  return {
    plan: best.p,
    tried: tries.length,
    trainSeeds,
    testSeeds,
    tested: compare(best.p, pool, testSeeds),
  };
}
