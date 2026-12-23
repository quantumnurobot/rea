import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PRIME,
  baseline,
  holdPct,
  overheated,
  primeAddPrice,
  primeBps,
  primeConfig,
  primeEdits,
  primeRead,
  primeSwingStrategy,
  primeTargets,
} from "../js/primeswing.js";
import { entryType } from "../js/report.js";

const path = (closes) =>
  closes.map((close, i) => {
    const open = i ? closes[i - 1] : close;
    return {
      time: 1000 + i,
      open,
      close,
      high: Math.max(open, close) * 1.002,
      low: Math.min(open, close) * 0.998,
      volume: 100,
    };
  });
const flat = Array.from({ length: 45 }, (_, i) => 100 + (i % 2 ? 0.4 : -0.4));
const line = (a, b, n) =>
  Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / n);
const run = (closes, cfg) => primeSwingStrategy({ rows: path(closes), cfg });

test("waits for enough closed candles", () => {
  assert.equal(primeSwingStrategy().buy, false);
  assert.equal(run(flat.slice(0, 30)).phase, "scout");
});

test("the baseline is slow in a range and quick in a strong move", () => {
  const rows = path([...flat, ...line(100, 130, 10)]);
  const b = baseline(rows);
  assert.ok(Math.abs(b[44] - 100) < 0.5);
  assert.ok(b.at(-1) > 118, String(b.at(-1)));
});

test("wobbling inside the band gives no label", () => {
  const r = run([...flat, 100.5, 99.6, 100.4]);
  assert.equal(r.buy, false);
  assert.equal(r.title, "🔱 Inside the band");
});

test("buys a strong close outside the band, at that candle's price", () => {
  const r = run([...flat, 104, 104.5]);
  assert.equal(r.buy, true);
  assert.equal(r.plan.entry, 104);
  assert.ok(r.plan.stop < 100 && r.plan.stop > 104 * 0.8);
  assert.ok(r.plan.tp1 < r.plan.tp2 && r.plan.tp2 < r.plan.tp3);
  assert.ok(primeAddPrice(104, r.plan.atr) > r.plan.stop);
});

test("the forming candle can't make a label, and labels don't move", () => {
  assert.equal(run([...flat, 104]).buy, false);
  const rows = path([...flat, ...line(100, 130, 12), ...line(130, 95, 12)]);
  const full = primeRead(rows).map((x) => x.signal);
  assert.ok(full.includes(1) && full.includes(-1));
  for (const n of [47, 55, 62])
    assert.deepEqual(
      primeRead(rows.slice(0, n)).map((x) => x.signal),
      full.slice(0, n),
    );
});

test("BUY and SELL take turns", () => {
  const rows = path([
    ...flat,
    ...line(100, 130, 12),
    ...line(130, 95, 12),
    ...line(95, 125, 12),
  ]);
  const s = primeRead(rows)
    .map((x) => x.signal)
    .filter(Boolean);
  assert.deepEqual(s, [1, -1, 1]);
  const later = run([...flat, ...line(100, 130, 12)]);
  assert.equal(later.buy, false);
  assert.equal(later.phase, "push");
});

test("does not chase and doesn't buy a break that failed", () => {
  assert.match(run([...flat, 104, 114]).note, /ran away/);
  assert.match(run([...flat, 104, 95]).note, /under the stop/);
});

test("a break down is a SELL sign, never a buy", () => {
  const r = run([...flat, 96, 95.5]);
  assert.equal(r.buy, false);
  assert.match(r.sell.label, /SELL/);
});

test("targets clear the costs and each sells a quarter of the rest", () => {
  const near = primeTargets(100, 0.1);
  assert.deepEqual(
    near.map(Math.round),
    PRIME.tpMinPct.map((p) => 100 + p),
  );
  assert.deepEqual(primeTargets(100, 5), [110, 120, 130]);
  assert.equal(primeBps(), 2500n);
  assert.deepEqual(
    [0, 1, 2, 3].map((n) => holdPct(n)),
    [100, 75, 56, 42],
  );
});

test("overheated when RSI comes back from overbought", () => {
  assert.equal(overheated(path(flat)), null);
  assert.ok(overheated(path([...flat, ...line(100, 130, 12), 122])));
});

test("its buys have their own line in the report", () => {
  assert.equal(
    entryType("Auto practice buy on Prime Swing Pro Band break"),
    "🔱 Prime Swing Pro",
  );
});

test("⚙️ settings: defaults, limits, order and what gets saved", () => {
  assert.deepEqual(primeConfig(null), PRIME);
  assert.deepEqual(primeConfig({ bandAtr: "", tpShare: "x" }), PRIME);
  const c = primeConfig({
    tpMinPct: ["20", 15, 40],
    tpShare: 500,
    stopMinPct: 30,
    freshBars: 2.6,
    junk: 1,
  });
  assert.deepEqual(c.tpMinPct, [20, 20, 40]);
  assert.equal(c.tpShare, 90);
  assert.equal(c.stopMaxPct, 30); // was 20, under the nearest stop
  assert.equal(c.freshBars, 3);
  assert.equal("junk" in c, false);
  const saved = JSON.parse(JSON.stringify(primeEdits(c)));
  assert.deepEqual(primeConfig(saved), c);
  assert.deepEqual(primeEdits(PRIME), {});
});

test("⚙️ settings change the signal and the plan", () => {
  const rows = path([...flat, 104, 104.5]);
  const plan = (cfg) => primeSwingStrategy({ rows, cfg: primeConfig(cfg) });
  assert.equal(plan({ minBandPct: 6 }).buy, false);
  const r = plan({ tpMinPct: [50, 100, 180], stopMinPct: 10 });
  assert.ok(Math.abs(r.plan.tp1 - 104 * 1.5) < 1e-9);
  assert.ok(Math.abs(r.plan.stop - 104 * 0.9) < 1e-9);
  assert.match(plan({ firstPct: 100 }).steps.at(-1).label, /buy all now/);
});
