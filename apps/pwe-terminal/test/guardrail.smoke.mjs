// 🛤 The guard rail in the simulator: TP4 on the plan and on an open trade,
// a looser trailing stop while momentum is strong, and target 3 leaving a part
// on for TP4. node test/guardrail.smoke.mjs [screenshot-prefix]
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const shot = process.argv[2];
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: shot ? 2 : 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(/^https:|^wss:/, (r) => r.abort());
  // The simulated coins are random, so the test says when momentum is strong.
  // The reading itself is checked in guardrail.test.mjs.
  await page.route(/js\/guardrail\.js/, async (r) => {
    const js = await readFile(
      new URL("../js/guardrail.js", import.meta.url),
      "utf8",
    );
    r.fulfill({
      contentType: "text/javascript",
      body: js.replace(
        /(function risingWell\([^)]*\) \{)/,
        "$1 if (globalThis.strongNow !== undefined) return globalThis.strongNow;",
      ),
    });
  });
  await page.addInitScript(() => {
    globalThis.strongNow = false;
    localStorage.setItem("pwe.hype.read", "false");
    localStorage.setItem("pwe.early", "false");
    // The part sales at the targets, as they were before 💎 Hold the gain.
    localStorage.setItem("pwe.holdGain", "false");
    localStorage.setItem("pwe.tf", JSON.stringify("1s"));
    localStorage.setItem("pwe.tfLock", JSON.stringify("1s"));
    localStorage.setItem("pwe.sig", JSON.stringify({ auto: false }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sim=1`);
  await page.waitForSelector("#feed-list .row[data-pool]", {
    state: "attached",
  });
  await page.waitForTimeout(3000);
  const guard = () => page.evaluate(() => window.pweGuard());
  let looser = null;
  let ran = false;
  let planned = false;
  for (let k = 0; k < 14 && !(looser && ran && planned); k++) {
    await page.evaluate((i) => {
      const rows = document.querySelectorAll("#feed-list .row[data-pool]");
      rows[i % rows.length]?.click();
    }, k);
    await page.waitForTimeout(2500);
    const d = await page.evaluate(() => window.pwePlan());
    const tp4 = d?.lines.find((l) => /^📋.*TP4.*extended/.test(l.title));
    const tp3 = d?.lines.find((l) => /^📋.*TP3/.test(l.title));
    if (tp4 && tp3) {
      assert.ok(tp4.price > tp3.price, "TP4 is past TP3");
      if (!planned && shot) {
        await page.evaluate(() =>
          document.querySelector("#chart-full")?.click(),
        );
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${shot}-plan.png` });
      }
      planned = true;
    }
    if (ran) continue;
    await page.evaluate(() => document.querySelector("#ot-buy").click());
    const bought = await page
      .waitForFunction(() => window.pweGuard(), null, { timeout: 6000 })
      .catch(() => null);
    if (!bought) continue;
    const g = await guard();
    assert.ok(g.trade.tp4 > g.trade.tps[2], "the trade has a TP4");
    // Up 25% with target 3 just reached. Strong or not, then the same trade.
    const set = await page.evaluate(() => {
      const px = window.pweRows().at(-1).close;
      const g = window.pweGuard();
      const t = g.trade;
      t.entry = px * 0.8;
      t.low0 = t.entry;
      t.peak = px;
      t.planStop = 0;
      const normal = window.pweGuard().level;
      globalThis.strongNow = true;
      const loose = window.pweGuard();
      t.tps = [0.86, 0.88, 0.9].map((m) => m * px);
      t.tp4 = px * 5;
      t.tpHit = 2;
      return { normal, loose: loose.level, on: loose.looser, left: g.left };
    });
    assert.ok(set.on && set.loose < set.normal, "looser on strong momentum");
    looser = set;
    const left = () =>
      page
        .waitForFunction(() => window.pweGuard()?.trade.tpHit === 3, null, {
          timeout: 12_000,
        })
        .then(guard)
        .catch(() => null);
    const now = await left();
    if (!now) continue; // the coin fell first
    assert.ok(BigInt(now.left) > 0n && BigInt(now.left) < BigInt(set.left));
    assert.ok(now.level >= now.trade.tps[1] * 0.999, "never under target 2");
    if (shot) await page.screenshot({ path: `${shot}-runner.png` });
    await page.evaluate(() => {
      const t = window.pweGuard()?.trade;
      if (t) t.tp4 = window.pweRows().at(-1).close * 0.95;
    });
    await page.waitForFunction(() => !window.pweGuard(), null, {
      timeout: 20_000,
    });
    ran = true;
  }
  assert.ok(planned, "the plan shows TP4");
  assert.ok(looser, "the trailing stop loosens on strong momentum");
  assert.ok(ran, "a part ran on past target 3 and closed");
  assert.deepEqual(errors, []);
  console.log("guardrail smoke ok");
} finally {
  await browser.close();
  server.close();
}
