// Browser test for 🟢 Green Only in the simulator: picking it in the
// Strategies tab switches off what would keep it from buying, Auto buys with it
// and nothing else, and the candle it bought is green.
// Usage: node test/greenonly.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/js/config.js`);
  await page.evaluate(() => {
    for (const [k, v] of Object.entries({
      "pwe.book": "pakwone",
      "pwe.book.v1": true,
      "pwe.bookPak.v1": true,
      "pwe.book5000.v1": true,
      "pwe.resetAll.v1": true,
      "pwe.resetAll.v2": true,
      "pwe.beginOnly.v1": true,
      "pwe.emaWave.v1": true,
      "pwe.emaWave": true,
      "pwe.hype.read": false,
      "pwe.popout": false,
      "pwe.stratAuto": true,
      "pwe.stratAuto.v2": true,
      "pwe.scanMode": "strategy",
      "pwe.maxOpen.v2": true,
      "pwe.maxOpen": 5,
      // Checks that skip most simulated coins; without them a buy comes soon.
      "pwe.forecast": false,
      "pwe.bundleCheck": false,
      "pwe.crowdGate": false,
      "pwe.gatesOff": true,
    }))
      localStorage.setItem(k, JSON.stringify(v));
  });
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list li");
  const saved = (k) =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)), k);
  assert.equal(await saved("pwe.emaWave"), true);

  await page.click("[data-folder='strats']");
  const row = page.locator(".sf-row", { hasText: "🟢 Green Only" });
  await row.locator("[data-sf]").click();
  await row.locator(".sf-pill", { hasText: "in use" }).waitFor();
  assert.equal(await page.locator("#strategy").inputValue(), "greenonly");
  assert.equal(await saved("pwe.emaWave"), false);
  assert.equal(await saved("pwe.stratAuto"), false);
  if (shot) {
    await row.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${shot}-tab.png` });
  }

  if (
    !(await page.evaluate(() => document.body.classList.contains("scanning")))
  )
    await page.click("#auto-btn");
  const t0 = Date.now();
  let green = null;
  while (!green?.bought.length && Date.now() - t0 < 240_000) {
    await page.waitForTimeout(100);
    green = await page.evaluate(() => window.pweGreen());
  }
  if (!green?.bought.length)
    console.log(await page.evaluate(() => window.pweWhy()));
  console.log(`first buy after ${Math.round((Date.now() - t0) / 1000)} s`);
  assert.ok(green?.bought.length, "Auto bought with Green Only");
  if (shot) await page.screenshot({ path: `${shot}-buy.png` });
  const [pool, time] = green.bought.at(-1);
  assert.equal(pool, green.pool);
  const i = green.rows.findIndex((r) => r.time === time);
  const c = green.rows[i];
  assert.ok(c, "the bought candle is on the chart");
  assert.ok(
    green.rows[i - 1].close <= green.rows[i - 1].open,
    "it came right after a red one",
  );

  // The trade has no targets, and it closes on a red candle, the stop-loss or a
  // rug alarm, nothing else.
  const stops = Object.values(await saved("pwe.stops"));
  for (const s of stops) assert.ok(s.green && !s.tps);
  const sells = async () =>
    (
      await Promise.all(
        ["solana", "base"].map((c) => saved(`pwe.paper.sim.${c}.pakwone`)),
      )
    ).flatMap((b) => b?.closed || []);
  const t1 = Date.now();
  while (!(await sells()).length && Date.now() - t1 < 90_000)
    await page.waitForTimeout(500);
  const sold = await sells();
  console.log(`first sell ${Math.round((Date.now() - t1) / 1000)} s later`);
  assert.ok(sold.length, "a red candle sold it");
  for (const h of sold) assert.match(h.exitWhy, /Red candle|Stop-loss|rug/i);
  if (shot) await page.screenshot({ path: `${shot}-sell.png` });

  await page.waitForTimeout(Number(process.env.WATCH_MS) || 1000);
  const books = await page.evaluate(() =>
    ["pwe.paper.sim.solana.pakwone", "pwe.paper.sim.base.pakwone"].map((k) =>
      JSON.parse(localStorage.getItem(k) || "{}"),
    ),
  );
  const held = books
    .flatMap((b) => Object.values(b.tokens || {}))
    .filter((h) => h.amount !== "0");
  for (const h of held) assert.match(h.tag?.why || "", /Green Only/);
  const hist = books.flatMap((b) => b.history || []);
  assert.ok(hist.some((h) => h.side === "buy"));
  if (process.env.WATCH_MS)
    console.log((await sells()).map((h) => [h.symbol, h.pnlUsd, h.exitWhy]));
  assert.equal(await page.locator("#strategy").inputValue(), "greenonly");
  assert.deepEqual(errors, []);
  console.log("green only test passed");
} finally {
  await browser.close();
  server.close();
}
