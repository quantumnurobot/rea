// 🏁 Begin only, on the simulated PWE coins only, with ten simulation wallets:
// on once in a browser that used the terminal before, not on a first visit.
// Auto buys nothing but Begin's own snipes and closes them on Begin's own
// exits, and switching it off puts the settings from before back.
// node test/begin.smoke.mjs [shot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(() => {
    localStorage.setItem("pwe.hype.read", "false");
    if (location.search !== "?first")
      localStorage.setItem("pwe.bookPak.v1", "true");
      localStorage.setItem("pwe.book5000.v1", "true");
    localStorage.setItem("pwe.emaWave.v1", "true"); // 🌊 has its own test
    // The same simulated coins on every run.
    if (!localStorage.getItem("pwe.seeded")) {
      localStorage.setItem("pwe.seeded", "1");
      if (location.search !== "?first")
        localStorage.setItem("pwe.sim.pweOnly", "true");
      localStorage.setItem(
        "pwe.sim",
        JSON.stringify({
          start: Date.parse("2026-12-24T16:00:00Z") / 1000,
          seed: 11,
          realistic: true,
          pwe: true,
          only: true,
          pace: "fast",
        }),
      );
    }
  });
  await page.clock.install({ time: new Date("2026-12-24T16:00:00Z") });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const run = async (seconds) => {
    for (let i = 0; i < seconds; i++) {
      await page.clock.fastForward(1000);
      await page.evaluate(() => 0);
    }
  };
  const get = (k) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  const trades = () =>
    page.evaluate(async () => {
      const out = { open: [], closed: [], main: 0, coins: [] };
      const sim = await import("./js/sim.js");
      out.coins = sim.pweLaunches().map((c) => c.token);
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!/^pwe\.paper\.sim/.test(k)) continue;
        const main = !/simw/.test(k);
        const b = JSON.parse(localStorage.getItem(k));
        for (const c of b.closed || [])
          out.closed.push({
            main,
            token: c.token,
            why: c.entryWhy,
            exitWhy: c.exitWhy,
            usd: c.costUsd,
          });
        for (const [token, h] of Object.entries(b.tokens || {}))
          if (BigInt(h.amount || 0) > 0n)
            out.open.push({ main, token, why: h.tag?.why, usd: h.costUsd });
        if (main) out.main += (b.history || []).length;
      }
      return out;
    });

  await page.goto(url);
  await run(5);
  const btn = page.locator("[data-begin]").first();
  assert.equal(await btn.getAttribute("aria-pressed"), "true", "on by default");
  assert.equal(await get("pwe.scanMode"), "agents");
  assert.equal(
    await page.locator("#auto-btn").getAttribute("aria-pressed"),
    "false",
    "Auto isn't started by it",
  );

  await page.evaluate(() => document.querySelector("#auto-btn").click());
  assert.equal(await page.locator("#source").inputValue(), "pwe");
  let t = null;
  for (let i = 0; i < 40; i++) {
    await run(15);
    t = await trades();
    if (t.main && t.closed.length) break;
  }
  assert.match(await page.locator("#scan-text").textContent(), /🏁 Begin only/);
  assert.ok(t.main, "the open book traded");
  assert.ok(t.closed.length, "the simulation wallets closed trades");
  for (const w of [...t.open, ...t.closed].map((x) => x.why))
    assert.match(w, /^Auto · 🎯 Agents snipe/);
  for (const c of t.closed)
    assert.match(c.exitWhy, /^(🎯 Agents |🚨 RUG-WATCH)/, "Begin's own exits");
  for (const x of [...t.open, ...t.closed]) {
    assert.ok(t.coins.includes(x.token), "simulated PWE coins only");
    if (x.main) assert.ok(x.usd < 60, `at most 5% of the pool: $${x.usd}`);
  }
  // The ten wallets, side by side; a click opens one's journal.
  assert.equal(await page.locator("#simw-list button").count(), 10);
  assert.match(await page.locator("#simw-sum").textContent(), /of 10 in a/);
  if (process.argv[2])
    await page.screenshot({ path: `${process.argv[2]}.png` });
  await page.evaluate(() => document.querySelector("[data-simw]").click());
  await run(2);
  assert.equal(await page.locator("#book-pick").inputValue(), "simw1");

  // Off: the settings from before, also after a reload.
  await page.evaluate(() => document.querySelector("[data-begin]").click());
  assert.equal(await btn.getAttribute("aria-pressed"), "false");
  assert.equal(await get("pwe.scanMode"), "strategy");
  assert.equal(await get("pwe.rugOnly"), true);
  await page.goto(url);
  await run(5);
  assert.equal(await btn.getAttribute("aria-pressed"), "false", "stays off");
  assert.equal(await page.locator("#source").inputValue(), "pwe", "stays");

  // Picking a live source leaves the simulator, and that stays too.
  await page.locator("#source").selectOption("gecko");
  await run(2);
  assert.equal(await page.locator("#simw").isHidden(), true);
  await page.goto(url);
  await run(3);
  assert.equal(await page.locator("#source").inputValue(), "gecko");

  // A first visit opens as before: live data, no preset.
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${url}?first`);
  await run(3);
  assert.equal(await btn.getAttribute("aria-pressed"), "false");
  assert.equal(await page.locator("#source").inputValue(), "gecko");
  assert.deepEqual(errors, []);
  console.log(`begin smoke ok: ${t.closed.length} closed, all Begin snipes`);
} finally {
  await browser.close();
  server.close();
}
