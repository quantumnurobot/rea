import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const fomo = await import("../js/fomo.js");
const pp = await import("../js/propicks.js");
const tc = await import("../js/tradecard.js");

const snap = JSON.parse(
  readFileSync(new URL("../data/fomo.json", import.meta.url), "utf8"),
);
const T0 = Date.parse(snap.fetchedAt);

test("the snapshot file has traders with Solana wallets, a board and entries", () => {
  const pros = fomo.fomoPros(snap);
  assert.ok(pros.length >= 10);
  assert.ok(
    pros.every(
      (p) =>
        p.fomo && p.wallets.length === 1 && /FOMO top trader/.test(p.record),
    ),
  );
  assert.ok(snap.trending.length && snap.entries.length);
});

test("FOMO bonus is full when fresh, fades, then stops", () => {
  const mint = snap.entries[0].mint;
  const fresh = fomo.fomoSignals(snap, mint, T0 + 60_000);
  const mid = fomo.fomoSignals(snap, mint, T0 + 6 * 3600_000);
  const old = fomo.fomoSignals(snap, mint, T0 + 24 * 3600_000);
  assert.ok(fresh.bonus > mid.bonus && mid.bonus > 0 && old.bonus === 0);
  assert.match(fresh.reasons.join(" "), /FOMO traders bought/);
  assert.equal(fomo.fomoSignals(snap, "NotListed", T0).bonus, 0);
});

test("FOMO signals lift a coin in Pro picks and show in its reasons", () => {
  const e = snap.entries[0];
  const pair = {
    token: { address: e.mint, symbol: e.symbol },
    marketCap: 900e3,
    liquidity: 80e3,
    createdAt: new Date(T0 - 3 * 86400e3).toISOString(),
    txns: { m5: { buys: 5, sells: 5 }, h1: { buys: 60, sells: 40 } },
    volume: { h24: 500e3 },
    change: { m5: 1, h1: 5 },
  };
  const plain = pp.rankProPicks([pair], new Map(), { now: T0 })[0];
  const boosted = pp.rankProPicks([pair], new Map(), {
    now: T0 + 60_000,
    fomo: snap,
  })[0];
  assert.ok(boosted.score > plain.score);
  assert.ok(boosted.reasons.some((r) => /FOMO/.test(r)));
});

test("Raydium pool info becomes LP-burn and TVL lines", () => {
  const r = tc.raydiumFromApi({
    success: true,
    data: {
      count: 2,
      data: [
        {
          type: "Standard",
          tvl: 84000.5,
          burnPercent: 100,
          openTime: "1765500000",
          day: { volume: 250000 },
        },
      ],
    },
  });
  assert.equal(r.burnPct, 100);
  assert.equal(r.openTime, 1765500000 * 1000);
  const flags = tc.raydiumFlags(r);
  assert.equal(flags[0].level, "ok");
  assert.match(flags[1].text, /TVL \$84,001, 24h volume \$250,000/);
  assert.equal(
    tc.raydiumFlags(
      tc.raydiumFromApi({ data: { data: [{ burnPercent: 10 }] } }),
    )[0].level,
    "bad",
  );
  assert.equal(tc.raydiumFromApi({ data: { data: [] } }), null);
});
