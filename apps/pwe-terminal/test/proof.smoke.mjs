// "can you offer safety, math, and science on this build out" (Eugenius,
// 2026-12-29): Auto buys less in a small pool, stops at the day's loss limit,
// and 🔬 Checks says what the practice trades prove. Prices are made up.
// node test/proof.smoke.mjs [folder for screenshots]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { startServer } from "../serve.mjs";
import { COINS, answer } from "./fakemarket.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const server = await startServer(0);
const browser = await chromium.launch();
const dir = process.argv[2];
const origin = `http://127.0.0.1:${server.address().port}`;
const KEY = "pwe.paper.solana.pakwone";
// n finished Auto trades of $1,000 on n coins, today, oldest last.
const closed = (n, pnl) =>
  Array.from({ length: n }, (_, i) => ({
    token: `t${i}`,
    symbol: `C${i}`,
    costUsd: 1000,
    pnlUsd: pnl(i),
    openedAt: new Date(Date.now() - 2000 - i * 10).toISOString(),
    closedAt: new Date(Date.now() - 1000 - i * 10).toISOString(),
    entryWhy: "Auto practice buy on signal",
    preset: i % 2 ? "elliott" : "breakout",
    presetLabel: i % 2 ? "🌊 Elliott Wave" : "📏 PWE ATR Breakout",
    rules: 2,
  }));

async function open(rows, { path = "/", width = 1500 } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: 950 },
    deviceScaleFactor: dir ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.route(
    (u) => u.origin !== origin,
    async (route) => {
      const json = answer(new URL(route.request().url()));
      return json ? route.fulfill({ json }) : route.abort();
    },
  );
  await page.addInitScript(
    ([key, rows]) => {
      if (localStorage.getItem("pwe.chain")) return;
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of [
        "pwe.chainSol.v1",
        "pwe.book.v1",
        "pwe.bookPak.v1",
        "pwe.beginOnly.v1",
        "pwe.emaWave.v1",
        "pwe.resetAll.v1",
        "pwe.resetAll.v2",
        "pwe.practice",
      ])
        set(k, true);
      set("pwe.chain", "solana");
      set("pwe.book", "pakwone");
      for (const k of ["emaWave", "begin", "stratAuto", "oneStrat", "forecast"])
        set(`pwe.${k}`, false);
      set("pwe.stratAuto.v2", true);
      set("pwe.scanMode", "strategy");
      set("pwe.hype.read", false);
      set("pwe.capSize", false);
      set("pwe.sizeDown", false);
      set("pwe.selfTune", false);
      set("pwe.safety", { on: true, dayPct: 10, impactPct: 1 });
      // Their data services aren't part of the made-up market.
      set("pwe.rug", { on: false });
      set("pwe.mevGuard", false);
      set("pwe.bundleCheck", false);
      set("pwe.research", { autoGate: false });
      set("pwe.signals", { auto: false, maxOpen: 5, on: false, size: "0.05" });
      set("pwe.maxOpen.v10", true); // stays at five, so $1,000 a trade
      set(`pwe.bookStart.${key}`, "33.333333");
      set(key, {
        eth: "33333333000000000000",
        startEth: "33.333333",
        tokens: {},
        history: [],
        closed: rows,
      });
    },
    [KEY, rows],
  );
  await page.goto(`${origin}${path}`);
  await page.waitForSelector("#feed-list .row[data-pool]");
  await page.evaluate(() =>
    document.querySelector("#feed-list .row[data-pool]").click(),
  );
  return { page, errors };
}
const auto = (page) =>
  page.evaluate(() => document.querySelector("#auto-btn").click());
const tokens = (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)).tokens, KEY);
const heldUsd = async (page) =>
  Object.values(await tokens(page)).map((h) => h.costUsd);

try {
  // 🛡 Size: this coin gets a $500 buy, which moves its $90,000 pool 1.1%.
  // At a 1% limit $454 is left.
  {
    const { page, errors } = await open([]);
    await auto(page);
    await page.waitForFunction(
      (k) => Object.keys(JSON.parse(localStorage.getItem(k)).tokens).length > 0,
      KEY,
      { timeout: 60_000 },
    );
    const [usd] = await heldUsd(page);
    assert.ok(usd > 445 && usd <= 454.6, `bought $${usd}`);
    assert.deepEqual(errors, []);
    await page.context().close();
  }
  // 🛡 Day: $600 down of $5,000 is over the 10% limit.
  {
    const { page, errors } = await open(closed(40, (i) => (i % 4 ? 20 : -120)));
    await auto(page);
    await page.waitForFunction(() =>
      /loss limit of \$500/.test(
        document.querySelector("#auto-block-text").textContent,
      ),
    );
    await page.waitForTimeout(12_000);
    assert.equal(
      (await heldUsd(page)).length,
      0,
      "nothing bought at the limit",
    );
    await page.evaluate(() =>
      document.querySelector("#top-chart-full").click(),
    );
    await page.locator("#chart-pnl [data-checks]").click({ delay: 200 });
    const box = page.locator("#checks-box");
    const text = await box.textContent();
    // 75% won, yet it loses: −15 a trade and 1.4% more costs.
    assert.match(text, /made −2\.9% after costs, over 40 trades/);
    assert.match(text, /Trades won75%Needed to break even96%/);
    assert.match(text, /Losing after costs/);
    assert.match(text, /Limit reached/);
    if (dir) await page.screenshot({ path: `${dir}/checks.png` });
    if (dir) await box.screenshot({ path: `${dir}/checks-box.png` });
    await box.locator("[data-lift]").click();
    assert.match(await box.textContent(), /you lifted it for today/);
    await page.waitForFunction(
      (k) => Object.keys(JSON.parse(localStorage.getItem(k)).tokens).length > 0,
      KEY,
      { timeout: 60_000 },
    );
    // The choices are kept.
    await box.locator('[data-safety="dayPct"]').selectOption("20");
    await box.locator('[data-safety="on"]').uncheck();
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(localStorage.getItem("pwe.safety"))),
      { on: false, dayPct: 20, impactPct: 1 },
    );
    await box.locator("[data-ckclose]").click();
    assert.ok(!(await box.isVisible()));
    assert.deepEqual(errors, []);
    await page.context().close();
  }
  // 🎮 The simulator proves nothing, and the box fits a phone.
  {
    const { page, errors } = await open([], { path: "/?sim=1", width: 390 });
    await page.evaluate(() =>
      document.querySelector("#journal-checks").click(),
    );
    const box = page.locator("#checks-box");
    assert.match(await box.textContent(), /Simulated, so it proves nothing/);
    const b = await box.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 390);
    if (dir) await box.screenshot({ path: `${dir}/checks-phone.png` });
    await page.evaluate(() => document.querySelector("#live-btn").click());
    assert.match(
      await page.locator("#live-proof").textContent(),
      /hasn't shown that Auto earns/,
    );
    assert.deepEqual(errors, []);
    await page.context().close();
  }
  console.log("proof smoke ok");
} finally {
  await browser.close();
  server.close();
}
