import test from "node:test";
import assert from "node:assert/strict";
import * as ob from "../js/onboard.js";
import { LIMITS } from "../js/livecap.js";
import { STRATEGIES } from "../js/strategies.js";

const A = { money: "practice", loss: "low", pace: "quick", coins: "trending" };
const every = () => {
  const out = [{}];
  for (const q of ob.QUESTIONS)
    out.splice(
      0,
      out.length,
      ...out.flatMap((a) => q.options.map((o) => ({ ...a, [q.key]: o.key }))),
    );
  return out;
};
function box(init = {}) {
  const m = new Map(
    Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]),
  );
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    read: (k) => JSON.parse(m.get(k) ?? "null"),
  };
}

test("four questions or fewer, practice first", () => {
  assert.ok(ob.QUESTIONS.length <= 4);
  assert.equal(ob.QUESTIONS[0].options[0].key, "practice");
});

test("every set of answers gives a known strategy inside the limits", () => {
  assert.equal(every().length, 24);
  for (const a of every()) {
    const p = ob.planFor(a);
    assert.ok(STRATEGIES[p.strategy], p.strategy);
    assert.ok(p.tradeUsd * p.maxOpen <= p.dayUsd);
    for (const [k, v] of Object.entries(p.live)) {
      assert.ok(v <= LIMITS[k].def, `${k} is not over Live's default`);
      assert.ok(v >= LIMITS[k].min);
    }
    const s = box();
    ob.apply(a, s);
    assert.equal(s.read("pwe.practice"), true);
    assert.equal(s.read("pwe.signals").auto, false);
    assert.equal(s.read("pwe.rug").on, true);
    assert.equal(s.read("pwe.mevGuard"), true);
    assert.equal(s.read("pwe.maxLoss"), true);
    assert.equal(s.m.has("pwe.live.limits"), a.money === "real");
  }
});

test("missing or made-up answers save nothing", () => {
  for (const a of [
    {},
    null,
    { ...A, loss: "all" },
    { ...A, coins: undefined },
  ]) {
    const s = box();
    assert.equal(ob.planFor(a), null);
    assert.equal(ob.apply(a, s), false);
    assert.equal(s.m.size, 0);
  }
});

test("real SOL limits only go down", () => {
  const plan = ob.planFor({ ...A, money: "real", loss: "high" });
  const low = ob.liveLimits(plan, {
    perTrade: 0.02,
    dailyLoss: 0.05,
    stopPct: 10,
  });
  assert.equal(low.perTrade, 0.02);
  assert.equal(low.dailyLoss, 0.05);
  assert.equal(low.stopPct, 10);
  const big = ob.liveLimits(plan, { perTrade: 0.25, dailyLoss: 1, maxOpen: 3 });
  assert.deepEqual([big.perTrade, big.dailyLoss, big.maxOpen], [0.05, 0.15, 2]);
});

test("leaving puts the old settings back, also after changed answers", () => {
  const before = {
    "pwe.book": "pakwone",
    "pwe.strategy": "elliott",
    "pwe.rugOnly": true,
    "pwe.signals": { auto: true, maxOpen: 5, sizeSol: "0.4" },
    "pwe.live.limits": { perTrade: 0.2, dailyLoss: 0.8 },
  };
  const s = box(before);
  ob.apply({ ...A, money: "real", loss: "low" }, s);
  assert.equal(s.read("pwe.live.limits").dailyLoss, 0.05);
  ob.apply({ ...A, money: "real", loss: "high" }, s);
  assert.equal(s.read("pwe.live.limits").dailyLoss, 0.15);
  ob.apply(A, s);
  assert.deepEqual(s.read("pwe.live.limits"), before["pwe.live.limits"]);
  ob.leave(s);
  before["pwe.signals"].auto = false; // Auto never comes back on by itself
  assert.deepEqual(
    Object.fromEntries([...s.m].map(([k, v]) => [k, JSON.parse(v)])),
    before,
  );
});

test("Auto starts only from the button: once, within five minutes", () => {
  const s = box();
  assert.equal(ob.takeGo(s, 1e12), false);
  ob.apply(A, s, 1e12);
  assert.equal(ob.takeGo(s, 1e12 + 1000), true);
  assert.equal(ob.takeGo(s, 1e12 + 1000), false);
  ob.apply(A, s, 1e12);
  assert.equal(ob.takeGo(s, 1e12 + 6 * 60_000), false);
});

test("daily stop: wins don't buy room, open money counts as lost", () => {
  const now = new Date(2026, 11, 24, 12).getTime();
  const at = new Date(now).toISOString();
  const old = new Date(now - 30 * 3600_000).toISOString();
  const plan = ob.planFor(A); // $25 a day
  const use = ob.dayUse({
    now,
    closed: [
      { closedAt: at, pnlUsd: -8 },
      { closedAt: at, pnlUsd: 40 },
      { closedAt: at, pnlUsd: null },
      { closedAt: old, pnlUsd: -500 },
    ],
    open: [{ costUsd: 10 }],
    pending: 2,
  });
  assert.deepEqual(use, { lost: 8, net: 32, atRisk: 12 });
  assert.equal(ob.room(plan, use), 5);
  assert.equal(ob.doneToday(plan, use), false);
  assert.equal(ob.doneToday(plan, { ...use, lost: 24 }), true);
  assert.equal(ob.room(plan, { lost: 30, atRisk: 0 }), 0);
});
