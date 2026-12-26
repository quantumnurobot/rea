// 🏁 Begin on the simulated PWE coins, many sessions in one go: what the trade
// size and the delay between a launch and the buy do to the result. The coins
// and their price paths are made up, so this compares settings with each other;
// it says nothing about real profit.
// node tools/begin-sim.mjs [sessions 100] [seed 1] [delay seconds 0] [max coin age min 30]
const [sessions = 100, seed = 1, delay = 0, maxAge = 30] = process.argv
  .slice(2)
  .map(Number);
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
let now = Date.parse("2026-12-24T16:00:00Z");
Date.now = () => now;
let a = seed;
Math.random = () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
mem.set("pwe.sim.pweOnly", "true");
const sim = await import("../js/sim.js");
const paper = await import("../js/paper.js");
const { AGENT_DEFAULTS } = await import("../js/agents.js");
const { WALLETS, bookKey, createWallets } = await import("../js/simwallets.js");

const sum = WALLETS.map(() => ({ n: 0, wins: 0, pnl: 0, cost: 0 }));
for (let s = 0; s < sessions; s++) {
  sim.restart();
  const late = {
    ...sim,
    pweLaunches: () =>
      sim.pweLaunches().map((c) => ({ ...c, launch: c.launch + delay })),
  };
  // Every session gets its own books.
  const key = (k) => `${k}.${s}`;
  const w = createWallets({
    sim: late,
    paper,
    cfg: { ...AGENT_DEFAULTS, scoutMaxAgeMin: maxAge },
    withBook(k, start, fn) {
      paper.useBook(key(k), start);
      return fn();
    },
  });
  for (let i = 0; i < 5400 && !(i % 10 === 0 && w.done()); i++) {
    await w.tick();
    now += 1000;
  }
  WALLETS.forEach((x, i) => {
    paper.useBook(key(bookKey(x.id)));
    for (const c of paper.closed()) {
      sum[i].n++;
      sum[i].wins += c.pnlUsd > 0;
      sum[i].pnl += c.pnlUsd;
      sum[i].cost += c.costUsd;
    }
  });
  now += 20_000_000; // the next session starts afresh
}
WALLETS.forEach((x, i) => {
  const { n, wins, pnl, cost } = sum[i];
  console.log(
    `$${x.usd} a trade: ${n} trades, ${Math.round((wins / n) * 100)}% won, ${((pnl / cost) * 100).toFixed(1)}% per dollar traded`,
  );
});
