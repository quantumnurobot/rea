import test from "node:test";
import assert from "node:assert/strict";
import * as fx from "../js/forex.js";

const usd = {
  USD: 1,
  EUR: 1.07,
  GBP: 1.27,
  AUD: 0.65,
  NZD: 0.54,
  CAD: 1 / 1.44,
  CHF: 1 / 0.87,
  JPY: 1 / 160,
};
const P = fx.pairOf;
const near = (a, b, e = 1e-6) =>
  assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test("seven majors and 21 minors, named the way forex names them", () => {
  const ids = (major) =>
    fx.PAIRS.filter((p) => p.major === major).map((p) => p.id);
  assert.deepEqual(ids(true).sort(), [
    "AUDUSD",
    "EURUSD",
    "GBPUSD",
    "NZDUSD",
    "USDCAD",
    "USDCHF",
    "USDJPY",
  ]);
  assert.equal(ids(false).length, 21);
  for (const id of ["EURGBP", "EURJPY", "GBPJPY", "EURCHF", "AUDJPY", "AUDNZD"])
    assert.ok(ids(false).includes(id), id);
  assert.equal(P("GBPJPY").pip, 0.01);
  assert.equal(P("EURGBP").pip, 0.0001);
});

test("prices of minors come from their two dollar prices", () => {
  near(fx.midOf(P("EURGBP"), usd), 1.07 / 1.27);
  near(fx.midOf(P("GBPJPY"), usd), 203.2);
  const q = fx.quoteOf(P("EURUSD"), usd);
  near(q.ask - q.bid, 0.0001);
  assert.equal(fx.quoteOf(P("NZDUSD"), { USD: 1 }), null);
});

test("pip value, margin and risk size in dollars", () => {
  const o = { pair: P("EURUSD"), side: "long", lots: 1, stopPips: 20 };
  const p = fx.plan(o, usd);
  near(p.pipUsd, 10);
  near(p.margin, 2140);
  near(p.riskUsd, 200);
  near(fx.plan({ ...o, pair: P("USDJPY") }, usd).pipUsd, 6.25);
  const lots = fx.lotsForRisk(
    { pair: P("EURUSD"), balance: 10_000, riskPct: 1, stopPips: 20 },
    usd,
  );
  assert.equal(lots, 0.5);
});

test("long and short mirror each other and both pay the spread", () => {
  const go = (side, to) => {
    const pair = P("EURUSD");
    const { acct } = fx.openTrade(
      fx.newAccount(),
      { pair, side, lots: 1, stopPips: 0, targetPips: 0 },
      usd,
      0,
    );
    return fx.closeTrade(acct, 1, { ...usd, EUR: to }, 1).trade;
  };
  near(go("long", 1.072).profit, 190);
  near(go("short", 1.072).profit, -210);
  near(go("short", 1.068).profit, 190);
  near(go("short", 1.068).pips, 19);
  near(go("long", 1.07).profit, -10);
});

test("stops fill at the price seen, targets at the target, both ways", () => {
  const at = (side, eur) => {
    const { acct } = fx.openTrade(
      fx.newAccount(),
      { pair: P("EURUSD"), side, lots: 0.1, stopPips: 20, targetPips: 30 },
      usd,
      0,
    );
    return fx.settle(acct, { ...usd, EUR: eur }, 1).done[0];
  };
  assert.equal(at("long", 1.07), undefined);
  assert.equal(at("short", 1.071), undefined);
  const jump = at("long", 1.06);
  assert.equal(jump.why, "stop");
  assert.ok(jump.pips < -90, "a jump past the stop costs more");
  near(at("long", 1.08).pips, 30);
  near(at("short", 1.06).pips, 30);
  assert.equal(at("short", 1.0725).why, "stop");
  // No price for the pair: nothing is closed.
  const { acct } = fx.openTrade(
    fx.newAccount(),
    { pair: P("EURUSD"), side: "long", lots: 0.1, stopPips: 20 },
    usd,
    0,
  );
  assert.equal(fx.settle(acct, { USD: 1 }, 1).done.length, 0);
});

test("orders that make no sense are refused", () => {
  const bad = (o, why) =>
    assert.throws(
      () =>
        fx.openTrade(
          fx.newAccount(),
          { pair: P("EURUSD"), side: "long", lots: 0.1, stopPips: 20, ...o },
          usd,
          0,
        ),
      why,
    );
  bad({ lots: 0 }, /0\.01 to 100/);
  bad({ lots: NaN }, /0\.01 to 100/);
  bad({ stopPips: 0.5 }, /wider/);
  bad({ stopPips: 20_000 }, /out of range/);
  bad({ targetPips: -5 }, /negative/);
  bad({ lots: 10 }, /margin/);
  bad({ side: "up" }, /long or short/);
});

test("the account closes out before it goes far below zero", () => {
  const { acct } = fx.openTrade(
    fx.newAccount(),
    { pair: P("EURUSD"), side: "long", lots: 4, stopPips: 0, targetPips: 0 },
    usd,
    0,
  );
  const r = fx.settle(acct, { ...usd, EUR: 1.0545 }, 1);
  assert.equal(r.done[0].why, "margin close-out");
  assert.equal(r.acct.open.length, 0);
  near(r.acct.balance, 10_000 + r.done[0].profit);
});

test("unreadable saved accounts start fresh", () => {
  assert.equal(fx.readAccount(null).balance, 10_000);
  assert.equal(fx.readAccount({ balance: "x" }).balance, 10_000);
  const a = { ...fx.newAccount(), balance: 5 };
  assert.equal(fx.readAccount(a).balance, 5);
});

const bar = (time, open, high, low, close) => ({
  time,
  open,
  high,
  low,
  close,
});
test("minor candles are grouped from finer ones, with a silent leg held", () => {
  const eur = [
    bar(0, 1.0, 1.2, 1.0, 1.1),
    bar(60, 1.1, 1.1, 1.0, 1.0),
    bar(300, 1.0, 1.0, 1.0, 1.0),
  ];
  const gbp = [bar(0, 2, 2, 2, 2), bar(300, 2, 2.5, 2, 2.5)];
  const out = fx.crossCandles(eur, gbp, 300);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0], bar(0, 0.5, 0.55, 0.5, 0.5));
  assert.deepEqual(out[1], bar(300, 0.5, 0.5, 0.4, 0.4));
  const inv = fx.inUsd(P("USDJPY"), [bar(0, 160, 200, 100, 125)])[0];
  assert.deepEqual(inv, bar(0, 1 / 160, 0.01, 0.005, 0.008));
});

test("a live price moves the last candle, then starts the next", () => {
  const rows = [bar(0, 1, 1, 1, 1)];
  fx.pushPrice(rows, 1.2, 30, 60);
  assert.deepEqual(rows, [bar(0, 1, 1.2, 1, 1.2)]);
  fx.pushPrice(rows, 1.1, 61, 60);
  assert.deepEqual(rows[1], bar(60, 1.2, 1.2, 1.1, 1.1));
});

test("the rule check counts both directions, after the spread", () => {
  const wave = Array.from({ length: 600 }, (_, i) => {
    const y = (k) => 1.07 + 0.01 * Math.sin(k / 25);
    const [a, b] = [y(i - 1), y(i)];
    return bar(i * 60, a, Math.max(a, b) + 0.0002, Math.min(a, b) - 0.0002, b);
  });
  for (const id of Object.keys(fx.RULES)) {
    const r = fx.checkRule(id, wave, P("EURUSD"));
    assert.equal(r.candles, 600);
    assert.ok(r.any.n > 500, id);
  }
  const r = fx.checkRule("ema", wave, P("EURUSD"));
  assert.ok(r.n > 3 && r.winPct > 50, "a smooth wave suits a cross");
  assert.equal(fx.checkRule("ema", wave.slice(0, 10), P("EURUSD")).n, 0);
});
