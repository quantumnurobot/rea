import test from "node:test";
import assert from "node:assert/strict";
import {
  LEAD,
  RULES,
  ACCOUNTS,
  EMA_LENS,
  START_USD,
  SYMBOLS,
  Round,
  climbs,
  ingredients,
  replay,
} from "../js/buyloop.js";
import { emaSeries } from "../js/scalpi.js";
import { GREEN, shadeColors } from "../js/shades.js";

const ROUND_S = 900;

test("a round buys, holds and sells everything by its end", () => {
  for (const seed of [1, 22, 333, 4444]) {
    const r = replay(seed, ROUND_S);
    assert.ok(r.done);
    assert.equal(r.open.size, 0, "everything is sold at the end");
    assert.equal(r.closed.length, r.buys.length);
    // $300 buys six at once; more only as trades close.
    assert.ok(r.buys.length >= 6, `${r.buys.length} buys`);
    assert.ok(new Set(r.buys.map((b) => b.symbol)).size >= 5);
    assert.ok(
      r.buys.some((b) => b.symbol === LEAD),
      "money is kept for the main coin",
    );
    assert.ok(
      r.closed.some((c) => c.pnl < 0),
      "good signs don't mean every buy wins",
    );
  }
});

test("every sign but momentum stays positive, and a buy needs all nine", () => {
  // The longest round: an hour must not wear the signs down either.
  const r = new Round(7, 3600);
  while (!r.done) {
    const events = r.step();
    for (const c of r.coins) {
      const now = ingredients(c, r.t);
      for (const q of now.list)
        if (q.key !== "momentum")
          assert.ok(q.ok, `${c.symbol} ${q.key} at ${r.t}s: ${q.value}`);
    }
    for (const e of events.filter((q) => q.type === "buy")) {
      const c = r.coins.find((q) => q.symbol === e.trade.symbol);
      assert.ok(ingredients(c, r.t).list.every((q) => q.ok));
    }
  }
});

test("the money adds up", () => {
  const r = replay(5, 400);
  const s = r.summary();
  const open = [...r.open.values()];
  const held = open.reduce((a, o) => a + r.worth(o, r.priceOf(o.symbol)), 0);
  assert.ok(Math.abs(r.cash + held - s.equity) < 1e-6);
  assert.ok(Math.abs(s.equity - START_USD - s.pnl) < 1e-6);
  // Selling at once at the same price loses the fees and price impact.
  const b = open[0] || r.buys[0];
  assert.ok(r.worth(b, b.entry) < b.usd * 0.985);
});

test("a reload picks the same round up at the same second", () => {
  const a = replay(99, 500);
  const b = replay(99, 500);
  assert.deepEqual(a.buys, b.buys);
  assert.deepEqual(a.bars("PWE3D"), b.bars("PWE3D"));
  while (!b.done) b.step();
  assert.deepEqual(b.buys, replay(99, ROUND_S).buys);
});

test("candles have no gaps and hold their open and close", () => {
  const one = replay(3, 300).bars("PWEVVUE", 1);
  const min = replay(3, 300).bars("PWEVVUE", 60);
  assert.equal(one.length, 421);
  assert.equal(min.length, 8);
  assert.equal(min.at(-1).close, one.at(-1).close);
  assert.equal(
    Math.max(...min.map((r) => r.high)),
    Math.max(...one.map((r) => r.high)),
  );
  const rows = replay(3, 300).bars("PWEVVUE");
  rows.forEach((k, i) => {
    assert.ok(k.low <= Math.min(k.open, k.close));
    assert.ok(k.high >= Math.max(k.open, k.close));
    if (i) assert.equal(k.time - rows[i - 1].time, 5);
  });
});

test("30 and 60 minute rounds buy to the end too", () => {
  for (const len of [1800, 3600]) {
    const r = replay(12, len, len);
    assert.ok(r.done);
    assert.equal(r.open.size, 0);
    assert.ok(r.buys.at(-1).at > len - 600);
    assert.ok(r.cash > 0);
  }
});

test("only offered coins are bought, and a dropped one is still sold", () => {
  const one = replay(8, ROUND_S, ROUND_S, [[0, ["PWELOCK"]]]);
  assert.ok(one.buys.length >= 1, `${one.buys.length} buys of one coin`);
  assert.ok(one.buys.every((b) => b.symbol === "PWELOCK"));

  const r = new Round(8);
  while (!r.open.size) r.step();
  const [held] = r.open.keys();
  const from = r.t;
  r.offer(["PWE3D", "SAI"].filter((q) => q !== held));
  while (!r.done) r.step();
  assert.equal(r.open.size, 0);
  for (const b of r.buys.filter((q) => q.at > from))
    assert.ok(r.offered.includes(b.symbol));
  // The change of coins is part of what a reload replays.
  assert.deepEqual(replay(8, ROUND_S, ROUND_S, r.offers).buys, r.buys);
});

test("the trailing stop sells 30% under the highest price", () => {
  const trails = [5, 6, 7]
    .flatMap((seed) => replay(seed, ROUND_S).closed)
    .filter((c) => c.why === "trailing stop");
  assert.ok(trails.length >= 1);
  assert.equal(RULES.trailPct, 30);
  for (const c of trails) {
    const under = (1 - c.exit / c.peak) * 100;
    assert.ok(under >= 30 && under < 33, `${under.toFixed(1)}% under`);
  }
});

test("fees: about 3% for a buy and its sell, and they add up", () => {
  const r = replay(5, ROUND_S);
  const b = r.buys[0];
  const c = r.coins.find((q) => q.symbol === b.symbol);
  // Sold straight away at the price before our own push.
  const back = r.worth(b, c.price[b.at + 120]);
  const cost = (1 - back / b.usd) * 100;
  assert.ok(cost > 2.7 && cost < 3.3, `${cost.toFixed(2)}%`);
  const s = r.summary();
  assert.ok(s.fees > s.buys * 1.2, `${s.fees} for ${s.buys} buys`);
  // Cash is the start, plus what the trades made, never under zero.
  assert.ok(Math.abs(r.cash - START_USD - s.pnl) < 1e-6);
});

test("$300 covers about six $50 buys; the other coins wait for a sale", () => {
  const r = new Round(9);
  let most = 0;
  let short = 0;
  while (!r.done) {
    const free = r.canPay(LEAD);
    const events = r.step();
    // Nothing is bought without the money, unless a sale paid for it.
    if (!free && events.some((e) => e.type === "buy"))
      assert.ok(events.some((e) => e.type === "sell"));
    most = Math.max(most, r.open.size);
    if (!r.canPay(LEAD)) short++;
    assert.ok(r.cash >= 0);
  }
  assert.ok(r.buys.every((b) => b.usd === 50));
  assert.ok(most >= 5 && most < 10, `${most} at once`);
  assert.ok(short > 0);
});

test("PWE3D, the main coin, is set to climb the most, with pullbacks", () => {
  assert.equal(SYMBOLS[0], LEAD);
  for (const length of [900, 3600]) {
    let first = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { coins } = new Round(seed, length);
      const gain = coins.map((c) => c.price[120 + length] / c.price[120]);
      assert.ok(gain[0] > 1.5, `seed ${seed}: x${gain[0].toFixed(2)}`);
      if (gain[0] === Math.max(...gain)) first++;
      let peak = 0;
      let drop = 0;
      for (const p of coins[0].price.slice(120, 120 + length)) {
        peak = Math.max(peak, p);
        drop = Math.max(drop, 1 - p / peak);
      }
      assert.ok(drop > 0.1, "it pulls back too");
    }
    assert.ok(first >= 18, `the best in ${first} of 20 rounds of ${length}s`);
  }
});

test("PKWONE: $5,000 and $500 a buy; the $300 rounds stay as they were", () => {
  const a = ACCOUNTS.pkwone;
  const r = new Round(9, 900, undefined, a);
  assert.equal(r.cash, 5000);
  while (!r.done) r.step();
  const s = r.summary();
  assert.ok(r.buys.length > 5 && r.buys.every((b) => b.usd === 500));
  assert.ok(Math.abs(r.cash - 5000 - s.pnl) < 1e-6);
  assert.ok(Math.abs(s.equity - r.cash) < 1e-6);
  const again = replay(9, 400, 900, undefined, a);
  assert.equal(again.account, a);
  assert.deepEqual(
    again.buys.map((b) => [b.symbol, b.at]),
    r.buys.filter((b) => b.at <= 400).map((b) => [b.symbol, b.at]),
  );
  assert.equal(new Round(9).cash, START_USD);
});

test("green and white: buys green, sells white or red, as the chart shows it", () => {
  for (const barS of [1, 5, 30]) {
    const r = new Round(11, ROUND_S);
    r.setColors(barS);
    // The newest candle on the chart, as the screen colors it.
    const shade = (symbol) => {
      const c = shadeColors(r.bars(symbol, barS)).at(-1);
      if (c.level === 0) return "white";
      return GREEN.includes(c.color) ? "green" : "red";
    };
    let sold = 0;
    while (!r.done) {
      const held = [...r.open.keys()];
      const news = r.step();
      for (const { type, trade } of news) {
        const now = shade(trade.symbol);
        if (type === "buy") assert.equal(now, "green");
        else if (/candle/.test(trade.why)) {
          assert.equal(trade.why, `${now} candle`);
          assert.notEqual(now, "green");
          sold += now === "white";
        } else assert.match(trade.why, /stop loss|round over/);
      }
      if (r.t % 7 === 0)
        for (const s of held.filter((q) => r.open.has(q)))
          assert.equal(shade(s), "green", "held only while green");
    }
    assert.ok(sold > 5, `${sold} sold at white on ${barS}s`);
  }
});

test("green and white: fees don't sink a round on any candle size", () => {
  for (const barS of [1, 2, 5, 15, 30, 60, 300])
    for (const seed of [3, 17, 91]) {
      const r = replay(seed, 3600, 3600, undefined, undefined, [[0, barS]]);
      assert.ok(r.summary().pnl > 0, `${barS}s, seed ${seed}`);
    }
});

test("green and white: doesn't wait for the candle to close", () => {
  const r = replay(11, ROUND_S, ROUND_S, undefined, undefined, [[0, 30]]);
  assert.ok(r.buys.some((b) => b.at % 30 !== 29));
});

test("green and white can be switched during a round and survives a reload", () => {
  const r = new Round(5, 900);
  while (r.t < 300) r.step();
  r.setColors(5);
  while (r.t < 600) r.step();
  r.setColors(0);
  while (r.t < 700) r.step();
  const again = replay(5, 700, 900, r.offers, undefined, r.colorLog);
  assert.deepEqual(again.buys, r.buys);
  assert.deepEqual(again.colorLog, r.colorLog);
});

test("EMA cross: buys the cross or a finished pullback, sells by its rules", () => {
  const why = new Set();
  let again = 0;
  for (const barS of [1, 5, 30])
    for (const seed of [11, 12, 13]) {
      const r = new Round(seed, 3600);
      r.setColors(barS, "ema");
      // Where the price is against the two lines on the chart.
      const side = (symbol) => {
        const closes = r.bars(symbol, barS).map((q) => q.close);
        const lines = EMA_LENS.map((n) => emaSeries(closes, n).at(-1));
        const px = closes.at(-1);
        return px > Math.max(...lines) ? 1 : px < Math.min(...lines) ? -1 : 0;
      };
      const stops = new Map();
      while (!r.done) {
        for (const { type, trade } of r.step()) {
          const loss = trade.entry * 0.91;
          if (type === "buy") {
            assert.equal(side(trade.symbol), 1, "over both lines");
            again += trade.again;
          } else {
            why.add(trade.why);
            if (trade.why === "stop loss") assert.ok(trade.exit <= loss);
            else if (trade.why !== "round over") assert.ok(trade.exit > loss);
            if (trade.why === "EMA cross down")
              assert.equal(side(trade.symbol), -1, "under both lines");
            stops.delete(trade.symbol);
          }
        }
        for (const s of r.open.keys()) {
          const { price } = r.stopOf(s);
          assert.ok(price < r.priceOf(s), "over its stop while held");
          assert.ok(price >= (stops.get(s) || 0) - 1e-15, "never moves down");
          stops.set(s, price);
          if (r.t % 50 === 0) assert.notEqual(side(s), -1);
        }
      }
    }
  assert.ok(again > 0);
  assert.deepEqual([...why].sort(), [
    "EMA cross down",
    "round over",
    "stop loss",
    "trailing stop",
  ]);
});

test("climbs: held to 50% back, sold under it, and turning up from 38-50%", () => {
  const last = (...p) => climbs(p).at(-1);
  assert.equal(last(100, 104).stop, 0, "too small a climb");
  assert.equal(last(100, 120).stop, 110);
  assert.equal(last(100, 120, 111).broke, false);
  assert.equal(last(100, 120, 109).broke, true);
  assert.equal(last(100, 120, 111, 112).again, false, "not turned up yet");
  assert.equal(last(100, 120, 111, 115).again, true);
  assert.equal(last(100, 120, 114, 118).again, false, "under 38.2% back");
  // A new high: the next climb starts at the pullback's low.
  assert.equal(last(100, 120, 111, 131).stop, 121);
});

test("EMA cross: a reload keeps the rule, and old rounds stay green and white", () => {
  const r = new Round(5, 900);
  r.setColors(5);
  while (r.t < 300) r.step();
  r.setColors(5, "ema");
  while (r.t < 700) r.step();
  const again = replay(5, 700, 900, r.offers, undefined, r.colorLog);
  assert.equal(again.rule, "ema");
  assert.deepEqual(again.buys, r.buys);
  // A log saved before the EMA cross has no rule in it.
  const old = replay(5, 300, 900, r.offers, undefined, [[0, 5]]);
  assert.deepEqual(
    old.buys,
    replay(5, 300, 900, r.offers, undefined, r.colorLog).buys,
  );
});
