import { test } from "node:test";
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const sim = await import("../js/sim.js");

const seq = (vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

test("realistic mode is on by default and has the harsher launch mix", () => {
  assert.equal(sim.isRealistic(), true);
  assert.equal(sim.info().realistic, true);
  const w = Object.fromEntries(sim.REAL_MIX);
  const total = sim.REAL_MIX.reduce((a, [, x]) => a + x, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  assert.ok(w.runner + w.pullback < 0.25, "few winners");
  assert.ok(w.rug + w.slowrug + w.bundle > 0.4, "many rugs");
});

test("realistic fill pays fees and can fail; classic does not", async () => {
  const pools = await sim.newPools();
  const pool = pools[0].pool;
  const amountIn = 10n ** 17n; // 0.1 native
  const preview = sim.quote({ side: "buy", pool, amountIn });
  assert.ok(preview.feesUsd > 0, "preview shows fees");
  assert.throws(
    () => sim.fill({ side: "buy", pool, amountIn }, seq([0.01])),
    /Transaction failed/,
  );
  const f = sim.fill({ side: "buy", pool, amountIn }, seq([0.5]));
  assert.ok(f.delaySec >= 1 && f.delaySec <= 3);
  assert.ok(f.feesUsd >= f.amountInUsd * 0.01);
  sim.setRealistic(false);
  const pools2 = await sim.newPools();
  const c = sim.fill(
    { side: "buy", pool: pools2[0].pool, amountIn },
    seq([0.01]),
  );
  assert.equal(c.feesUsd, undefined);
  assert.equal(sim.info().realistic, false);
});

test("a sniper bundle's dump is sold by its launch wallets", async () => {
  // Find a session whose newest bundle coin launched in the last 2 minutes.
  let hit = null;
  for (let seed = 1; seed < 200 && !hit; seed++) {
    mem.set(
      "pwe.sim",
      JSON.stringify({
        start: Math.floor(Date.now() / 1000) - 600,
        seed,
        realistic: true,
      }),
    );
    // A session is read once per module, so each seed needs a fresh copy.
    const fresh = await import(`../js/sim.js?seed=${seed}`);
    for (const p of await fresh.newPools()) {
      const early = await fresh.launchTrades(p.pool);
      const age = Date.now() - Date.parse(p.createdAt);
      if (early.length < 5 || age < 30_000 || age > 120_000) continue;
      const wallets = new Set(early.map((t) => t.wallet));
      const sells = (await fresh.trades(p.pool)).filter((t) =>
        wallets.has(t.wallet),
      );
      if (sells.length) hit = { wallets, sells };
      if (hit) break;
    }
  }
  assert.ok(hit, "a bundle coin with its dump in the recent trades");
  assert.ok(hit.sells.every((t) => t.kind === "sell"));
  assert.ok(new Set(hit.sells.map((t) => t.wallet)).size > 1);
  sim.restart();
});

test("coinState tells a live coin from an ended one and an old session's", async () => {
  sim.restart();
  const token = (await sim.newPools())[0].token.address;
  assert.equal(sim.coinState(token), "live");
  assert.equal(sim.coinState("0xfromanothersession"), "gone");
  const real = Date.now;
  Date.now = () => real() + 2.5 * 3600_000; // same session, coin's 2 h are over
  try {
    assert.equal(sim.coinState(token), "ended");
  } finally {
    Date.now = real;
  }
  sim.restart();
});

test("a session knows when its launches and its coins run out", () => {
  sim.restart();
  const real = Date.now;
  const at = (min) => (Date.now = () => real() + min * 60_000);
  try {
    assert.equal(sim.launchesLeft(120), true);
    at(125);
    assert.equal(sim.launchesLeft(120), false, "no coin under 2 minutes");
    assert.equal(sim.coinsLeft(), true, "older coins still trade");
    at(245);
    assert.equal(sim.coinsLeft(), false);
    const old = sim.info().start;
    assert.ok(sim.renew().start > old);
    assert.equal(sim.launchesLeft(120), true);
  } finally {
    Date.now = real;
  }
  sim.restart();
});

test("renew joins the session another tab already started", () => {
  const { start } = sim.restart();
  mem.set("pwe.sim", JSON.stringify({ start: start + 60, seed: 5 }));
  assert.equal(sim.renew().start, start + 60);
  sim.restart();
});

test("quick launches come every 20 to 40 seconds, with the same mix", () => {
  sim.setQuick(true);
  assert.equal(sim.info().quick, true);
  assert.ok(sim.info().count > 200, "enough for the whole session");
  sim.setQuick(false);
  assert.equal(sim.info().quick, false);
  assert.ok(sim.info().count < 80);
});

// 👨‍💻 Developer buys (Eugenius, 2026-12-28): 25% of the SOL in the coin's own
// pool at 30 seconds and at 1 minute after launch, and at no other time.
const START = Math.floor(Date.now() / 1000);
async function pweSession(devAdds, seed, realistic = true) {
  mem.set(
    "pwe.sim",
    JSON.stringify({
      start: START,
      seed,
      realistic,
      pwe: true,
      only: true,
      pace: "fast",
      devAdds,
    }),
  );
  const s = await import(`../js/sim.js?dev=${devAdds}-${seed}-${realistic}`);
  s.info(); // reads the session while it is the saved one
  return s;
}
const until = async (sec, fn) => {
  const real = Date.now;
  Date.now = () => (START + sec) * 1000;
  try {
    return await fn();
  } finally {
    Date.now = real;
  }
};

test("the developer buys 25% of the pool's SOL at 30 s and 1 minute", async () => {
  const on = await pweSession(true, 11);
  const off = await pweSession(false, 11);
  await until(3600, async () => {
    for (const c of on.pweLaunches()) {
      const buys = on.devBuys(c.pool);
      assert.deepEqual(
        buys.map((b) => b.at),
        [30, 60],
      );
      assert.deepEqual(off.devBuys(c.pool), []);
      const a = on.priceLine(c.pool).price;
      const b = off.priceLine(c.pool).price;
      // The pool holds 2 SOL at launch; its SOL follows the root of the price.
      const sol = (px) => 2 * Math.sqrt(px / (360 / 0.8e9));
      assert.ok(Math.abs(buys[0].sol - sol(b[30]) * 0.25) < 1e-9);
      assert.ok(Math.abs(buys[1].sol - sol(b[60] * 1.25 ** 2) * 0.25) < 1e-9);
      // Its price moves by those two buys and by nothing else.
      const near = (x, y) => assert.ok(Math.abs(x / y - 1) < 1e-9);
      near(a[29], b[29]);
      near(a[30], b[30] * 1.25 ** 2);
      near(a[59], b[59] * 1.25 ** 2);
      near(a[60], b[60] * 1.25 ** 4);
      near(a.at(-1), b.at(-1) * 1.25 ** 4);
    }
  });
});

test("a simulated PWE coin's developer makes no other buy, and is labelled", async () => {
  const types = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const s = await pweSession(true, seed);
    for (const c of s.pweLaunches()) {
      types.add(c.type);
      for (const age of [29, 31, 90, 400, 3000])
        await until(c.launch - START + age, async () => {
          const dev = s.devOf(c.token);
          const all = await s.trades(c.pool);
          const buys = all.filter((t) => t.wallet === dev && t.kind === "buy");
          assert.deepEqual(
            buys.map((t) => Date.parse(t.time) / 1000 - c.launch),
            [60, 30].filter((x) => x <= age),
            `${c.type} at ${age} s`,
          );
          assert.ok(buys.every((t) => /DEVELOPER/.test(t.label)));
          assert.ok(all.every((t) => !t.label || buys.includes(t)));
        });
    }
  }
  assert.ok(types.has("bundle") && types.has("rug"), [...types].join());
});

test("developer buys: on by default, can be off, only the PWE coins", async () => {
  sim.setPweOnly(false);
  sim.setPweLaunch(true);
  assert.equal(sim.info().devAdds, true);
  for (const p of await sim.newPools())
    assert.equal(sim.devBuys(p.pool).length, p.pweSim ? 2 : 0, p.name);
  assert.equal(sim.setDevAdds(false).devAdds, false);
  sim.setDevAdds(true);
  // A session saved before this existed keeps its prices.
  mem.set("pwe.sim", JSON.stringify({ start: START, seed: 5, pwe: true }));
  assert.equal((await import("../js/sim.js?before")).info().devAdds, false);
  sim.setPweLaunch(false);
});
