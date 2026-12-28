import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PLAN,
  cleanPlan,
  runPlan,
  runWave,
  cleanWave,
  marketPath,
  compare,
  bestPlan,
  SPEEDS,
  speedWave,
  candlesOf,
  waveNow,
  lessonPath,
  waveStrategy,
  waveScore,
  launchPath,
  poolFor,
  demoWallet,
} from "../js/sellplan.js";

// A pool deep enough that the sales barely move it.
const deep = { holding: 1_000, liquidity: 1e9, supply: 1e9 };
const flat = (v, n = 40) => Array(n).fill(v);
const plan = (o = {}) =>
  cleanPlan({
    tps: [
      { gain: 50, pct: 25 },
      { gain: 100, pct: 25 },
    ],
    trail: 20,
    trailFrom: 50,
    slice: 50,
    gap: 0,
    ...o,
  });

test("each take-profit step sells its share once, at its target", () => {
  const r = runPlan([1, 1.2, 1.51, 1.6, 2.01, 2.1], plan(), deep);
  const tp = r.sales.filter((s) => s.why.startsWith("TP"));
  assert.deepEqual(
    tp.map((s) => [s.why, Math.round(s.tokens), s.t]),
    [
      ["TP1", 250, 2],
      ["TP2", 250, 4],
    ],
  );
  assert.equal(Math.round(r.left), 500);
});

test("the trailing stop sells the rest when the price falls from its top", () => {
  const r = runPlan([1, 1.6, 2.5, 3, 2.6, 2.3, 2.2], plan(), deep);
  const stop = r.sales.find((s) => s.why === "Trailing stop");
  assert.equal(stop.t, 5, "3.0 less 20% is 2.4, first crossed at 2.3");
  assert.equal(Math.round(r.left), 0);
});

test("the trailing stop only follows up, never down", () => {
  const r = runPlan([1, 2, 3, 2.7, 2.5, 2.9], plan(), deep);
  const lv = r.track.map((x) => x.stop).filter(Boolean);
  for (let i = 1; i < lv.length; i++) assert.ok(lv[i] >= lv[i - 1]);
});

test("the trailing stop waits until the coin is up enough", () => {
  const r = runPlan([1, 1.3, 1, 0.9], plan(), deep);
  assert.equal(r.sales.length, 0);
});

test("a stop loss sells everything when the coin never rises", () => {
  const r = runPlan([1, 0.8, 0.6, 0.5], plan({ stop: 30 }), deep);
  assert.equal(r.sales[0].why, "Stop loss");
  assert.equal(Math.round(r.left), 0);
});

test("own sales push the price down, so big sales in a small pool earn less", () => {
  const small = { holding: 1e8, liquidity: 700, supply: 1e9 };
  const path = [4e-7, ...flat(8e-7, 60)];
  const one = runPlan(path, plan({ slice: 100 }), small);
  const thin = runPlan(path, plan({ slice: 100 }), {
    ...small,
    liquidity: 7e6,
  });
  assert.ok(one.proceeds < thin.proceeds);
  assert.ok(one.track.at(-1).px < 8e-7, "buyers see a lower price afterwards");
});

test("no single sale is ever larger than the cap on the pool", () => {
  const pool = { holding: 3e8, liquidity: 700, supply: 1e9 };
  const path = [4e-7, ...flat(2e-6, 400), ...flat(5e-7, 400)];
  const r = runPlan(path, plan({ slice: 5, gap: 5 }), pool);
  assert.ok(r.sales.length > 5);
  for (const s of r.sales) assert.ok(s.poolShare <= 0.05 + 1e-9);
  for (let i = 1; i < r.sales.length; i++)
    assert.ok(r.sales[i].t - r.sales[i - 1].t >= 5);
});

test("never sells more than was held, and money adds up", () => {
  const r = runPlan(marketPath(7).price, DEFAULT_PLAN, {
    holding: 5e7,
    liquidity: 720,
    supply: 1e9,
  });
  const sold = r.sales.reduce((a, s) => a + s.tokens, 0);
  assert.ok(sold <= 5e7 + 1e-3);
  assert.ok(Math.abs(sold + r.left - 5e7) < 1);
  assert.ok(
    Math.abs(r.proceeds - r.sales.reduce((a, s) => a + s.usd, 0)) < 1e-6,
  );
  assert.ok(Math.abs(r.total - r.proceeds - r.leftUsd) < 1e-9);
});

test("bad settings are repaired: shares over 100%, steps out of order", () => {
  const p = cleanPlan({
    tps: [
      { gain: 200, pct: 80 },
      { gain: 50, pct: 60 },
      { gain: -5, pct: 10 },
      { gain: "x", pct: 10 },
    ],
    trail: 500,
    slice: 0,
  });
  assert.deepEqual(
    p.tps.map((t) => t.gain),
    [50, 200],
  );
  assert.ok(p.tps.reduce((a, t) => a + t.pct, 0) <= 100);
  assert.ok(p.trail <= 90 && p.slice >= 1 && p.slice <= 10);
});

test("market paths repeat for a seed and never contain a rug", () => {
  assert.deepEqual(marketPath(3).price, marketPath(3).price);
  const types = new Set();
  for (let s = 0; s < 120; s++) types.add(marketPath(s).type);
  for (const t of ["rug", "slowrug", "bundle"]) assert.ok(!types.has(t), t);
  assert.ok(types.size >= 3, "good and bad coins both appear");
});

test("the best settings are searched on some coins and scored on others", async () => {
  const pool = { holding: 5e7, liquidity: 720, supply: 1e9 };
  const b = await bestPlan(pool, { train: 40, test: 40 });
  assert.equal(b.tested.coins, 40);
  assert.ok(!b.trainSeeds.some((s) => b.testSeeds.includes(s)));
  const again = compare(b.plan, pool, b.testSeeds);
  assert.equal(again.plan.average, b.tested.plan.average);
  assert.ok(Number.isFinite(b.tested.hold.average));
});

// 🌊 Wave plan: 0 at 1.0, wave 1 top at 2.0.
const wave = (o = {}) =>
  cleanWave({
    sell1: 50,
    back: 38.2,
    spend: 100,
    turn: 8,
    slice: 50,
    gap: 0,
    ...o,
  });
const act = (r) => r.sales.map((s) => `${s.side} ${s.why}`);
const RUN = [1, 1.4, 1.8, 2, 1.83, 1.7, 1.61, 1.75, 2.1, 2.6, 3, 3.3, 3.2];

test("wave: sells at the wave 1 top, buys the 38.2% pullback, sells at wave 3", () => {
  const r = runWave(RUN, wave(), deep);
  assert.deepEqual(act(r), ["sell Wave 1", "buy Wave 2", "sell Wave 3"]);
  const [w1, w2, w3] = r.sales;
  assert.equal(
    w1.t,
    4,
    "sold once the turn from 2.0 is seen, not at the top itself",
  );
  assert.equal(Math.round(w1.tokens), 500);
  assert.equal(w2.t, 6, "2.0 - 38.2% of 1.0 = 1.618, first touched at 1.61");
  // Wave 3 target: the pullback low + 161.8% of wave 1 = 1.61 + 1.618.
  assert.equal(w3.t, 11);
  assert.ok(Math.abs(r.waves.target - (1.61 + 1.618)) < 1e-3);
  assert.equal(Math.round(r.left), 0);
});

test("wave: the 50% setting waits for the deeper pullback", () => {
  const shallow = runWave(RUN, wave({ back: 50 }), deep);
  assert.ok(!act(shallow).includes("buy Wave 2"), "1.61 never reached 1.5");
  const r = runWave(
    [1, 2, 1.8, 1.6, 1.49, 1.9, 2.5, 3.2, 3.3],
    wave({ back: 50 }),
    deep,
  );
  assert.equal(r.sales.find((s) => s.side === "buy").t, 4);
});

test("wave: nothing is known in advance, so a later price never changes an earlier order", () => {
  const cut = runWave(RUN.slice(0, 8), wave(), deep).sales;
  const all = runWave(RUN, wave(), deep).sales.filter((s) => s.t < 8);
  assert.deepEqual(cut, all);
});

test("wave: wave 3 that turns before its target is sold by the trailing stop", () => {
  const r = runWave(
    [1, 2, 1.8, 1.6, 1.9, 2.4, 2.5, 2.1, 1.9],
    wave({ trail: 12 }),
    deep,
  );
  assert.equal(act(r).at(-1), "sell Trailing stop");
  assert.equal(Math.round(r.left), 0);
});

test("wave: under the start of wave 1 the count is wrong and everything is sold", () => {
  const r = runWave([1, 2, 1.8, 1.6, 1.3, 0.95, 0.5], wave(), deep);
  assert.equal(act(r).at(-1), "sell Wave count failed");
  assert.equal(r.sales.at(-1).t, 5);
});

test("wave: only money from the wave 1 sale is spent on the buy", () => {
  const r = runWave(RUN, wave({ spend: 60 }), deep);
  const [w1, w2] = r.sales;
  assert.ok(w2.usd <= w1.usd * 0.6 + 1e-9);
  assert.ok(
    Math.abs(
      r.total -
        (r.sales.reduce((a, s) => a + (s.side === "buy" ? -s.usd : s.usd), 0) +
          r.leftUsd),
    ) < 1e-6,
  );
});

test("wave: a coin that never makes a first wave gives no orders", () => {
  assert.equal(runWave([1, 1.05, 1, 0.99, 1.02], wave(), deep).sales.length, 0);
});

test("wave: a buy pushes the price up, a sale pushes it down", () => {
  const small = { holding: 1e8, liquidity: 700, supply: 1e9 };
  const path = RUN.map((v) => v * 4e-7);
  const r = runWave(path, wave({ slice: 10 }), small);
  const i = r.sales.findIndex((s) => s.side === "buy");
  assert.ok(i > 0);
  assert.ok(r.sales[i].after > r.sales[i].px);
  assert.ok(r.sales[0].after < r.sales[0].px);
});

// ⏱ Speeds (Eugenius, 2026-12-25): quick = 2 to 5 second moves, waves of about
// 1 minute and at most 5; long swing = 1 to 5 minute waves, at most 15.
test("speeds: quick and long swing keep the asked wave lengths", () => {
  const { quick, swing } = SPEEDS;
  assert.deepEqual(quick.steps, [2, 3, 5]);
  assert.deepEqual([quick.usual, quick.max], [60, 300]);
  assert.deepEqual([swing.min, swing.usual, swing.max], [60, 300, 900]);
  const q = speedWave("quick", { step: 2 });
  assert.equal(q.step, 2);
  assert.equal(q.w.max, 150, "5 minutes in 2-second steps");
  const s = speedWave("swing", { back: 50 });
  assert.equal(s.w.back, 50);
  assert.equal(s.w.min * s.step, 60);
  assert.equal(s.w.max * s.step, 900);
  assert.equal(speedWave("quick", { step: 99 }).step, quick.steps[0]);
});

test("timed wave: wave 3 that has not reached its target in time is sold", () => {
  const path = [1, 2, 1.8, 1.6, 1.7, 1.75, 1.8, 1.8, 1.8, 1.8, 1.8];
  const r = runWave(path, { ...wave(), max: 5 }, deep);
  const s = r.sales.at(-1);
  assert.equal(s.why, "Time up");
  assert.equal(s.t, 3 + 6, "more than 5 steps after the pullback low");
});

test("timed wave: no pullback in time ends the count without a buy", () => {
  const path = [1, 2, 1.8, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9, 1.5, 1.4];
  const r = runWave(path, { ...wave(), max: 4 }, deep);
  assert.deepEqual(act(r), ["sell Wave 1"]);
  assert.equal(r.rounds[0].end, "No pullback");
});

test("timed wave: a first rise shorter than the minimum is not wave 1", () => {
  const path = [1, 2, 1.8, 1.79, 1.78];
  assert.equal(runWave(path, { ...wave(), min: 3 }, deep).sales.length, 0);
  assert.equal(runWave(path, { ...wave(), min: 1 }, deep).sales.length, 1);
});

test("timed wave: an old low stops counting as wave 0", () => {
  // From 1.0 this would be +50%; within the last 4 steps it is only +7%.
  const path = [1, 1.35, 1.4, 1.42, 1.44, 1.46, 1.48, 1.5, 1.35];
  assert.equal(runWave(path, { ...wave(), max: 4 }, deep).sales.length, 0);
});

test("repeat: each count works with its own part of the coins, then starts over", () => {
  const again = [...RUN, ...RUN.map((v) => v * 3)];
  const r = runWave(again, { ...wave(), lot: 40, repeat: true }, deep);
  assert.equal(r.rounds.filter((c) => c.sold1).length, 2);
  assert.equal(act(r).filter((a) => a === "sell Wave 3").length, 2);
  assert.equal(Math.round(r.sales[0].tokens), 200, "half of 40% of 1,000");
  assert.equal(Math.round(r.left), 200, "two counts of 40% leave 20%");
});

test("repeat: a longer path never changes the orders already given", () => {
  const p = launchPath(4, { liquidity: 720, supply: 1e9 });
  const { w } = speedWave("quick", { step: 5 });
  const pool = { holding: 5e7, liquidity: 720, supply: 1e9 };
  const all = runWave(p, w, pool).sales;
  assert.ok(all.length > 5, "a two-hour coin gives several waves");
  assert.deepEqual(
    runWave(p.slice(0, 700), w, pool).sales,
    all.filter((s) => s.t < 700),
  );
});

test("wave lengths: quick waves on made-up coins fit in 5 minutes, swing in 15", () => {
  const pool = { holding: 5e7, liquidity: 720, supply: 1e9 };
  for (const key of ["quick", "swing"]) {
    const { w, step } = speedWave(key);
    const len = [];
    for (let s = 0; s < 40; s++) {
      const price = launchPath(s, pool, step);
      for (const r of runWave(price, w, pool).rounds)
        if (r.one && r.sold1) len.push((r.one.t - r.zero.t) * step);
    }
    len.sort((a, b) => a - b);
    const mid = len[len.length >> 1];
    assert.ok(len.length > 20, `${key}: ${len.length} waves`);
    assert.ok(len[0] >= SPEEDS[key].min && len.at(-1) <= SPEEDS[key].max);
    const [lo, hi] = key === "quick" ? [30, 90] : [60, 300];
    assert.ok(mid >= lo && mid <= hi, `${key}: usual wave ${mid}s`);
  }
});

test("candles: every step's own open, high, low and close", () => {
  assert.deepEqual(candlesOf([1, 3, 2, 5, 4], 2, 100), [
    { time: 100, open: 1, high: 3, low: 1, close: 3 },
    { time: 102, open: 2, high: 5, low: 2, close: 5 },
    { time: 104, open: 4, high: 4, low: 4, close: 4 },
  ]);
});

test("waveNow says which wave it is in and what it waits for", () => {
  const at = (n) => waveNow(runWave(RUN.slice(0, n), wave(), deep), 2);
  assert.equal(at(3).wave, "0 to 1");
  const two = at(5);
  assert.equal(two.wave, "1 to 2");
  assert.ok(Math.abs(two.level - 1.618) < 1e-3);
  const three = at(8);
  assert.equal(three.wave, "2 to 3");
  assert.equal(three.seconds, 2, "one 2-second step since the low");
  assert.ok(three.target > 3);
});

test("the textbook example shows the whole plan at both speeds and both pullbacks", () => {
  const pool = poolFor(1, 720, 5);
  for (const key of ["quick", "swing"])
    for (const back of [38.2, 50])
      for (const step of SPEEDS[key].steps)
        for (const seed of [1, 2, 3]) {
          const { w } = speedWave(key, { back, step });
          const sec = lessonPath(key, seed, back);
          const path = sec.filter((_, i) => i % step === 0);
          const r = runWave(path, w, pool);
          const c = r.rounds[0];
          const id = `${key} ${back} ${step}s #${seed}`;
          assert.equal(c.end, "Wave 3", id);
          const len = (a, b) => (b.t - a.t) * step;
          for (const n of [len(c.zero, c.one), len(c.two, c.three)])
            assert.ok(
              n >= SPEEDS[key].usual / 5 && n <= SPEEDS[key].usual * 1.3,
              `${id}: a wave of ${n}s`,
            );
        }
});

test("the strategy card reads a simulated coin and lists its orders by time", () => {
  const price = lessonPath("quick", 1, 38.2);
  const pool = poolFor(1, 720, 5);
  const all = waveStrategy({ price, start: 1000, speed: "quick", pool });
  assert.equal(
    all.buy,
    false,
    "it never asks Auto or the practice book to buy",
  );
  assert.equal(all.sell, null);
  assert.deepEqual(
    all.orders.slice(0, 3).map((o) => o.text),
    ["SELL WAVE 1", "BUY WAVE 2", "SELL WAVE 3"],
  );
  const ts = all.orders.map((o) => o.ts);
  assert.ok(ts.every((t, i) => t >= 1000 && (!i || t >= ts[i - 1])));
  assert.deepEqual(
    all.waves.slice(0, 4).map((x) => x.n),
    ["0", "1", "2", "3"],
  );
  // Read while it runs: only what is known by then.
  const w1 = all.orders[0].ts - 1000;
  const early = waveStrategy({
    price: price.slice(0, w1 + 1),
    start: 1000,
    speed: "quick",
    pool,
  });
  assert.deepEqual(early.orders, all.orders.slice(0, 1));
  assert.match(early.title, /pullback/i);
  assert.equal(early.lines[0].kind, "buy");
});

test("the strategy card waits when there is no price yet", () => {
  const r = waveStrategy({ price: [], start: 0, speed: "swing", pool: deep });
  assert.equal(r.phase, "scout");
  assert.deepEqual(r.orders, []);
});

test("score on random coins adds up and compares with holding", () => {
  const pool = { holding: 5e7, liquidity: 720, supply: 1e9 };
  const s = waveScore(speedWave("quick"), pool, [1, 2, 3, 4, 5]);
  assert.equal(s.coins, 5);
  assert.ok(s.counts > 5);
  const sum = Object.values(s.ends).reduce((a, b) => a + b, 0);
  assert.equal(sum, s.counts);
  assert.ok(s.wave.average > 0 && s.hold.average > 0 && s.once.average > 0);
});

test("your share of a coin is measured against its own supply", () => {
  const p = poolFor(4.5e-7, 720, 5);
  assert.equal(Math.round(p.supply), 1e9);
  assert.equal(Math.round(p.holding), 5e7);
});

test("the demo wallet is made up, looks it, and stays the same per coin", () => {
  const a = demoWallet("PWE3D");
  assert.match(a, /^Demo[1-9A-HJ-NP-Za-km-z]{40}$/);
  assert.equal(a, demoWallet("PWE3D"));
  assert.notEqual(a, demoWallet("PWELOCK"));
});
