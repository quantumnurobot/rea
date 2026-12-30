// ▦ Split view in a browser: four charts, one popped up and back, a coin and a
// timeframe of his own, and real-price mode on made-up answers.
// node test/splitview.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";
import { answer } from "./fakemarket.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const dir = process.argv[2];
const errors = [];
const split = (page) => page.evaluate(() => window.pweSplit());
const panes = (page) => page.locator(".sv-pane:visible");
async function open(viewport, asked) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: dir ? 2 : 1,
  });
  page.on("pageerror", (e) => errors.push(e.stack));
  // The same made-up coins every run, with every one of them listed.
  await page.addInitScript(() => {
    const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    if (localStorage.getItem("pwe.sim")) return;
    set("pwe.early", false);
    set("pwe.hype.read", false);
    set("pwe.sim.realistic", false);
    const start = Math.floor(Date.now() / 1000);
    set("pwe.sim", { start, seed: 11, realistic: false });
  });
  await page.route(
    (u) => u.origin !== origin,
    (route) => {
      const u = new URL(route.request().url());
      asked?.push({ at: Date.now(), url: u });
      const json = asked && answer(u);
      return json ? route.fulfill({ json }) : route.abort();
    },
  );
  return page;
}
try {
  const page = await open({ width: 1500, height: 900 });
  await page.goto(`${origin}/?sim=1`);
  await page.waitForSelector("#feed-list .row .chain-tag");
  await page.locator("#feed-list .row").first().click();
  const main = await page.evaluate(() => window.pweFocus().pool);
  await page.locator("#split-btn").click();
  await page.waitForFunction(() =>
    window.pweSplit().places.every((p) => p.rows > 0),
  );
  let v = await split(page);
  assert.equal(await panes(page).count(), 4);
  assert.equal(v.places[0].pool, main, "the main chart's coin is first");
  assert.equal(new Set(v.places.map((p) => p.pool)).size, 4);
  assert.equal(await page.locator("#sv #tv-attr-logo").count(), 0);
  await page.waitForTimeout(1500);
  if (dir) await page.screenshot({ path: `${dir}/split-4.png` });

  // Pop up one chart, and Esc goes back to four.
  await panes(page).nth(2).locator(".sv-pop").click();
  assert.equal(await panes(page).count(), 1);
  assert.equal((await split(page)).big, 2);
  const box = await panes(page).first().boundingBox();
  assert.ok(box.width > 1400 && box.height > 800, "it fills the page");
  await page.waitForTimeout(800);
  if (dir) await page.screenshot({ path: `${dir}/split-popup.png` });
  await page.keyboard.press("Escape");
  assert.equal(await panes(page).count(), 4);
  await panes(page).nth(1).locator(".sv-chart").dblclick();
  assert.equal((await split(page)).big, 1);
  await panes(page).first().locator(".sv-pop").click();
  assert.equal(await panes(page).count(), 4);

  // Two and three charts, his own coin and timeframe, kept after a reload.
  await page.locator('[data-svn="3"]').click();
  assert.equal(await panes(page).count(), 3);
  const coin = await panes(page)
    .nth(1)
    .locator(".sv-coin option")
    .nth(5)
    .getAttribute("value");
  await panes(page).nth(1).locator(".sv-coin").selectOption(coin);
  await panes(page).nth(1).locator(".sv-tf").selectOption("15s");
  await page.waitForFunction(
    (c) =>
      window.pweSplit().places[1].pool === c &&
      window.pweSplit().places[1].rows,
    coin,
  );
  // Letters don't reach the page underneath.
  await page.locator("#sv-auto").click();
  await page.keyboard.press("f");
  assert.equal(await page.locator(".fullpage").count(), 0);
  await page.reload();
  await page.waitForSelector("#feed-list .row .chain-tag");
  await page.locator("#split-btn").click();
  await page.waitForTimeout(1500);
  v = await split(page);
  assert.equal(v.n, 3);
  assert.deepEqual(
    [v.places[1].pool, v.places[1].tf, v.places[1].pinned],
    [coin, "15s", true],
  );

  // Open in terminal puts the coin on the main chart.
  await panes(page).nth(1).locator(".sv-terminal").click();
  assert.equal((await split(page)).open, false);
  assert.equal(await page.evaluate(() => window.pweFocus().pool), coin);
  // An open practice trade is marked with its buy price.
  await page.evaluate(() => document.querySelector("#top-chart-full").click());
  // The large trade-plan card may lie over the button.
  await page.evaluate(() => document.querySelector("#ot-buy").click());
  await page.locator("#ot-pos.held").waitFor({ state: "attached" });
  await page.keyboard.press("Escape");
  await page.locator("#split-btn").click();
  await page.locator(".sv-pane.held .sv-pnl").first().waitFor();
  assert.match(
    await page.locator(".sv-pane.held .sv-pnl").first().textContent(),
    /In trade [+−]\d/,
  );
  assert.match(await page.locator("#sv-auto").textContent(), /1 open/);
  await page.waitForTimeout(1200);
  if (dir) await page.screenshot({ path: `${dir}/split-trade.png` });
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#sv").isVisible(), false);

  // Phone: the charts are one under another.
  const phone = await open({ width: 390, height: 800 });
  await phone.goto(`${origin}/?sim=1`);
  await phone.waitForSelector("#feed-list .row .chain-tag", {
    state: "attached",
  });
  await phone.evaluate(() => document.querySelector("#split-btn").click());
  await phone.waitForFunction(() =>
    window.pweSplit().places.every((p) => p.rows > 0),
  );
  const b0 = await panes(phone).nth(0).boundingBox();
  const b1 = await panes(phone).nth(1).boundingBox();
  assert.ok(b1.y > b0.y + 200 && b0.width > 350 && b0.width <= 390);
  await phone.waitForTimeout(800);
  if (dir) await phone.screenshot({ path: `${dir}/split-phone.png` });

  // Real prices: every chart fills, and candles are read one at a time.
  const asked = [];
  const real = await open({ width: 1500, height: 900 }, asked);
  await real.addInitScript(() => {
    localStorage.setItem("pwe.source", '"gecko"');
    localStorage.setItem("pwe.beginOnly.v1", "true");
  });
  await real.goto(origin);
  await real.waitForFunction(
    () => document.querySelectorAll("#feed-list .row:not(.placeholder)").length,
    null,
    { timeout: 60_000 },
  );
  await real.evaluate(() => document.querySelector("#split-btn").click());
  await real.waitForFunction(
    () => {
      const on = window.pweSplit().places.filter((p) => p.pool);
      return on.length >= 1 && on.every((p) => p.rows > 0);
    },
    null,
    { timeout: 60_000 },
  );
  const from = asked.length;
  await real.waitForTimeout(20_000);
  const gecko = asked
    .slice(from)
    .filter((a) => a.url.hostname === "api.geckoterminal.com");
  console.log(
    `real mode: ${(await split(real)).places.filter((p) => p.rows).length} charts filled, ${gecko.length} GeckoTerminal requests in 20 s (whole page)`,
  );
  assert.ok(gecko.length <= 10, "inside the free limit");
  await real.evaluate(() => document.querySelector("#sv-close").click());
  assert.deepEqual(errors, []);
  console.log("split view smoke ok");
} finally {
  await browser.close();
  server.close();
}
