// Browser test for the 🔒 chart timeframe lock, in the launch simulator (no
// market data needed). Usage: node test/chartlock.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];

async function open(flags = {}) {
  flags = { "pwe.hype.read": false, "pwe.popout": false, ...flags };
  const ctx = await browser.newContext({
    viewport: { width: 1500, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.evaluate((f) => {
    // These checks read the whole New pairs list, not the 🌱 Early one.
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.sim.realistic", "false");
    for (const [k, v] of Object.entries(f))
      localStorage.setItem(k, JSON.stringify(v));
  }, flags);
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list .row .chain-tag");
  if (shot)
    await page.addStyleTag({ content: "#hype-pop{display:none!important}" });
  return page;
}
const tag = (page) => page.locator("#tf-tag b").textContent();
const active = (page) => page.locator("#tf button.active").allTextContents();
const fire = (page) => page.evaluate(() => window.pweFire());
const coin = (page) => page.evaluate(() => location.hash);
const coinMoves = (page, from) =>
  page.waitForFunction((h) => location.hash !== h, from, { timeout: 30_000 });
const chartSays = (page, tf) =>
  page.waitForFunction(
    (t) => document.querySelector("#chart-status").textContent.startsWith(t),
    tf,
  );

// His pick stays through Auto's coin changes and a reload, and Auto keeps
// reading fast candles under it.
async function staysThroughAuto() {
  const page = await open();
  await page.locator("#feed-list .row").first().click();
  await chartSays(page, "1s");
  assert.equal(await tag(page), "🔒 1s");
  await page.click("#tf [data-tf='15m']");
  await chartSays(page, "15m candles");
  assert.equal(await tag(page), "🔒 15m");
  await page.click("#auto-btn");
  for (let i = 0; i < 3; i++) {
    await coinMoves(page, await coin(page));
    await page.waitForTimeout(2500);
    assert.equal(await tag(page), "🔒 15m", "tag after a coin change");
    assert.deepEqual(await active(page), ["15m"]);
    assert.match(await page.locator("#chart-status").textContent(), /15m/);
    const f = await fire(page);
    assert.equal(f.chart.tf, "15m");
    assert.ok(f.reads < 60, `Auto reads ${f.reads} s candles under 15m`);
  }
  if (shot) await page.screenshot({ path: `${shot}-15m.png` });
  await page.reload();
  await page.waitForSelector("#feed-list .row .chain-tag");
  await page.locator("#feed-list .row").first().click();
  await chartSays(page, "15m candles");
  assert.equal(await tag(page), "🔒 15m", "after a reload");
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

async function unlockAndRelock() {
  const page = await open({ "pwe.tfLock": "5m", "pwe.autoTf": "30s" });
  // An older coin, so there is more than one 5m candle.
  await page
    .locator("#feed-list .row", { hasText: /[2-9]\dm|\dh/ })
    .first()
    .click();
  await chartSays(page, "5m candles");
  assert.equal((await fire(page)).reads, 300, "a 5m chart is what Auto reads");
  // Lock off: Auto may put its own candles on the chart, as before.
  const lock = page.locator("#tf-float [data-tflock]");
  assert.equal(await lock.textContent(), "🔒 5m");
  await lock.dispatchEvent("click");
  assert.equal(await lock.textContent(), "🔓 TF");
  await page.click("#auto-btn");
  await chartSays(page, "30s");
  assert.equal(await tag(page), "30s");
  // Picking a timeframe locks it again, also with the keyboard.
  await page.keyboard.type("1m");
  // Wait on the tag: a thin 30s chart also says "1m candles for now".
  await page.waitForFunction(
    () => document.querySelector("#tf-tag b").textContent === "🔒 1m",
  );
  await chartSays(page, "1m candles · USD");
  await coinMoves(page, await coin(page));
  await page.waitForTimeout(2500);
  assert.equal(await tag(page), "🔒 1m");
  if (shot) await page.screenshot({ path: `${shot}-1m.png` });
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// Quick clicks: the last pick wins, however slowly the others load.
async function lastPickWins() {
  const page = await open();
  await page.locator("#feed-list .row").first().click();
  for (const tf of ["1h", "2s", "4h", "1m"])
    await page.click(`#tf [data-tf='${tf}']`);
  await page.waitForTimeout(1500);
  assert.match(await page.locator("#chart-status").textContent(), /^1m /);
  assert.equal(await tag(page), "🔒 1m");
  await page.click("#top-chart-full");
  await page.waitForTimeout(1500);
  if (shot) await page.screenshot({ path: `${shot}-full.png` });
  assert.ok(await page.locator("#tf-tag").isVisible(), "shown in full page");
  await page.context().close();
}

try {
  await Promise.all([staysThroughAuto(), unlockAndRelock(), lastPickWins()]);
  console.log("chart lock test passed");
} finally {
  await browser.close();
  server.close();
}
