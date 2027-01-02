// 🎯 One coin: with Auto on, a coin you picked stays on the chart until you
// press Next coin or switch One coin off. Simulator, no outside data.
// Usage: node test/focus.smoke.mjs [screenshot]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
import { startServer } from "../serve.mjs";

const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.addInitScript(() => {
    localStorage.setItem("pwe.early", "false");
    localStorage.setItem("pwe.view", '"chart"');
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  await page.locator("#feed-list .row[data-pool]").nth(1).click();
  const coin = () => page.evaluate(() => window.pweFocus().pool);
  const mine = await coin();
  assert.ok(mine);
  const auto = () =>
    page.evaluate(() => document.querySelector("#sig-auto").click());
  await auto();
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(1000);
    assert.equal(await coin(), mine, `left the picked coin after ${i + 1} s`);
  }
  assert.match(await page.textContent("#scan-text"), /you picked it/);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });

  const moves = (from) =>
    page.waitForFunction((k) => window.pweFocus().pool !== k, from, {
      timeout: 20_000,
    });
  await page.evaluate(() => document.querySelector("#scan-skip").click());
  await moves(mine);

  // A coin Auto went to by itself gets at least a 30 s look (js/focus.js
  // LOOK_MIN_MS), or up to a minute while it can be bought.
  const found = await coin();
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(1000);
    assert.equal(await coin(), found, `Auto left its coin after ${i + 1} s`);
  }
  await page.evaluate(() =>
    document.querySelector("#tf-float [data-focus]").click(),
  );
  await moves(found);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pwe.focus")),
    "false",
  );
  assert.deepEqual(errors, []);
  console.log("focus smoke ok");
} finally {
  await browser.close();
  server.close();
}
