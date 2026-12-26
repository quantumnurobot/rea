import test from "node:test";
import assert from "node:assert/strict";
import { choose, ownerOf, readMarket } from "../js/autostrat.js";

// Candles through these closes, `per` candles from one to the next.
function path(points, per = 10) {
  const out = [];
  let prev = points[0];
  for (let k = 1; k < points.length; k++)
    for (let i = 1; i <= per; i++) {
      const wob = i % 2 ? 1.004 : 0.997;
      const c =
        (points[k - 1] + ((points[k] - points[k - 1]) * i) / per) *
        (i === per ? 1 : wob);
      out.push({
        time: out.length + 1,
        open: prev,
        close: c,
        high: Math.max(prev, c) * 1.001,
        low: Math.min(prev, c) * 0.999,
      });
      prev = c;
    }
  return out;
}
const pick = (rows, o = {}) => choose(readMarket({ rows, ageMin: 60, ...o }));

test("turning up from a fresh low: Elliott Wave", () => {
  const r = pick(path([100, 90, 75, 60, 63]));
  assert.equal(r.market, "turn");
  assert.equal(r.key, "elliott");
});

test("still falling: Elliott Wave, waiting for point 0", () => {
  const r = pick(path([100, 90, 80, 70, 60]));
  assert.equal(r.market, "falling");
  assert.equal(r.key, "elliott");
});

test("a spike that is pulling back: Small Fry, only on a small coin", () => {
  const rows = path([100, 101, 100, 150, 128]);
  assert.equal(pick(rows, { mc: 60_000 }).key, "smallport");
  assert.notEqual(pick(rows, { mc: 5_000_000 }).key, "smallport");
  assert.notEqual(pick(rows, { mc: null }).key, "smallport");
});

test("going sideways in a narrow range: ATR Breakout", () => {
  const r = pick(path([100, 100.6, 99.8, 100.5, 100]));
  assert.equal(r.market, "range");
  assert.equal(r.key, "breakout");
});

test("a very strong push: Hummingbird; a steady climb: Prime Swing", () => {
  assert.equal(pick(path([100, 120, 145, 170, 195])).key, "hummingbird");
  assert.equal(pick(path([100, 104, 109, 114, 119])).key, "primeswing");
});

test("a brand-new launch needs no candles: Micro", () => {
  assert.equal(pick([], { ageMin: 2 }).key, "micro");
  // A few minutes old with candles to read: the chart decides.
  assert.equal(pick(path([100, 90, 75, 60, 63]), { ageMin: 6 }).key, "elliott");
  assert.equal(
    pick(path([100, 90, 75, 60, 63]), { ageMin: 25 }).key,
    "elliott",
  );
});

test("a bullish chart pattern goes to Pattern", () => {
  const r = pick(path([100, 100.6, 99.8, 100.5, 100]), {
    pattern: "Bull flag",
  });
  assert.equal(r.key, "pattern");
  assert.match(r.why, /Bull flag/);
});

test("an older, bigger coin that fell a lot: High-Cap Dip, if it can run", () => {
  const o = { big: true, h24: -45, ageMin: 900 };
  const rows = path([100, 90, 80, 70, 60]);
  assert.equal(pick(rows, o).key, "highcap");
  assert.equal(
    choose(readMarket({ rows, ...o }), { skip: ["highcap"] }).key,
    "elliott",
  );
});

test("too few candles: no answer yet, or Elliott once time is up", () => {
  assert.equal(readMarket({ rows: path([1, 2], 5), ageMin: 60 }), null);
  const r = choose(null);
  assert.equal(r.key, "elliott");
  assert.match(r.why, /too few candles/);
  assert.equal(choose(null, { ageMin: 12 }).key, "micro");
  assert.equal(choose(null, { ageMin: 45 }).key, "elliott");
});

test("the practice journal decides only between two that both fit", () => {
  const m = readMarket({ rows: path([100, 120, 145, 170, 195]), ageMin: 60 });
  const s = (a, b, n = 5) => [
    { preset: "hummingbird", count: n, avgR: a },
    { preset: "primeswing", count: n, avgR: b },
  ];
  assert.equal(choose(m, { stats: s(-0.4, 0.2) }).key, "primeswing");
  assert.equal(choose(m, { stats: s(0.3, 0.2) }).key, "hummingbird");
  assert.equal(choose(m, { stats: s(-0.4, 0.2, 4) }).key, "hummingbird");
});

test("every extra buy trigger belongs to one strategy", () => {
  const on = (x) => ownerOf(`Auto practice buy on ${x}`);
  assert.equal(on("🌊 wave 0: green candle, hummingbird green"), "elliott");
  assert.equal(on("🌊 wave 2 turned up (pulled back 4%)"), "elliott");
  assert.equal(on("📐 Fibonacci 0.786 (1, 1s candles)"), "elliott");
  assert.equal(on("⚡ Flow: CAT 30 buys"), "micro");
  assert.equal(on("💉 dev injection: the dev bought"), "micro");
  assert.equal(on("🔬 Micro pullback to EMA 34"), "micro");
  assert.equal(on("📈 price over the EMAs 34/89"), "hummingbird");
  assert.equal(on("📣 PWE CALL LONG +4"), "hummingbird");
  assert.equal(on("🎯 consensus ⚡ BUY"), "hummingbird");
  assert.equal(on("📦 Tokyo box break ↑"), "breakout");
  assert.equal(on("signal"), "custom");
  assert.equal(on("PWE Elliott Wave Wave 1"), "elliott");
  assert.equal(on("PWE ATR Breakout Breakout"), "breakout");
  assert.equal(on("Pattern Pattern"), "pattern");
  assert.equal(on("PWE Small Fry Dip"), "smallport");
  // Something you switched on yourself (copying a wallet) is no strategy's.
  assert.equal(ownerOf("Auto · copy of a leader"), null);
});
