// Browser test: ⚡ Launch racer against a made-up Jupiter: scan, buy in both
// accounts, a miss at 1%, a sale, stop, reload. No real request leaves.
// node test/launchrace.smoke.mjs [screenshot path]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const shot = process.argv[2];
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: shot ? 2 : 1,
});
ctx.setDefaultTimeout(15_000);
const errors = [];
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(e.stack));

const start = Date.parse("2026-12-28T20:00:00Z");
let px = 1e-5; // RUNS: up 10% before the fill; CALM stands still
let calls = 0;
const row = (id, symbol, price, o = {}) => ({
  id,
  symbol,
  name: symbol,
  usdPrice: price,
  liquidity: 4000,
  firstPool: { createdAt: new Date(start - 6000).toISOString() },
  stats5m: { numBuys: 14, numSells: 2, numTraders: 11 },
  audit: { mintAuthorityDisabled: true, freezeAuthorityDisabled: true },
  ...o,
});
const json = (r, body) =>
  r.fulfill({
    json: body,
    headers: { "access-control-allow-origin": "*" },
  });
await ctx.route("**/*", (r) => {
  const u = r.request().url();
  if (u.startsWith(base)) return r.continue();
  if (u.includes("/tokens/v2/recent")) {
    calls++;
    return json(r, [
      row("RUNS", "RUNS", px),
      row("CALM", "CALM", 2e-5),
      row("QUIET", "QUIET", 1e-5, { stats5m: { numBuys: 1, numTraders: 1 } }),
    ]);
  }
  if (u.includes("/price/v3") && /RUNS|CALM/.test(u))
    return json(r, {
      RUNS: { usdPrice: px, liquidity: 4000 },
      CALM: { usdPrice: 2e-5, liquidity: 4000 },
    });
  return r.abort();
});
await page.clock.install({ time: new Date(start) });
const run = async (s, each = () => {}) => {
  for (let i = 0; i < s; i++) {
    each();
    await page.clock.runFor(1000);
    await page.waitForTimeout(30);
  }
};
const cell = (lane, label) =>
  page
    .locator(`[data-lane="${lane}"] dt`, { hasText: label })
    .locator("xpath=following-sibling::dd[1]")
    .innerText();

try {
  await page.goto(`${base}/?sim=1&launch-racer`);
  await page.locator("#launch-race").waitFor();
  assert.equal(calls, 0, "no request before Start");
  await page.click("#lr-go");
  // The price keeps running, so 1% misses it three times and 20% gets in.
  await run(10, () => (px *= 1.02));
  assert.match(await page.locator("#lr-coins").innerText(), /1 of 5 traders/);
  await run(15, () => (px *= 1.02));
  assert.equal(await cell("s20", "Open now"), "2");
  assert.equal(await cell("s1", "Open now"), "1");
  assert.equal(await cell("s1", "Missed"), "1 of 2");
  if (shot) await page.screenshot({ path: shot });
  // Stop: no new buys, the open trades still close (here at the stop loss).
  await page.click("#lr-go");
  const before = calls;
  px = 3e-6;
  await run(16);
  assert.equal(calls, before, "no list reads after Stop");
  assert.equal(await cell("s20", "Finished trades"), "1");
  assert.match(await page.locator("#lr-log").innerText(), /stop loss/);
  // The accounts are still there after a reload.
  await page.reload();
  await page.locator("#launch-race").waitFor();
  assert.equal(await cell("s20", "Finished trades"), "1");
  // Phone: nothing wider than the window.
  await page.setViewportSize({ width: 390, height: 844 });
  const wide = await page
    .locator("#launch-race .modal-card")
    .evaluate((e) => e.scrollWidth - e.clientWidth);
  assert.ok(wide <= 1, `card overflows by ${wide}px`);
  // Starting over takes two clicks.
  await page.click("#lr-reset");
  await page.click("#lr-reset");
  await run(2);
  assert.equal(await cell("s20", "Finished trades"), "0");
  assert.deepEqual(errors, []);
  console.log("launch racer smoke: ok");
} finally {
  await browser.close();
  server.close();
}
