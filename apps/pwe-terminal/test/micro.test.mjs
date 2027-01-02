import { test } from "node:test";
import assert from "node:assert/strict";
import { microStrategy, microRead } from "../js/strategies.js";

const NOW = Date.UTC(2026, 11, 20, 15, 0, 0);
const at = (secAgo) => new Date(NOW - secAgo * 1000).toISOString();
let id = 0;
const tr = (secAgo, kind, usd, priceUsd, wallet) => ({
  id: `t${id++}`,
  time: at(secAgo),
  kind,
  usd,
  priceUsd,
  wallet: wallet || `w${id}`,
});

// Quiet 3 minutes around $1.00, then a burst of 6 buyers breaking to $1.06.
function launch({ burstPrice = 1.06, buyers = 6, sells = 0 } = {}) {
  const t = [];
  for (let s = 200; s > 35; s -= 15)
    t.push(tr(s, "buy", 20, 1 + (s % 2) * 0.01));
  for (let i = 0; i < buyers; i++)
    t.push(tr(25 - i * 3, "buy", 150, burstPrice));
  for (let i = 0; i < sells; i++) t.push(tr(10, "sell", 400, burstPrice));
  return t;
}
const safe = { pass: true, fails: [], ok: ["mint revoked"] };

test("Micro: burst + breakout + safety on a fresh launch = BUY", () => {
  const r = microStrategy({
    trades: launch(),
    now: NOW,
    ageMin: 5,
    safety: safe,
    dev: "bought",
    score: 70,
  });
  assert.equal(r.buy, true, JSON.stringify(r.steps));
  assert.ok(r.plan.stop < r.plan.entry && r.plan.tp1 > r.plan.entry);
});

test("Micro: unsafe coin or dev sold never buys", () => {
  assert.equal(
    microStrategy({
      trades: launch(),
      now: NOW,
      ageMin: 5,
      safety: { pass: false, fails: ["mint on"] },
    }).buy,
    false,
  );
  assert.equal(
    microStrategy({
      trades: launch(),
      now: NOW,
      ageMin: 5,
      safety: safe,
      dev: "sold",
    }).buy,
    false,
  );
});

test("Micro: waits for safety, needs a burst, skips old coins and chases", () => {
  assert.equal(
    microStrategy({ trades: launch(), now: NOW, ageMin: 5 }).buy,
    false,
  );
  assert.equal(
    microStrategy({
      trades: launch({ buyers: 2 }),
      now: NOW,
      ageMin: 5,
      safety: safe,
    }).buy,
    false,
  );
  assert.equal(
    microStrategy({
      trades: launch({ sells: 3 }),
      now: NOW,
      ageMin: 5,
      safety: safe,
    }).buy,
    false,
  );
  assert.equal(
    microStrategy({ trades: launch(), now: NOW, ageMin: 90, safety: safe }).buy,
    false,
  );
  assert.equal(
    microStrategy({
      trades: launch({ burstPrice: 1.4 }),
      now: NOW,
      ageMin: 5,
      safety: safe,
    }).buy,
    false,
  );
});

test("microRead: range high from before the burst", () => {
  const r = microRead(launch(), NOW);
  assert.equal(r.rangeHigh, 1.01);
  assert.equal(r.burstHigh, 1.06);
  assert.equal(r.buyers, 6);
});
