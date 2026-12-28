import test from "node:test";
import assert from "node:assert/strict";
import {
  EMA_WAVE,
  WHY,
  catchUp,
  crossUp,
  holding,
  levels,
  liveExit,
  mayBuy,
  nearWave0,
  phaseText,
  stillAbove,
  step,
  timeUp,
} from "../js/emawave.js";

// Candles of 15 s from their closes; each opens where the last one closed.
const candles = (closes) =>
  closes.map((c, i) => {
    const o = i ? closes[i - 1] : c;
    return {
      time: i * 15,
      open: o,
      high: Math.max(o, c),
      low: Math.min(o, c),
      close: c,
    };
  });
// Runs the plan over the candles: [candle index, buy or sell, why].
function play(closes, cfg = EMA_WAVE) {
  const rows = candles(closes);
  const acts = [];
  let run = null;
  rows.forEach((r, i) => {
    if (run?.phase === "done") return;
    if (!run) {
      run = crossUp(rows.slice(0, i + 1), cfg);
      if (run) acts.push([i, "buy", "wave 0"]);
      return;
    }
    const s = step(run, rows[i - 1], r, cfg);
    run = s.run;
    if (s.act) acts.push([i, s.act, s.why]);
  });
  return { run, acts };
}
const flat = Array(20).fill(100);
const dip = [...flat, 98, 97, 97];
// Wave 0 at 102, wave 1 to 120, wave 2 back to 110, turn at 115.
const toWave3 = [...dip, 102, 108, 115, 120, 114, 110, 115];

test("wave 0 is the first candle that closes above both EMAs", () => {
  const rows = candles([...dip, 102]);
  const run = crossUp(rows);
  assert.equal(run.phase, "w1");
  assert.deepEqual(run.w0, { time: rows.at(-1).time, price: 102 });
  assert.equal(run.stop, 102 * 0.8);
  // Under it, or above it for a while already: no wave 0.
  assert.equal(crossUp(candles(dip)), null);
  assert.equal(crossUp(candles([...dip, 102, 103])), null);
  assert.equal(crossUp(candles([98, 97, 105])), null, "too few candles");
});

test("buys wave 0, sells wave 1, buys wave 2's end, sells at the target", () => {
  const height = 120 - 102;
  const target = 110 + 1.618 * height;
  const { run, acts } = play([...toWave3, 125, 135, 140]);
  assert.deepEqual(
    acts.map((a) => a[1]),
    ["buy", "sell", "buy", "sell"],
  );
  assert.match(acts[1][2], /End of wave 1 \(top \+17\.6%/);
  assert.match(acts[3][2], /End of wave 3: target/);
  assert.equal(run.phase, "done");
  assert.ok(Math.abs(run.target - target) < 1e-9);
  assert.deepEqual(
    levels(run).map((x) => [x.n, +x.price.toFixed(3)]),
    [
      [0, 102],
      [1, 120],
      [2, 110],
      [3, +target.toFixed(3)],
    ],
  );
});

test("wave 1 doesn't end on a small climb or a small red candle", () => {
  assert.equal(play([...dip, 102, 106, 103]).acts.length, 1); // under +8%
  const rows = candles([...dip, 102, 108, 115]);
  let run = crossUp(rows.slice(0, -2));
  run = step(run, rows.at(-3), rows.at(-2)).run;
  // Red, but it closes inside the candle before it.
  const red = { time: 9e2, open: 114, high: 114, low: 109, close: 110 };
  assert.equal(step(run, rows.at(-2), red).act, "");
});

test("no second buy before a real pullback; a new high moves wave 1 up", () => {
  const { run, acts } = play([...dip, 102, 108, 115, 120, 114, 116, 121, 125]);
  assert.equal(acts.length, 2, "buy and sell only");
  assert.equal(run.phase, "w2");
  assert.equal(run.w1.price, 125);
});

test("back at wave 0 the count is off, without a trade", () => {
  const { run, acts } = play([...dip, 102, 108, 115, 120, 114, 101]);
  assert.equal(acts.length, 2);
  assert.equal(run.phase, "done");
  assert.match(run.why, /under wave 0/);
});

test("wave 3 also ends when it turns down over the wave 1 top", () => {
  const { acts } = play([...toWave3, 122, 124, 120]);
  assert.match(acts.at(-1)[2], /turned down over the wave 1 top/);
  // Under that top a red candle is not the end of it.
  assert.equal(play([...toWave3, 118, 112]).acts.length, 3);
});

test("stop-loss and target are read live, between closes", () => {
  const w3 = play(toWave3).run;
  assert.equal(liveExit(w3, w3.target - 0.01), "");
  assert.match(liveExit(w3, w3.target), /target/);
  assert.match(liveExit(w3, 115 * 0.8), /stop-loss/);
  assert.equal(liveExit({ ...w3, phase: "w2" }, 1), "", "nothing held");
  assert.equal(liveExit(w3, NaN), "");
});

test("a wave gets 15 minutes, also when no trade makes a candle", () => {
  const { acts } = play([...dip, ...Array(70).fill(102)]);
  assert.match(acts.at(-1)[2], /no end of wave 1 in 15 minutes/);
  const run = play(toWave3).run;
  assert.equal(timeUp(run, run.since + 900), "");
  assert.match(timeUp(run, run.since + 1000), /wave 3 in 15/);
});

test("while it is on only its own Auto buys go through", () => {
  assert.ok(mayBuy(`${WHY} 0: 15s`));
  assert.ok(mayBuy("Voice practice buy"));
  assert.ok(!mayBuy("Auto practice buy on 📈 price over the EMAs 34/89"));
  assert.ok(!mayBuy("Auto · 🎯 Agents snipe X"));
});

test("over the EMA 34 but under the EMA 89 is no wave 0 yet", () => {
  const fall = Array.from({ length: 60 }, (_, i) => 200 - i * 2);
  const { acts } = play([...fall, 90, 96, 100, 104, 108, 112]);
  assert.equal(acts.length, 0);
  assert.equal(play([...fall, 90, 100, 120, 150]).acts.length, 1);
});

test("a coin that climbs from its first second is bought too", () => {
  const climb = Array.from({ length: 30 }, (_, i) => 100 * 1.02 ** i);
  const { acts } = play(climb);
  assert.deepEqual(acts, [[EMA_WAVE.minRows - 1, "buy", "wave 0"]]);
});

test("a coin opened late: near wave 0 it can buy, far up it waits", () => {
  const near = catchUp(candles([...dip, 102, 104, 106]));
  assert.equal(near.w0.price, 102);
  assert.ok(near.idle && !holding(near));
  assert.ok(nearWave0(near, 106));
  const far = catchUp(candles([...dip, 102, 108, 115, 120]));
  assert.ok(!nearWave0(far, 120));
  assert.match(phaseText(far), /buys at the end of wave 2/);
  // It then follows the count and buys at the end of wave 2, once.
  const rows = candles(toWave3);
  let run = far;
  const acts = [];
  for (let i = rows.findIndex((r) => r.time > far.seen); i < rows.length; i++) {
    const s = step(run, rows[i - 1], rows[i]);
    if (s.act && (s.act === "buy" || holding(run))) acts.push(s.act);
    run = s.run;
  }
  assert.deepEqual(acts, ["buy"]);
  assert.ok(holding(run));
  assert.equal(levels(run)[1].text, "🌊 Wave 1", "never sold");
  // A new cross starts a new count.
  const again = catchUp(candles([...toWave3, 90, 80, 70, 130]));
  assert.equal(again.w0.price, 130);
  assert.equal(catchUp(candles(dip)), null);
});

test("a coin back under the EMAs is no buy, however fresh its wave 0", () => {
  const up = candles([...dip, 102, 104]);
  assert.ok(stillAbove(up, 104));
  assert.ok(!stillAbove(up, 95), "live price under them");
  assert.ok(!stillAbove(candles([...dip, 102, 96]), 103), "closed under them");
});
