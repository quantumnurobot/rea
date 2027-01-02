// 👨‍💻 The simulated developer's buys at 30 seconds and 1 minute: named as the
// developer's on the chart and in the trades list, with a switch in the banner.
// node test/devbuys.smoke.mjs [shot-prefix]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: process.argv[2] ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  const start = Date.parse("2026-12-24T16:00:00Z") / 1000;
  await page.addInitScript((start) => {
    if (localStorage.getItem("pwe.seeded")) return;
    for (const [k, v] of Object.entries({
      "pwe.seeded": 1,
      "pwe.hype.read": false,
      "pwe.bookPak.v1": true,
      "pwe.emaWave.v1": true,
      "pwe.source": "sim",
      "pwe.tf": "5s",
      "pwe.sim.pweOnly": true,
      "pwe.sim": {
        start,
        seed: 11,
        realistic: true,
        pwe: true,
        only: true,
        pace: "fast",
        devAdds: true,
      },
    }))
      localStorage.setItem(k, JSON.stringify(v));
  }, start);
  // The second coin launches 2 minutes in; look at it 80 seconds later.
  await page.clock.install({ time: new Date((start + 200) * 1000) });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  const coin = await page.evaluate(async () => {
    const sim = await import("./js/sim.js");
    const c = sim.pweLaunches().find((x) => x.symbol === "PWEDATING");
    return { ...c, buys: sim.devBuys(c.pool) };
  });
  assert.deepEqual(
    coin.buys.map((b) => b.at),
    [30, 60],
  );
  for (let i = 0; i < 5; i++) await page.clock.fastForward(1000);
  await page.locator(`[data-pool="${coin.pool}"]`).first().click();
  for (let i = 0; i < 12; i++) {
    await page.clock.fastForward(1000);
    await page.evaluate(() => 0);
  }
  const list = page.locator("#trades li", { hasText: "DEVELOPER (simulated)" });
  await list.first().waitFor({ state: "attached" });
  assert.ok((await list.count()) >= 1, "in the list of the newest 40 trades");
  const tags = page.locator("#trade-tags .trade-tag", {
    hasText: "DEVELOPER (simulated) BUY",
  });
  assert.equal(await tags.count(), 2, "both buys on the chart");
  assert.equal(await page.locator("#sim-dev-adds").isVisible(), true);
  assert.equal(await page.locator("#sim-dev-adds").isChecked(), true);
  if (process.argv[2]) {
    await page.locator("#top-chart-full").click();
    for (let i = 0; i < 3; i++) await page.clock.fastForward(1000);
    await page.screenshot({ path: `${process.argv[2]}.png` });
    await page.keyboard.press("Escape");
  }
  await page.locator("#sim-dev-adds").click();
  assert.equal(
    await page.evaluate(
      async () => (await import("./js/sim.js")).info().devAdds,
    ),
    false,
  );
  assert.deepEqual(errors, []);
  console.log("developer buys: ok");
} finally {
  await browser.close();
  server.close();
}
