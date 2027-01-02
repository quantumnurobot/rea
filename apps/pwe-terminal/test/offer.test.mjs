import test from "node:test";
import assert from "node:assert/strict";
import {
  Migrated,
  OFFER,
  OFFER_WHY,
  isOfferBuy,
  migratedIn,
  offerCoins,
  offerSignal,
  coinLink,
  simLink,
  setups,
  worthReading,
} from "../js/offer.js";
import { PRIME } from "../js/primeswing.js";

const NOW = Date.parse("2026-12-29T18:00:00Z");
const ago = (h) => new Date(NOW - h * 3_600_000).toISOString();
const coin = (address, more = {}) => ({
  pool: `${address}-pool`,
  token: { address, symbol: address },
  liquidity: 50_000,
  ...more,
});

test("migrated means graduated within the last day, newest first", () => {
  const list = [
    { id: "old", graduatedAt: ago(25) },
    { id: "b", graduatedAt: ago(20) },
    { id: "curve" },
    { id: "a", graduatedAt: ago(0.2) },
    { id: "bad", graduatedAt: "soon" },
    null,
  ];
  assert.deepEqual(
    migratedIn(list, NOW).map((x) => x.mint),
    ["a", "b"],
  );
  assert.deepEqual(migratedIn({ message: "rate limited" }, NOW), []);
});

test("a migrated coin is remembered until its day is over", () => {
  const m = new Migrated();
  m.add([{ id: "a", graduatedAt: ago(1) }], NOW);
  m.add([], NOW + 3_600_000);
  assert.deepEqual(m.mints(), ["a"]);
  m.add([], NOW + 24 * 3_600_000);
  assert.deepEqual(m.mints(), []);
});

test("PWE coins, thin pools and doubles stay out", () => {
  const out = offerCoins({
    migrated: [
      coin("m1"),
      coin("thin", { liquidity: OFFER.minLiq - 1 }),
      coin("PWE3D"),
    ],
    trending: [coin("m1"), coin("t1"), coin("PWE3D"), { placeholder: true }],
    blocked: (a) => a === "PWE3D",
  });
  assert.deepEqual(
    out.map((p) => [p.token.address, p.area]),
    [
      ["m1", "migrated"],
      ["t1", "trending"],
    ],
  );
});

test("only its own reason counts as its buy", () => {
  assert.ok(isOfferBuy(`${OFFER_WHY}: 🌊 PWE Elliott Wave, not chasing`));
  assert.ok(!isOfferBuy("Auto practice buy on ⚡ Flow"));
});

test("coins that already ran or barely trade aren't read", () => {
  assert.ok(worthReading({ change: { h1: 3 }, volume: { h1: 9000 } }));
  assert.ok(worthReading({ volume: {} })); // unknown: the candles decide
  assert.ok(!worthReading({ change: { h1: 40 }, volume: { h1: 90_000 } }));
  assert.ok(!worthReading({ change: { h1: 3 }, volume: { h1: 100 } }));
});

// One-minute candles that end just before `NOW`.
const minutes = (closes, volume = 1000) =>
  closes.map((close, i) => {
    const open = i ? closes[i - 1] : close;
    return {
      time: NOW / 1000 - 60 * (closes.length - i),
      open,
      close,
      high: Math.max(open, close) * 1.01,
      low: Math.min(open, close) * 0.99,
      volume,
    };
  });
const opts = { now: NOW, capPct: 15, costPct: 3 };

test("no buy without history, trading, or while it runs away", () => {
  const flat = Array.from({ length: 70 }, (_, i) => 1 + 0.01 * (i % 2));
  const why = (rows, o = opts) => {
    const s = offerSignal(rows, o);
    assert.equal(s.buy, false);
    return s.why;
  };
  assert.match(why([]), /no candles/);
  assert.match(why(minutes(flat.slice(0, 10))), /too few|too little/);
  assert.match(why(minutes(flat, 10)), /too little trading/);
  assert.match(
    why(minutes(flat), { ...opts, now: NOW + 600_000 }),
    /no trades in the last/,
  );
  assert.match(why(minutes(flat.map((v, i) => v * 1.01 ** i))), /already \+/);
});

test("a calm coin breaking out is bought with targets above and a stop below", () => {
  // Quiet range, then swings widen and the last candle closes over it.
  const c = Array.from({ length: 80 }, (_, i) =>
    i < 66 ? 1 + 0.006 * (i % 2) : 1 + 0.02 * (i % 2),
  );
  c[79] = 1.045;
  const s = offerSignal(minutes(c), opts);
  assert.ok(s.buy, s.why);
  const { entry, tp1, tp2, tp3, stop } = s.plan;
  assert.ok(stop < entry && entry < tp1 && tp1 < tp2 && tp2 < tp3);
});

// Quiet, then a slow climb whose last candle breaks 🔱 Prime Swing Pro's band.
const climb = () => [
  ...Array.from({ length: 70 }, (_, i) => 1 + 0.012 * (i % 2)),
  1.02,
  1.045,
];

test("🔱 Prime Swing Pro counts as a setup, with his own numbers", () => {
  const rows = minutes(climb());
  const has = (prime) =>
    setups(rows, { prime }).some(([key]) => key === "primeswing");
  assert.ok(has(PRIME));
  assert.ok(!has(null));
  assert.ok(!has({ ...PRIME, minBandPct: 30 })); // a band this wide isn't broken
});

test("a setup still counts two candles later, not three", () => {
  const later = (n) => {
    const c = climb();
    return minutes([...c, ...Array.from({ length: n }, () => c.at(-1))]);
  };
  const s = (n, more = {}) => offerSignal(later(n), { ...opts, ...more });
  assert.ok(s(0).buy, s(0).why);
  assert.ok(s(2).buy, s(2).why);
  assert.match(s(3).why, /no buy setup yet/);
});

test("a leftover ?sim=1 doesn't take a real coin back to made-up ones", () => {
  const at = (search, hash = "") => ({ search, hash });
  assert.ok(simLink(at("?sim=1")));
  assert.ok(simLink(at("?sim=1", "#pool=0x1")));
  assert.ok(!simLink(at("", "#chain=solana&pool=CJ3")));
  assert.ok(!simLink(at("?sim=1", "#chain=solana&pool=CJ3")));
  assert.ok(!simLink(at("?sim=1"), true)); // the offer setting is running
  assert.equal(coinLink("?sim=1", "solana", "CJ3"), "#chain=solana&pool=CJ3");
  assert.equal(
    coinLink("?book=denise&sim=1&view=chart", "base", "0x1"),
    "?book=denise&view=chart#chain=base&pool=0x1",
  );
});
