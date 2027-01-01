// Browser test for ⚖ Legit cause in the simulator: the button above the chart
// opens the evidence, and the FAKE marks carry the same answer.
// Usage: node test/legit.smoke.mjs [screenshot-prefix]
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
    viewport: { width: 1700, height: 1300 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/js/config.js`);
  await page.evaluate(() => {
    for (const [k, v] of Object.entries({
      "pwe.beginOnly.v1": true,
      "pwe.emaWave.v1": true,
      "pwe.emaWave": false,
      "pwe.early": false,
      "pwe.hype.read": false,
      "pwe.popout": false,
      "pwe.stratAuto": false,
      "pwe.stratAuto.v2": true,
      "pwe.birdTalk": false,
      "pwe.scanMode": "strategy",
      "pwe.strategy": "breakout",
    }))
      localStorage.setItem(k, JSON.stringify(v));
  });
  await page.goto(`http://127.0.0.1:${port}/?sim=1`);
  await page.waitForSelector("#feed-list .row");
  await page.waitForTimeout(3000);
  const pick = (i) =>
    page.evaluate(
      (k) => [...document.querySelectorAll("#feed-list .row")][k]?.click(),
      i,
    );
  await pick(0);
  await page.click("[data-view='candles']");
  await page.click("#chart-full");
  const seen = {};
  let onMark = 0;
  const n = await page.locator("#feed-list .row").count();
  for (let i = 0; i < Math.min(n, 14); i++) {
    await pick(i);
    await page.waitForTimeout(3500); // the research runs after 1.5 s
    const r = await page.evaluate(() => ({
      is: document.querySelector("#legit-btn").dataset.is,
      btn: document.querySelector("#legit-btn").textContent.trim(),
      drawn: window.pweFakes().drawn,
      cause: window.pweFakes().marks.at(-1)?.cause || null,
    }));
    if (process.env.LOG) console.log(i, JSON.stringify(r));
    if (r.cause) {
      onMark++;
      assert.equal(r.cause.ok, r.is === "yes", "mark and button agree");
    }
    if (shot && r.drawn && !seen[r.is])
      await page.screenshot({ path: `${shot}-${r.is}.png` });
    seen[r.is] = (seen[r.is] || 0) + 1;
  }
  console.log("coins by answer:", seen, "· on marks:", onMark);
  assert.ok(onMark > 0, "a FAKE mark carries the answer");
  assert.ok(Object.keys(seen).length > 1, "not every coin gets the same answer");
  await page.click("#legit-btn");
  await page.waitForSelector("#legit-pop section");
  assert.equal(await page.locator("#legit-pop section").count(), 3);
  assert.match(await page.textContent("#legit-pop"), /can't prove/);
  assert.ok(await page.locator("#legit-pop small").isVisible());
  if (shot) await page.screenshot({ path: `${shot}-panel.png` });
  assert.deepEqual(errors, []);
  console.log("legit cause test passed");
} finally {
  await browser.close();
  server.close();
}
