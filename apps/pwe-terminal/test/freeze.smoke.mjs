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
    // These checks read the whole New pairs list, not the 🌱 Early one.
    localStorage.setItem("pwe.early", "false");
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

// The strip over the chart, or the floating bar when the strip is off screen.
const SHOWN = "#cst-freeze:visible, #freeze-bar:visible";
const frozenShown = async (page) => (await page.locator(SHOWN).count()) > 0;

async function autoHolds() {
  const page = await open();
  await page.click("#auto-btn");
  await coinMoves(page, await coin(page));
  await page.keyboard.press("Shift+F");
  await page.waitForTimeout(1500); // a fill already sent may still land
  assert.ok(await frozenShown(page), "FROZEN bar");
  assert.match(await page.locator(SHOWN).first().innerText(), /FROZEN/);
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
  assert.ok(!(await frozenShown(page)), "bar gone");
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
  assert.ok(await frozenShown(page));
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
  assert.ok(!(await frozenShown(page)), "unfrozen on reload");
  assert.equal((await stops(page)).length, 1, "trade still open");
  await page.keyboard.press("Shift+F");
  await page.waitForFunction(
    () => !Object.keys(JSON.parse(localStorage["pwe.stops"])).length,
    null,
    { timeout: 25_000 },
  );
  assert.ok(await frozenShown(page), "sold while frozen");
  await page.context().close();
}

async function controls() {
  const page = await open();
  // Typing a capital F in a box doesn't freeze.
  await page.focus("#search");
  await page.keyboard.press("Shift+F");
  assert.ok(!(await frozenShown(page)), "typing is safe");
  // The full-page chart covers the top bar, so it has its own button.
  await page.locator("#feed-list .row").first().click();
  await page.click("#top-chart-full");
  await page.click("#freeze-full");
  assert.ok(await frozenShown(page));
  assert.match(await page.locator("#freeze-full").innerText(), /Unfreeze/);
  if (shot) await page.screenshot({ path: `${shot}-full.png` });
  await page.click("#cst-off");
  assert.ok(!(await frozenShown(page)));
  await page.keyboard.press("Escape");
  // Turning Auto on is a clear "go", so it ends the freeze.
  await page.click("#freeze-btn");
  await page.click("#auto-btn");
  assert.ok(!(await frozenShown(page)), "Auto on unfreezes");
  await page.context().close();
}

// What he reads on the chart: the strip, the frame, and nothing under them.
async function chartShows() {
  const page = await open({ "pwe.strategy": "highcap" });
  await page.locator("#feed-list .row").first().click();
  await page.click("#top-chart-full");
  const strip = page.locator("#chart-state");
  const inkOf = () =>
    page.evaluate(() => {
      const a = document.querySelector("#chart-state").getBoundingClientRect();
      const b = document.querySelector("#chart-area").getBoundingClientRect();
      return {
        top: a.top,
        gap: b.top - a.bottom,
        over: b.bottom - innerHeight,
      };
    });
  await page.waitForFunction(() =>
    /HOLD ON/.test(document.querySelector("#chart-state").innerText),
  );
  if (shot) await page.screenshot({ path: `${shot}-hold-ready.png` });
  await page.keyboard.press("Shift+F");
  assert.match(await strip.innerText(), /FROZEN[^]*HOLD ON/);
  assert.ok(await page.locator("#freeze-bar").isHidden(), "one bar, not two");
  assert.deepEqual(await inkOf(), { top: 0, gap: 0, over: 0 });
  if (shot) await page.screenshot({ path: `${shot}-both.png` });
  await page.keyboard.press("Shift+F");
  await page.keyboard.press("Escape");
  // A held trade: the strip and the frame say so until it closes.
  await page.locator("#presets button").first().click();
  await page.waitForFunction(() =>
    /^Practice buy /.test(document.querySelector("#trade-btn").textContent),
  );
  await page.click("#trade-btn");
  await page.waitForFunction(() =>
    /HOLDING/.test(document.querySelector("#chart-state").innerText),
  );
  assert.match(await strip.innerText(), /half at \+150%, stop at −35%/);
  assert.ok(await page.locator("#chart-area.is-held").count());
  if (shot) await page.screenshot({ path: `${shot}-held.png` });
  await page.click("#top-chart-full");
  await page.waitForTimeout(1500);
  if (shot) await page.screenshot({ path: `${shot}-held-full.png` });
  await page.keyboard.press("Shift+S");
  await page.waitForFunction(
    () => !document.querySelector("#chart-area.is-held"),
  );
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

// The ✕ on each banner and the 🏷 Banners switch that brings them back.
async function bannersHide() {
  const page = await open({ "pwe.strategy": "highcap" });
  const hold = page.locator("#cst-hold");
  const freeze = page.locator("#cst-freeze");
  const sw = page.locator("#tf-float [data-banners]");
  const flip = () => sw.evaluate((b) => b.click());
  await page.locator("#feed-list .row").first().click();
  await hold.waitFor();
  await page.click("#cst-hold-x");
  assert.ok(await page.locator("#chart-state").isHidden(), "no empty strip");
  assert.equal(await sw.getAttribute("aria-pressed"), "false");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.highHold")),
    null,
    "only the banner goes, the hold stays on",
  );
  if (shot) await page.screenshot({ path: `${shot}-banner-off.png` });
  // Remembered, and the yellow ✕ leaves FROZEN alone.
  await page.reload();
  await page.waitForSelector("#feed-list .row .chain-tag");
  await page.locator("#feed-list .row").first().click();
  await page.keyboard.press("Shift+F");
  await freeze.waitFor();
  assert.ok(await hold.isHidden(), "still hidden after a reload");
  // FROZEN hidden: no floating bar in its place, but the frame and the
  // Unfreeze button still say so.
  await page.click("#cst-freeze-x");
  await page.waitForTimeout(1500);
  assert.ok(!(await frozenShown(page)), "no FROZEN bar anywhere");
  assert.ok(await page.locator("#chart-area.is-frozen").count(), "blue frame");
  assert.match(await page.locator("#freeze-btn").innerText(), /Unfreeze/);
  // One press brings both back, the next hides both.
  await flip();
  assert.ok((await hold.isVisible()) && (await freeze.isVisible()));
  assert.equal(await sw.getAttribute("aria-pressed"), "true");
  await flip();
  assert.ok(await page.locator("#chart-state").isHidden());
  // Another open tab follows.
  const other = await page.context().newPage();
  await other.route(/^https:|^wss:/, (r) => r.abort());
  await other.goto(`http://127.0.0.1:${port}/?sim=1`);
  await other.waitForSelector("#feed-list .row .chain-tag");
  await other.locator("#tf-float [data-banners]").evaluate((b) => b.click());
  await hold.waitFor();
  assert.deepEqual(page.errors, []);
  await page.context().close();
}

try {
  await Promise.all([
    autoHolds(),
    exitsRun(),
    controls(),
    chartShows(),
    bannersHide(),
  ]);
  console.log("freeze test passed");
} finally {
  await browser.close();
  server.close();
}
