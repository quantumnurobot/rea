import test from "node:test";
import assert from "node:assert/strict";
import { finishPlan } from "../js/planorder.js";
import {
  KEEP_AT,
  MOST_BAD,
  PARTS,
  addDrop,
  scorePlan,
} from "../js/planscore.js";

const check = finishPlan({ entry: 1, tps: [1.2, 1.4, 1.6], chartStop: 0.9 });
const good = {
  check,
  px: 1,
  entry: 1,
  stop: check.stop,
  tp1: 1.2,
  strategy: { ok: true },
  crowd: [{ state: "good" }, { state: "good" }, { state: "unknown" }],
  rug: { known: true, fails: [] },
  crash: 0.05,
};
const part = (r, key) => r.parts.find((p) => p.key === key);

test("the parts add up to 100", () => {
  assert.equal(
    Object.values(PARTS).reduce((t, p) => t + p.max, 0),
    100,
  );
});

test("a good plan is a KEEP, a weak one is not", () => {
  const r = scorePlan(good);
  assert.equal(r.verdict, "keep");
  assert.ok(r.points >= 90, String(r.points));
  assert.equal(r.read, 100);
  assert.match(r.why, /^Strongest part/);
  const weak = scorePlan({
    ...good,
    px: 1.19,
    strategy: { ok: false, why: "no buy" },
    crowd: [{ state: "bad" }, { state: "weak" }],
  });
  assert.equal(weak.verdict, "drop");
  assert.ok(weak.points < KEEP_AT);
  assert.match(weak.why, /^Weakest part/);
});

test("deal-breakers win over the points", () => {
  for (const [more, re] of [
    [{ rugged: true }, /rug alarm/],
    [{ crash: 0.5 }, /50% chance of a crash/],
    [{ rug: { known: true, fails: ["mint open"] } }, /mint open/],
    [{ px: check.stop }, /at the stop loss/],
    [
      { check: finishPlan({ entry: 1, tps: [1.01, 1.02, 1.03] }) },
      /isn't worth it/,
    ],
  ]) {
    const r = scorePlan({ ...good, ...more });
    assert.equal(r.verdict, "drop");
    assert.ok(r.points <= MOST_BAD);
    assert.match(r.why, re);
  }
});

test("what can't be read is left out, and too little gives no verdict", () => {
  const r = scorePlan({ ...good, strategy: null, crowd: [] });
  assert.equal(part(r, "crowd").points, null);
  assert.equal(r.read, 70);
  assert.equal(r.verdict, "keep");
  const none = scorePlan({ px: 1, entry: 1, stop: 0.9, tp1: 1.2 });
  assert.equal(none.verdict, "");
  assert.equal(none.points, null);
});

test("price: late before a buy, fine while holding", () => {
  assert.equal(part(scorePlan({ ...good, px: 1.2 }), "price").points, 0);
  const held = scorePlan({ ...good, px: 1.2, held: true });
  assert.equal(part(held, "price").points, PARTS.price.max);
  assert.equal(part(held, "strategy").points, null);
});

test("safety: a failed rug check gives none", () => {
  const r = scorePlan({ ...good, rug: { known: true, fails: ["mint open"] } });
  assert.equal(part(r, "safety").points, 0);
  assert.equal(part(r, "safety").why, "mint open");
});

test("the verdict doesn't flip around the line", () => {
  // Find a price where the points sit on the line.
  let on = null;
  const base = { ...good, strategy: { ok: false }, crowd: [{ state: "bad" }] };
  for (let px = 1; px < 1.2 && !on; px += 0.001) {
    const r = scorePlan({ ...base, px });
    if (Math.abs(r.points - KEEP_AT) <= 2) on = px;
  }
  assert.ok(on);
  const at = { ...base, px: on };
  assert.equal(scorePlan(at, "keep").verdict, "keep");
  assert.equal(scorePlan(at, "drop").verdict, "drop");
});

test("dropped coins: newest kept", () => {
  let d = {};
  for (let i = 0; i < 5; i++) d = addDrop(d, `c${i}`, i, 3);
  assert.deepEqual(Object.keys(d).sort(), ["c2", "c3", "c4"]);
});
