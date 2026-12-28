// "create a paper trading account of $5,000" (Eugenius, 2026-12-28): it is in
// the list, opens with $5,000 when picked, and leaves other books alone.
// node test/book5000.smoke.mjs [shot.png]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const NOW = Date.parse("2026-12-28T16:00:00Z");
const SIM = "pwe.paper.sim.solana.pakwone";
const NEW = "pwe5000";
const old = (tokens) => ({
  eth: "30000000000000000000",
  startEth: "33",
  tokens,
  history: [],
  closed: [
    {
      token: "x",
      symbol: "OLD",
      costUsd: 50,
      pnlUsd: 5,
      closedAt: "2026-12-20",
    },
  ],
});
async function open({ shot }) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date(NOW) });
  await page.addInitScript(
    ([key, book, start]) => {
      if (localStorage.getItem("seeded")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      set("seeded", true);
      set("pwe.hype.read", false);
      set("pwe.source", "sim");
      set("pwe.sim.quick", true); // simulator kept on opening
      for (const k of [
        "pwe.bookPak.v1",
        "pwe.book.v1",
        "pwe.beginOnly.v1",
        "pwe.emaWave.v1",
        "pwe.resetAll.v2",
      ])
        set(k, true);
      set("pwe.book", "pakwone");
      set("pwe.signals", { auto: false, maxOpen: 5, on: false });
      set("pwe.sim", { start, seed: 14, realistic: true, pwe: false });
      set(key, book);
    },
    [SIM, old({}), NOW / 1000 - 60],
  );
  const run = async (s) => {
    for (let i = 0; i < s; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const get = (k) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await run(12);
  return { page, run, get, errors };
}

try {
  // Listed, but the account in use stays open.
  const { page, run, get, errors } = await open({ shot: process.argv[2] });
  assert.equal(await get("pwe.book"), "pakwone");
  // Picked by hand: $5,000 of simulated SOL, the other book untouched.
  await page.evaluate((v) => {
    const s = document.querySelector("#book-pick");
    s.value = v;
    s.dispatchEvent(new Event("change"));
  }, NEW);
  await run(8);
  assert.equal(await get("pwe.book"), NEW);
  const usd = await page.evaluate(
    async () => (await import("./js/sim.js")).NATIVE.solana.usd,
  );
  const sol = Number(await get(`pwe.bookStart.pwe.paper.sim.solana.${NEW}`));
  assert.ok(Math.abs(sol * usd - 5000) < 0.01, `$${sol * usd}`);
  assert.deepEqual(await get(SIM), old({}));
  assert.match(
    await page.locator("#paper-thumb").textContent(),
    /PKWONE.*\$5,000/,
  );
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  assert.deepEqual(errors, []);
  console.log("book5000 smoke ok");
} finally {
  await browser.close();
  server.close();
}
