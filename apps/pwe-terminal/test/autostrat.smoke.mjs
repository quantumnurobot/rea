// 🧠 One strategy per coin: with Auto on, the market is read once, one strategy
// is locked to the coin and shown on the chart, and it stays. Simulator only.
// Usage: node test/autostrat.smoke.mjs [screenshot]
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
    localStorage.setItem("pwe.hype.read", "false");
    // Auto-pick was switched off before this version: it comes back once.
    if (!localStorage.getItem("pwe.stratAuto.v2"))
      localStorage.setItem("pwe.stratAuto", "false");
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  const open = async (i) => {
    const row = page.locator("#feed-list .row[data-pool]").nth(i);
    const pool = await row.getAttribute("data-pool");
    await row.click();
    return pool;
  };
  const now = () => page.evaluate(() => window.pweStrategy());
  const locked = () =>
    page.waitForFunction(() => window.pweStrategy().lock, null, {
      timeout: 26_000,
    });
  await open(0);
  await page.evaluate(() => document.querySelector("#sig-auto").click());
  await locked();
  await page.waitForTimeout(1200);
  const first = await now();
  assert.equal(first.active, first.lock.key);
  assert.equal(await page.inputValue("#strategy"), first.lock.key);
  assert.match(await page.textContent("#strat-auto"), /^🧠 Active: /);
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(1000);
    const s = await now();
    assert.equal(s.active, first.lock.key, `changed after ${i + 1} s`);
  }
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });

  // Every coin has its own; the lock outlives a reload.
  const mine = await page.evaluate(() => window.pweFocus().pool);
  await page.reload();
  await page.waitForFunction(() => window.pweStrategy?.().lock);
  assert.equal(await page.evaluate(() => window.pweFocus().pool), mine);
  assert.equal((await now()).lock.key, first.lock.key);

  // Off: your own pick, and the label says so.
  await page.evaluate(() => document.querySelector("#strat-auto").click());
  assert.equal((await now()).auto, false);
  assert.match(await page.textContent("#strat-auto"), /^🧭 Your pick: /);
  assert.deepEqual(errors, []);
  console.log("autostrat smoke ok:", first.lock.key, "·", first.lock.why);
} finally {
  await browser.close();
  server.close();
}
