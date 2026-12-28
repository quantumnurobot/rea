// "create a paper trading account of $5,000" (Eugenius, 2026-12-28): it opens
// once with $5,000, waits for a running trade, and leaves other books alone.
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
const TOKEN = `So1${"1".repeat(40)}`;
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
const held = {
  [TOKEN]: {
    amount: "1000000000000000000",
    decimals: 18,
    symbol: "HELD",
    costUsd: 10,
    openedAt: new Date(NOW - 60_000).toISOString(),
  },
};

async function open({ returning = true, source = "sim", tokens = {}, shot }) {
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
    ([returning, source, key, book, start]) => {
      if (localStorage.getItem("seeded")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      set("seeded", true);
      set("pwe.hype.read", false);
      set("pwe.source", source);
      set("pwe.sim.quick", source === "sim"); // simulator kept on opening
      if (!returning) return;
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
    [returning, source, SIM, old(tokens), NOW / 1000 - 60],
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
  await run(4);
  const early = await page.locator("#toasts").textContent();
  await run(8);
  return { ctx, page, run, get, errors, early };
}

try {
  // Opens with $5,000 of simulated SOL, the other book untouched, once only.
  {
    const { ctx, page, run, get, errors } = await open({
      shot: process.argv[2],
    });
    assert.equal(await get("pwe.book"), NEW);
    assert.equal(await page.locator("#book-pick").inputValue(), NEW);
    const usd = await page.evaluate(
      async () => (await import("./js/sim.js")).NATIVE.solana.usd,
    );
    const sol = Number(await get(`pwe.bookStart.pwe.paper.sim.solana.${NEW}`));
    assert.ok(Math.abs(sol * usd - 5000) < 0.01, `$${sol * usd}`);
    assert.deepEqual(await get(SIM), old({}));
    assert.match(
      await page.locator("#paper-thumb").textContent(),
      /PWE Paper.*\$5,000/,
    );
    if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
    // Switched away by hand, it stays away.
    await page.evaluate(() => {
      const s = document.querySelector("#book-pick");
      s.value = "pakwone";
      s.dispatchEvent(new Event("change"));
    });
    await run(6);
    await page.reload();
    await run(12);
    assert.equal(await get("pwe.book"), "pakwone");
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // A running trade keeps its book open, and the notice says why.
  {
    const { ctx, get, errors, early } = await open({ tokens: held });
    assert.equal(await get("pwe.book"), "pakwone");
    assert.match(early, /PWE Paper.*is ready/);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // Live data without a price: it waits instead of opening at a guess.
  {
    const { ctx, get, errors } = await open({ source: "gecko" });
    assert.equal(await get("pwe.book"), "pakwone");
    assert.equal(await get("pwe.book5000.v1"), null);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // A first visit opens as before.
  {
    const { ctx, get } = await open({ returning: false });
    assert.equal(await get("pwe.book"), "pakwone");
    await ctx.close();
  }
  console.log("book5000 smoke ok");
} finally {
  await browser.close();
  server.close();
}
