// 🧪 The 12 practices: the table, the numbers behind it and the run clock.
import test from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= {
  getItem: () => null,
  setItem() {},
  removeItem() {},
};
const P = await import("../js/practices.js");
const C = await import("../js/practiceclock.js");
const { PRACTICES, practice, read, results } = P;

test("12 practices, four per role, each with its own category", () => {
  assert.equal(PRACTICES.length, 12);
  for (const role of Object.keys(P.ROLES))
    assert.equal(PRACTICES.filter((p) => p.role === role).length, 4);
  assert.equal(new Set(PRACTICES.map((p) => p.category)).size, 12);
  assert.equal(new Set(PRACTICES.map((p) => p.id)).size, 12);
});

test("15, 30 and 60 minutes hold 45, 90 and 180 results per choice", () => {
  assert.deepEqual(P.LENGTHS_MIN.map(P.stepsIn), [45, 90, 180]);
});

test("every practice gives finite numbers, the same for the same seed", () => {
  for (const p of PRACTICES) {
    const rows = results(p, 42, 0, 45);
    assert.deepEqual(results(p, 42, 20, 45), rows.slice(20), p.id);
    assert.notDeepEqual(results(p, 43, 0, 45), rows, p.id);
    const r = read(p, rows);
    assert.equal(r.arms.length, p.arms.length);
    for (const a of r.arms)
      assert.ok([a.mean, ...a.extra].every(Number.isFinite), p.id);
  }
});

test("no reading before 15 results", () => {
  const p = practice("pool");
  assert.equal(read(p, results(p, 1, 0, P.FEW - 1)).state, "few");
  assert.equal(read(p, []).arms[0].mean, null);
  assert.equal(read(p, results(p, 1, 0, P.FEW)).state, "clear");
});

test("when the choices are truly equal, few readings name a winner", () => {
  for (const p of PRACTICES.filter((x) => x.draw)) {
    let equal = 0;
    let fooled = 0;
    for (let seed = 1; seed <= 400; seed++) {
      if (P.hiddenOf(p, seed).best.length < p.arms.length) continue;
      equal++;
      if (read(p, results(p, seed, 0, 45)).state === "clear") fooled++;
    }
    assert.ok(equal > 80, `${p.id}: ${equal} equal rounds`);
    assert.ok(fooled / equal < 0.13, `${p.id}: ${fooled} of ${equal}`);
  }
});

test("an hour finds more real differences than 15 minutes", () => {
  const found = (steps) => {
    let n = 0;
    for (const id of ["story", "posttime"])
      for (let seed = 1; seed <= 200; seed++) {
        const p = practice(id);
        const c = P.check(p, seed, read(p, results(p, seed, 0, steps)));
        if (c.truth !== "no real difference" && c.result === "right") n++;
      }
    return n;
  };
  assert.ok(found(180) > found(45) * 1.2);
});

test("pool: the price move follows the pool's own arithmetic", () => {
  const p = practice("pool");
  // Undo the drift: with $360 a side a $100 buy moves the price by 63%.
  const mean = read(p, results(p, 5, 0, 180)).arms.map((a) => a.mean);
  assert.ok(mean[0] > 55 && mean[0] < 85, String(mean[0]));
  assert.ok(mean[0] > mean[1] && mean[1] > mean[2]);
});

test("a rug sold after the crash returns almost nothing", () => {
  const price = new Float64Array(7201).fill(1);
  price.fill(0.03, 100);
  const coin = { price, liquidity: (i) => (i > 100 ? 14 : 720) };
  const t = P.tradeCoin(
    coin,
    { usd: 30, at: 0, rule: ({ px, bought }) => px < bought * 0.6 },
    () => 0.5,
  );
  assert.ok(t.net < -29 && t.net > -33, String(t.net));
  // Flat price: only the costs are lost.
  price.fill(1);
  const flat = P.tradeCoin(
    { price, liquidity: () => 1e9 },
    { usd: 30, at: 0, rule: () => false },
    () => 0.5,
  );
  assert.ok(flat.net < -2 && flat.net > -3, String(flat.net));
});

test("rugs: check first avoids most rugs and also misses good coins", () => {
  const p = practice("rugs");
  const [first, all] = read(p, results(p, 9, 0, 180)).arms;
  assert.ok(first.extra[0] > 60 && first.extra[1] > 0);
  assert.deepEqual(all.extra.slice(0, 2), [0, 0]);
});

test("records: tally, hidden answer and CSV", () => {
  const p = practice("story");
  const log = [1, 2, 3].map((seed) =>
    P.record(p, seed, 15, results(p, seed, 0, 45), 0),
  );
  const t = P.tally(p, log);
  assert.equal(t.rounds, 3);
  assert.equal(t.results, 135);
  assert.equal(t.wins[0] + t.wins[1] + t.close, 3);
  assert.equal(t.checked, 3);
  assert.equal(
    P.record(practice("pool"), 1, 15, results(practice("pool"), 1, 0, 45), 0)
      .check,
    undefined,
  );
  const csv = P.toCsv(log).trim().split("\n");
  assert.equal(csv.length, 1 + 3 * 2 * 2); // choices x measures
  assert.match(csv[1], /^1970-01-01T00:00:00.000Z,Creator,Test two stories/);
  assert.match(csv[1], /simulated: made-up buyers,15,45,Story A/);
});

test("clock: rounds, speed and the loop", () => {
  const run = C.startRun({ minutes: 30, loop: true, seed: 7, now: 0 });
  assert.equal(C.clock(run, 60_000).left, 1740);
  assert.equal(C.clock(run, 1_799_000).done, false);
  assert.equal(C.clock(run, 1_800_000).done, true);
  // A change of speed keeps the time already run.
  const fast = C.setSpeed(run, 60, 900_000);
  assert.equal(C.clock(fast, 900_000).elapsed, 900);
  assert.equal(C.clock(fast, 915_000).done, true);
  // The next round follows at once, or starts now after a long absence.
  const next = C.nextRound(run, 1_800_400);
  assert.deepEqual([next.round, next.startedAt], [2, 1_800_000]);
  assert.notEqual(next.seed, run.seed);
  assert.equal(C.nextRound(run, 9e6).startedAt, 9e6);
  assert.equal(C.nextRound({ ...run, loop: false }, 1_800_400), null);
});
