// 🎨 "add 7 shades candle to the menu on the chart" (Eugenius, 2026-12-29):
// the button follows Auto-pick in the row over the chart, shows the shade of
// the candle forming now, and is one switch with the settings checkbox.
// node test/shadesbtn.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
// The simulated coin he pointed at, five minutes after its launch: it climbed
// almost without a red candle and was one dark green from start to top.
const COIN = "FRPANDA";
const SIM = {
  start: 1798572367,
  seed: 1420536147,
  realistic: true,
  pwe: true,
  devAdds: true,
  only: false,
  quick: true,
  pace: "fast",
};
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.clock.install({ time: new Date((SIM.start + 250) * 1000) });
  await page.addInitScript((sim) => {
    if (localStorage.getItem("pwe.source")) return;
    const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    set("pwe.source", "sim");
    set("pwe.sim", sim);
    set("pwe.sim.pweDay0", 1797753600000);
    set("pwe.tradeTf", "5s");
    set("pwe.hype.read", false);
    set("pwe.signals", { auto: false, maxOpen: 5, on: false });
  }, SIM);
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  const btn = page.locator("#tf-float [data-shades]");
  await btn.waitFor({ timeout: 30_000 });
  await page
    .locator('.tab[data-tab="new"], [data-feed="new"]')
    .first()
    .click({ timeout: 9000 });
  await page
    .locator("#feed-list .row", { hasText: COIN })
    .first()
    .click({ timeout: 12_000 });
  await page.waitForFunction(
    () =>
      /^[1-7]\/7$/.test(
        document.querySelector("#tf-float .shade-now")?.textContent || "",
      ),
    null,
    { timeout: 15_000 },
  );
  const order = await page.evaluate(() =>
    [...document.querySelectorAll("#tf-float button")]
      .slice(0, 3)
      .map((b) => b.id || Object.keys(b.dataset)[0]),
  );
  assert.deepEqual(order.slice(0, 2), ["strat-auto", "shades"]);
  await page.locator('[data-tf="5s"]').first().click();
  await page.evaluate(() => document.querySelector("#top-chart-full").click());
  await page.waitForTimeout(1500);
  const seen = await page.evaluate(() => {
    const b = document
      .querySelector("#tf-float [data-shades]")
      .getBoundingClientRect();
    const row = document.querySelector("#tf-float").getBoundingClientRect();
    return b.width > 0 && b.right <= row.right + 1;
  });
  assert.ok(seen, "visible without scrolling the row");
  if (process.argv[2])
    await page.screenshot({ path: `${process.argv[2]}/shades-on.png` });

  assert.equal(await btn.getAttribute("aria-pressed"), "true");
  await btn.click();
  assert.equal(await btn.getAttribute("aria-pressed"), "false");
  assert.equal(await page.locator("#candle-shades").isChecked(), false);
  assert.equal(await page.locator("#tf-float .shade-now").isVisible(), false);
  await page.waitForTimeout(1500);
  if (process.argv[2])
    await page.screenshot({ path: `${process.argv[2]}/shades-off.png` });
  await page.reload();
  await btn.waitFor({ timeout: 30_000 });
  assert.equal(await btn.getAttribute("aria-pressed"), "false", "remembered");
  await btn.click();
  assert.equal(await page.locator("#candle-shades").isChecked(), true);
  assert.deepEqual(errors, []);
  console.log("shades button: ok");
} catch (err) {
  const pg = browser.contexts()[0]?.pages()[0];
  if (process.argv[2] && pg)
    await pg.screenshot({ path: `${process.argv[2]}/shades-failed.png` });
  throw err;
} finally {
  await browser.close();
  server.close();
}
