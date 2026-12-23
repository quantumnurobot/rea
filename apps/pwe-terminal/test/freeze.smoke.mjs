// Browser test for the ❄️ Freeze button, in the launch simulator (no market
// data needed). Usage: node test/freeze.smoke.mjs [screenshot-prefix]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();
const shot = process.argv[2];

async function open(flags = {}) {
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
    localStorage.setItem("pwe.sim.realistic", "false");
    for (const [k, v] of Object.entries(f))
      localStorage.setItem(k, JSON.stringify(v));
  }, flags);
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list .row .chain-tag");
  return page;
}
const coin = (page) => page.evaluate(() => location.hash);
const order = (page) =>
  page.$$eval("#feed-list [data-pool]", (l) => l.map((x) => x.dataset.pool));
const stops = (page) =>
  page.evaluate(() =>
    Object.keys(JSON.parse(localStorage.getItem("pwe.stops") || "{}")).sort(),
  );
const coinMoves = (page, from) =>
  page.waitForFunction((h) => location.hash !== h, from, { timeout: 25_000 });

async function autoHolds() {
  const page = await open();
  await page.click("#auto-btn");
  await coinMoves(page, await coin(page));
  await page.keyboard.press("Shift+F");
  await page.waitForTimeout(1500); // a fill already sent may still land
  assert.ok(await page.locator("#freeze-bar").isVisible(), "FROZEN bar");
  assert.match(await page.locator("#freeze-bar").innerText(), /FROZEN/);
  assert.match(await page.locator("#freeze-btn").innerText(), /Unfreeze/);
  assert.match(
    await page.locator("[data-auto-state]").first().textContent(),
    /Frozen/,
  );
  const before = [await coin(page), await order(page), await stops(page)];
  if (shot) await page.screenshot({ path: `${shot}-frozen.png` });
  // Longer than several scan turns (6 s) and list refreshes in the simulator.
  await page.waitForTimeout(32_000);
  const after = [await coin(page), await order(page), await stops(page)];
  assert.equal(after[0], before[0], "Auto stays on the coin");
  assert.deepEqual(after[1], before[1], "the coin list keeps its order");
  assert.deepEqual(
    after[2].filter((x) => !before[2].includes(x)),
    [],
    "no new buys while frozen",
  );
  await page.click("#freeze-btn");
  assert.ok(await page.locator("#freeze-bar").isHidden(), "bar gone");
  await coinMoves(page, after[0]);
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

async function exitsRun() {
  const page = await open();
  await page.locator("#feed-list .row").first().click();
  await page.locator("#presets button").first().click();
  await page.waitForFunction(() =>
    /^Practice buy /.test(document.querySelector("#trade-btn").textContent),
  );
  await page.click("#trade-btn");
  await page.waitForFunction(
    () => Object.keys(JSON.parse(localStorage["pwe.stops"] || "{}")).length,
  );
  // Freeze, then reload: a reload always starts unfrozen.
  await page.keyboard.press("Shift+F");
  assert.ok(await page.locator("#freeze-bar").isVisible());
  // Make the trade look 90% under water, so its max-loss stop is due.
  await page.addInitScript(() => {
    if (sessionStorage.sunk) return;
    sessionStorage.sunk = 1;
    const s = JSON.parse(localStorage["pwe.stops"]);
    for (const x of Object.values(s)) {
      x.entry *= 10;
      x.peak = x.entry;
    }
    localStorage["pwe.stops"] = JSON.stringify(s);
  });
  await page.reload();
  await page.waitForSelector("#feed-list .row .chain-tag");
  assert.ok(await page.locator("#freeze-bar").isHidden(), "unfrozen on reload");
  assert.equal((await stops(page)).length, 1, "trade still open");
  await page.keyboard.press("Shift+F");
  assert.match(await page.locator("#freeze-bar").innerText(), /1 open trade/);
  await page.waitForFunction(
    () => !Object.keys(JSON.parse(localStorage["pwe.stops"])).length,
    null,
    { timeout: 25_000 },
  );
  assert.ok(await page.locator("#freeze-bar").isVisible(), "sold while frozen");
  await page.context().close();
}

async function controls() {
  const page = await open();
  // Typing a capital F in a box doesn't freeze.
  await page.focus("#search");
  await page.keyboard.press("Shift+F");
  assert.ok(await page.locator("#freeze-bar").isHidden(), "typing is safe");
  // The full-page chart covers the top bar, so it has its own button.
  await page.locator("#feed-list .row").first().click();
  await page.click("#top-chart-full");
  await page.click("#freeze-full");
  assert.ok(await page.locator("#freeze-bar").isVisible());
  assert.match(await page.locator("#freeze-full").innerText(), /Unfreeze/);
  if (shot) await page.screenshot({ path: `${shot}-full.png` });
  await page.click("#freeze-bar button");
  assert.ok(await page.locator("#freeze-bar").isHidden());
  await page.keyboard.press("Escape");
  // Turning Auto on is a clear "go", so it ends the freeze.
  await page.click("#freeze-btn");
  await page.click("#auto-btn");
  assert.ok(await page.locator("#freeze-bar").isHidden(), "Auto on unfreezes");
  await page.context().close();
}

try {
  await Promise.all([autoHolds(), exitsRun(), controls()]);
  console.log("freeze test passed");
} finally {
  await browser.close();
  server.close();
}
